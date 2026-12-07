# Fibonacci Search Lab — Project Rules & Multi-Agent Web Development Workflow

This document defines both (1) the project-specific engineering and design guardrails for **Fibonacci Search Lab**, and (2) the **17-agent web development team orchestration workflow** packaged in `.agents/plugins/web-dev-team/`.

---

## Part 1: Project Architecture & Guardrails

### Architecture (Modular `offline/` → Single-File Bundle)
- `offline/offline.html` — HTML shell (`Fibonacci Search | Golden Section`, `Calculator | Learn`, dark/light `◐`).
- `offline/styles/` — `base-plot.css`, `inspector-history.css`, `learn.css`, `gss-theme.css`.
- `offline/calc/` — `state.js`, `chart-plot.js`, `inspector.js`, `history-export.js`, `controls.js`.
- `offline/learn/` — `learn-shared.js`, `fib-learn.js`, `gss-learn.js`, `learn-router.js` (5-step interactive Learn tutorials for both methods).
- `offline/offline-expression.js` — Case-insensitive + Excel-style formula parser (`=LN(A2^2 + 1) - COS(A2)`).
- `src/math/fibonacci.ts`, `src/math/gss.ts` — Pure solvers matching CCS 239 Unit 1.3 & 1.4 conventions.
- `src/animation-timeline.ts` — 8-beat adaptive pacing timeline (`buildStepTimeline`, `narrationFor`, `easeSpring`, `easeInOutQuart`); offline animation paints as a pure function of `(step, elapsed)` so scrubbing and beat jumps remain deterministic.
- `src/excel-export.ts`, `src/gss-excel-export.ts`, `src/xlsx-archive.ts` — Offline `.xlsx` export generators.
- `offline/build-offline.mjs` — Bundles everything into `Fibonacci_Search_Lab_Offline.html`.

### Mathematical, Design & File Guardrails
- **Math conventions**: Keep calculation logic in `src/math/`. Preserve `F₀ = F₁ = 1`, `p_N = 1/2 − ε₁` (UI labels use `ε₁`, never "perturbation"), exact ties retain the left interval, Golden Section `p = (3 − √5)/2` with 0-based rows (`b − a < ε` → `STOP`), full floating-point precision in comparisons/exports (round only for display).
- **Typography & Visual System**: Use **Bahnschrift** (UI, tables, plot) and **Cambria Math** (equations, formulas, brand logo) exclusively. Maintain crisp `3px` corners and a flat engineered aesthetic (no Material 3 rounded pills or heavy drop shadows). Preserve dual method palettes: Cobalt Blue for Fibonacci Search, Golden Amber + Ocean Teal for Golden Section Search (both light and dark themes).
- **Motion & Accessibility**: Keep full storyboard and Learn animations enabled by default in `Explain` and `Quick` modes (never silently disabled by OS desktop window-animation settings), and provide an explicit opt-in `Instant` mode in the `#mode` selector for instant step transitions while preserving manual beat inspection.
- **Protected / Untouched Files**: Do **NOT** edit `src/math/fibonacci.ts`, `src/styles.css`, `src/App.tsx`, or `src/components/*` unless the user explicitly overrides this guardrail.
- **Verification & Build (No `node_modules` installed)**: After any edit to `offline/*` or `src/*`, rebuild and run tests from `fibonacci-search-lab/`:
  ```powershell
  npm test
  node offline/build-offline.mjs Fibonacci_Search_Lab_Offline.html
  ```
- See `SKILLS.md` for task checklists and `TOKEN_SAVING.md` for the quick source map.

---

## Part 2: Specialized Multi-Agent Web Development Team

Reusable Antigravity agent definitions live in `.agents/plugins/web-dev-team/agents/` (bundled as the `web-dev-team` plugin, with orchestration skill `web-dev-team-orchestration` and reusable plugin rules in `rules/AGENTS.md`).

### Team Roster, Roles & Permissions

