# Web Development Team (`web-dev-team`)

A reusable 17-agent Antigravity plugin for building and shipping production-ready web applications with independent parallel reviews, live browser verification, strict file-ownership locking, and a mandatory 95/100 release quality gate.

## Roster (17 Agents)

### Coordination
1. **`orchestrator`** (`agents/orchestrator.md`) — End-to-end delivery lead, phase manager, file-lock coordinator, cycle tracker, and escalation owner.

### Architecture & Design
2. **`software-architect`** (`agents/software-architect.md`) — System architecture, module boundaries, state/data flow, contracts, and technical risk analysis.
3. **`ui-ux-designer`** (`agents/ui-ux-designer.md`) — Information architecture, design system alignment, interaction flows, visual hierarchy, and states.

### Implementation (Write-Scoped under File Locks)
4. **`frontend-developer`** (`agents/frontend-developer.md`) — Semantic HTML, CSS, client-side JS/TS, accessibility wiring, and interactive UI engineering.
5. **`backend-developer`** (`agents/backend-developer.md`) — APIs, data validation, persistence, auth/session boundaries, build tooling, and server logic.
6. **`motion-designer`** (`agents/motion-designer.md`) — Purposeful choreography, easing, transitions, canvas/SVG motion, and `prefers-reduced-motion` fidelity.
7. **`surgical-corrector`** (`agents/surgical-corrector.md`) — Minimal-blast-radius remediation of validated review findings while preserving working functionality.
8. **`game-designer`** (`agents/game-designer.md`) — Interactive game loops, character art/expressions, narrative dialogue, slice/transition juice, and offline procedural Web Audio (BGM/SFX).

### Independent Review & Verification (Read-Only)
8. **`brutal-critic`** (`agents/brutal-critic.md`) — Uncompromising end-to-end product, visual craft, and UX critique on the live rendered site.
9. **`design-originality`** (`agents/design-originality.md`) — Audits for generic templates, visual clichés, brand/domain authenticity, and bespoke craft.
10. **`responsive-design`** (`agents/responsive-design.md`) — Live multi-viewport layout, overflow, touch-target, density, and reflow audits.
11. **`adversarial-user`** (`agents/adversarial-user.md`) — Hostile/chaotic user simulation: malformed inputs, rapid clicks, edge sequences, and recovery paths.
12. **`qa-tester`** (`agents/qa-tester.md`) — Functional verification, automated test execution, regression suites, and user-flow coverage.
13. **`security-auditor`** (`agents/security-auditor.md`) — XSS/injection, parser safety, CSP/headers, authz/authn, secret exposure, and dependency risk.
14. **`performance-optimizer`** (`agents/performance-optimizer.md`) — Rendering jank, layout thrash, payload/bundle budgets, memory leaks, and frame pacing.
15. **`accessibility-auditor`** (`agents/accessibility-auditor.md`) — WCAG 2.2 AA compliance, keyboard navigation, ARIA semantics, contrast, and reduced motion.
16. **`simplification-reviewer`** (`agents/simplification-reviewer.md`) — Identifies unnecessary complexity, dead code, UI clutter, and over-engineering.

### Release Gate (Independent)
17. **`final-approver`** (`agents/final-approver.md`) — Independent final verification against the 95/100 score bar and mandatory release checks.

## Reusing in Another Project

Copy `.agents/plugins/web-dev-team/` into any project's `.agents/plugins/` directory (or into `~/.gemini/config/plugins/web-dev-team/` for global availability). Document project-specific architecture, build commands, and design guardrails in the target repository's `AGENTS.md`.