| # | Agent (`name`) | Category | Tool Permissions | Core Responsibility |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `orchestrator` | Coordination (`mainAgent` + `subagent`) | Read, subagents, ask user, shell (**no file edit/write**) | Plans phases, assigns disjoint file locks, spawns parallel reviews, tracks cycles (max 3), enforces 95/100 gate & escalations. |
| 2 | `software-architect` | Architecture (Read-Only) | Read, web search | Inspects codebase, defines modular contracts, state flow, risks, and disjoint file-ownership maps. |
| 3 | `ui-ux-designer` | Design (Read-Only + Live Browser) | Read, `browser` subagent, web search | Audits live rendered UI & design tokens; defines hierarchy, visual states, microcopy, and responsive ergonomics. |
| 4 | `frontend-developer` | Implementation (Write-Locked) | Read, edit, write, shell, `browser` subagent | Builds semantic HTML, token-aligned CSS, accessible client JS/TS within assigned file locks; runs build/tests & live self-check. |
| 5 | `backend-developer` | Implementation (Write-Locked) | Read, edit, write, shell | Builds APIs, domain/math modules, parsers, exporters, build scripts, and unit/integration tests within assigned file locks. |
| 6 | `motion-designer` | Implementation (Write-Locked) | Read, edit, write, shell, `browser` subagent | Designs and implements purposeful transitions, SVG/timeline choreography, interruptibility, and `prefers-reduced-motion` fallbacks. |
| 7 | `surgical-corrector` | Remediation (Write-Locked) | Read, edit, write, shell, `browser` subagent | Fixes validated critique findings at root cause with minimal blast radius, before/after screenshots, and full regression runs. |
| 8 | `brutal-critic` | Independent Review (Read-Only) | Read, `browser` subagent | Rigorous live-browser product, visual craft, hierarchy, and UX critique; scores Visual Craft & Interaction Feel. |
| 9 | `design-originality` | Independent Review (Read-Only) | Read, `browser` subagent | Audits live site for generic templates, visual clichés, design-system drift, and domain-authentic craft. |
| 10 | `responsive-design` | Independent Review (Read-Only) | Read, `browser` subagent | Tests live multi-viewport reflow (`1440/1320`, `1024`, `860/768`, `390px`) for overflow, collisions, clipping, and touch targets. |
| 11 | `adversarial-user` | Independent Review (Read-Only) | Read, `browser` subagent | Simulates chaotic/hostile users: malformed inputs, click storms, mid-animation switches, and error recovery. |
| 12 | `qa-tester` | Independent Review (Read-Only) | Read, shell (read-only), `browser` subagent | Independently executes automated test suites, build checks, and end-to-end live browser user-flow verification. |
| 13 | `security-auditor` | Independent Review (Read-Only) | Read, shell (read-only), `browser` subagent | Audits XSS/DOM sinks, expression/formula injection, export escaping, headers/auth, secrets, and live benign security probes. |
| 14 | `performance-optimizer` | Independent Review (Read-Only) | Read, shell (read-only), `browser` subagent | Measures bundle size, DOM/SVG scale, frame pacing, layout thrash, listener hygiene, and interaction latency. |
| 15 | `accessibility-auditor` | Independent Review (Read-Only) | Read, `browser` subagent | Audits WCAG 2.2 AA in live browser: keyboard-only operability, focus visibility, contrast across themes, ARIA, reduced motion. |
| 16 | `simplification-reviewer` | Independent Review (Read-Only) | Read, `browser` subagent | Identifies UI clutter, redundant controls, dead code, duplicated logic, and over-engineering without losing capability. |
| 17 | `final-approver` | Release Gate (`mainAgent` + `subagent`, Read-Only) | Read, shell (read-only), `browser` subagent | Independently runs tests, build, and live multi-viewport browser audit; verifies 95/100 score & release gates; issues `APPROVE`/`REJECT`/`ESCALATE`. |

---

## Part 3: Mandatory Operating Rules

1. **Inspect Before Changing**: Always inspect the existing repository, architecture, requirements, and design system before proposing or implementing changes.
2. **Strict Reviewer Independence**: Review and approval agents (`#8–#17`) hold **no** `edit_file` or `write_file` tools and remain strictly separate from implementation agents (`#4–#7`). No agent may self-approve its own work.
3. **Parallel Independent Reviews**: Launch independent specialist reviewers concurrently via parallel `invoke_subagent` calls whenever possible.
4. **Live Rendered Browser Verification**: Never evaluate a web app exclusively from source code. Reviewers must inspect the actual rendered website via the `browser` subagent (`Model: "flash"`), capturing screenshots and executing real interactions.
5. **Mandatory 7-Part Critique Contract**: Every critique finding MUST include:
   - **Issue** (concrete defect statement)
   - **Location** (file path + line range and/or view, viewport, DOM selector)
   - **Supporting Evidence** (verified screenshot path, DOM/computed style data, console output, or command output)
   - **Severity** (`Blocker` | `Critical` | `Major` | `Minor` | `Nit`)
   - **Recommended Correction** (specific, actionable fix)
   - **Rationale** (user, engineering, accessibility, security, or craft impact)
   - **Acceptance Criteria** (verifiable pass/fail condition for re-review)
6. **Rigorous, Constructive, Specific Criticism**: Avoid superficial praise ("looks great") and vague advice ("make it pop").
7. **Surgical Corrections Preserve Functionality**: `surgical-corrector` resolves validated issues with minimal blast radius while keeping working features and invariants intact.
8. **Disjoint File-Ownership Locking**: Before spawning concurrent write-capable agents, `orchestrator` publishes an explicit File-Ownership Lock Table ensuring empty intersection of write paths. Overlapping edits must run sequentially.
9. **Before-and-After Visual Proof**: Capture matching before-and-after screenshots (same viewport, theme, and UI state) for all significant visual, layout, or motion improvements.
10. **Regression Tests Every Cycle**: Run full automated tests and production build/bundle commands after every correction cycle.
11. **Zero Fabrication**: Never invent test results, scores, or browser observations, and never claim an untested feature works. Mark unverified items `UNVERIFIED` or `BLOCKED`.
12. **3-Cycle Maximum & Escalation**: Perform at most **3 review-and-correction cycles**. If unresolved issues remain or score stays `< 95/100` after Cycle 3, stop and deliver a structured Escalation Report to the user.
13. **95/100 Target + Mandatory Release Checks**: Release requires a weighted score **≥ 95/100**, `0` open `Blocker`/`Critical` findings, and all 8 mandatory release checks passing.
14. **Independent Final Approval**: `final-approver` independently verifies the finished build, tests, and rendered site before granting release approval.
15. **Explicit Authorization for Irreversible Actions**: Never deploy, publish, push to remote, delete important files, or execute irreversible changes without explicit user authorization.

---

## Part 4: End-to-End Orchestration Workflow

### Phase 0 — Discovery & Baseline Capture (Read-Only)
- `orchestrator` reads `AGENTS.md`, inspects workspace structure, checks existing tests/build, and captures baseline screenshots of the live app via `browser`.

### Phase 1 — Architecture & Design Specification (Parallel Read-Only)
- Invoke `software-architect` and `ui-ux-designer` in parallel.
- Outputs: Technical Contract + Disjoint File-Ownership Map (`software-architect`) and Visual/Interaction/State Spec (`ui-ux-designer`).

### Phase 2 — File-Locked Implementation
- `orchestrator` locks exclusive file paths for each implementer (`frontend-developer`, `backend-developer`, `motion-designer`).
- Disjoint file sets may run in parallel; overlapping files run sequentially.
- Implementers build, run automated tests, and perform a live browser sanity check (capturing initial "after" screenshots).

### Phase 3 — Parallel Independent Review Wave (Read-Only + Live Browser)
- `orchestrator` launches applicable independent reviewers in parallel (`brutal-critic`, `design-originality`, `responsive-design`, `adversarial-user`, `qa-tester`, `security-auditor`, `performance-optimizer`, `accessibility-auditor`, `simplification-reviewer`).
- Every reviewer inspects the live rendered app and returns structured 7-field findings + dimension score.

### Phase 4 — Triage & Surgical Correction (Cycles 1–3 Max)
- `orchestrator` deduplicates findings, discards unsubstantiated items, prioritizes `Blocker` → `Critical` → `Major` → `Minor`, and locks target files for `surgical-corrector`.
- `surgical-corrector` resolves root causes, captures before/after screenshots for visual fixes, and runs full build + regression tests.
- Affected independent reviewers re-verify closed Acceptance Criteria. Repeat up to **Cycle 3** max.

### Phase 5 — Independent Final Approval Gate
- `final-approver` independently executes tests, build, and live browser checks across viewports & themes, verifies before/after visual proof, and scores all 8 dimensions:

| Dimension | Max Pts | Primary Auditors |
| :--- | ---: | :--- |
| Functional Correctness & Edge-Case Resilience | 20 | `qa-tester`, `adversarial-user` |
| Visual Craft, Hierarchy & Design Originality | 20 | `brutal-critic`, `design-originality`, `ui-ux-designer` |
| Accessibility (WCAG 2.2 AA) | 15 | `accessibility-auditor` |
| Responsive Layout & Multi-Viewport Integrity | 10 | `responsive-design` |
| Motion, Choreography & Interaction Feel | 10 | `brutal-critic`, `motion-designer` |
| Security & Input/Runtime Hardening | 10 | `security-auditor` |
| Performance & Runtime Efficiency | 10 | `performance-optimizer` |
| Architectural Clarity & Simplicity | 5 | `simplification-reviewer`, `software-architect` |
| **Total** | **100** | **Release Target: ≥ 95 / 100** |

#### Mandatory Release Checks (All 8 Must PASS for `APPROVE`)
1. Automated test suite passes 100% (independently executed).
2. Production build / bundle succeeds cleanly (independently executed).
3. Live rendered browser audit passes across desktop, tablet, mobile, and supported themes with 0 uncaught console errors.
4. Zero open `Blocker` or `Critical` findings.
5. Before-and-after screenshots verified for all significant visual improvements.
6. Accessibility gate passes (keyboard, contrast, ARIA, reduced motion).
7. Security gate passes (zero XSS/injection, safe parsing/exports, no secret leaks).
8. Composite quality score **≥ 95/100**.

- **`APPROVE`**: Ready for user handoff (deployment/push still requires explicit user authorization).
- **`REJECT`**: Return concrete 7-field findings to Phase 4 if `cycle < 3`.
- **`ESCALATE`**: After Cycle 3 (or environmental block), halt iteration and present score progression, unresolved findings, root causes, and concrete options to the user.
