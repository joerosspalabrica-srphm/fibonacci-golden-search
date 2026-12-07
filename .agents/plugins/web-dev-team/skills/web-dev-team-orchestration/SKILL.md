---
name: web-dev-team-orchestration
description: >-
  Step-by-step runbook for orchestrating the 17-agent web development team through
  discovery, architecture/design, file-locked implementation, parallel live-browser
  reviews, surgical correction cycles (max 3), and independent 95/100 final approval.
  Use when coordinating multi-agent web application development, major refactors, or
  pre-release quality audits.
---

# Web Development Team Orchestration Runbook

## Pipeline Overview

```text
Phase 0: Discovery & Baseline Capture (Read-Only)
   └─ Inspect repo, AGENTS.md, design system, tests; capture baseline screenshots via `browser`
Phase 1: Architecture & Design Spec (Parallel Read-Only)
   ├─ software-architect  ──► Technical Spec + File Ownership Map
   └─ ui-ux-designer      ──► UX/Visual Spec + Interaction & State Matrix
Phase 2: Implementation (Disjoint File Locks)
   ├─ frontend-developer  ──► UI/DOM/CSS/client logic (owned files only)
   ├─ backend-developer   ──► APIs/data/build/tooling (owned files only)
   └─ motion-designer     ──► Choreography/transitions/reduced-motion (owned files only)
   └─ Build + Regression Tests + "After" Screenshot Capture
Phase 3: Parallel Independent Review Wave (Read-Only + Live Browser)
   ├─ brutal-critic
   ├─ design-originality
   ├─ responsive-design
   ├─ adversarial-user
   ├─ qa-tester
   ├─ security-auditor
   ├─ performance-optimizer
   ├─ accessibility-auditor
   └─ simplification-reviewer
Phase 4: Triage & Surgical Correction (Cycle 1..3 max)
   ├─ orchestrator deduplicates & validates findings, locks target files
   ├─ surgical-corrector resolves validated issues without breaking working features
   ├─ Capture Before/After screenshots for visual fixes
   └─ Run full build + regression tests
   └─ Re-run affected reviewers (loop back to Phase 3 if score < 95 or Blocker/Critical open; max 3 cycles)
Phase 5: Independent Final Approval Gate
   └─ final-approver independently runs tests, build, and live browser audit
      ├─ APPROVE  (Score >= 95/100, 0 Blocker/Critical, all mandatory checks PASS)
      ├─ REJECT   (Return to Phase 4 if cycles < 3)
      └─ ESCALATE (Cycles == 3 exhausted or external blocker; present escalation dossier to user)
```

## Mandatory File-Ownership Lock Table

Before launching ANY concurrent write-capable agents (`frontend-developer`, `backend-developer`, `motion-designer`, `surgical-corrector`), the Orchestrator MUST publish a lock table in the task brief:

| Agent | Exclusive Owned Paths (Write) | Read-Only Reference Paths | Forbidden Paths |
| :--- | :--- | :--- | :--- |
| `<agent>` | `<exact file list or disjoint dirs>` | `<shared specs/files>` | `<protected/untouchable files>` |

Rules:
- Intersection of `Exclusive Owned Paths` across all concurrently running agents MUST be empty.
- If a file requires edits from two domains (e.g., layout HTML + animation classes), run those agents sequentially, never in parallel.
- Respect repository-specific immutable/guardrail paths documented in `AGENTS.md`.

## Mandatory 7-Field Critique Schema

Every review agent MUST format each finding using this exact structure:

```markdown
### [ID] <Concise Defect Title>
- **Issue**: Concrete description of what is broken, suboptimal, or inconsistent.
- **Location**: `<path:line-range>` and/or `<view / viewport / DOM selector>`.
- **Supporting Evidence**: Screenshot path, exact DOM/computed-style measurement, console error, or command output.
- **Severity**: `Blocker` | `Critical` | `Major` | `Minor` | `Nit`
- **Recommended Correction**: Specific, minimal, actionable change.
- **Rationale**: Engineering, UX, accessibility, security, or craft impact.
- **Acceptance Criteria**: Verifiable pass/fail check confirming resolution.
```

### Severity Definitions
- **`Blocker`**: Broken core flow, crash/exception, data/math corruption, security exploit, or build/test failure. Automatic release block.
- **`Critical`**: Severe usability/accessibility failure (e.g., keyboard trap, WCAG contrast failure on primary controls, major overlap/clipping, broken responsive viewport). Automatic release block.
- **`Major`**: Meaningful visual, behavioral, performance, or architectural flaw that noticeably degrades polish or maintainability.
- **`Minor`**: Localized polish gap, micro-alignment issue, or low-impact edge case.
- **`Nit`**: Optional stylistic refinement; never blocks release.

## 100-Point Quality Scoring Rubric

| Dimension | Max Pts | Primary Reviewers |
| :--- | ---: | :--- |
| Functional Correctness & Edge-Case Resilience | 20 | `qa-tester`, `adversarial-user` |
| Visual Craft, Hierarchy & Design Originality | 20 | `brutal-critic`, `design-originality`, `ui-ux-designer` |
| Accessibility (WCAG 2.2 AA, Keyboard, Contrast, Reduced Motion) | 15 | `accessibility-auditor` |
| Responsive Layout & Multi-Viewport Integrity | 10 | `responsive-design` |
| Motion, Choreography & Interaction Feel | 10 | `brutal-critic`, `motion-designer` (audit) |
| Security & Input/Runtime Hardening | 10 | `security-auditor` |
| Performance, Rendering Smoothness & Asset Efficiency | 10 | `performance-optimizer` |
| Architectural Clarity & Simplicity | 5 | `simplification-reviewer`, `software-architect` |
| **Total** | **100** | **Target: ≥ 95 / 100** |

## Mandatory Release Checks (All Must PASS)

1. **Automated Test Suite**: 100% pass with real executed output (zero skipped/fabricated tests).
2. **Production Build / Bundle**: Clean build with zero errors or broken assets.
3. **Live Browser Audit**: Verified in real rendered browser across desktop, tablet, and mobile viewports plus light/dark themes (if supported) with zero uncaught console/page errors.
4. **Zero High-Severity Defects**: `0` open `Blocker` and `0` open `Critical` findings.
5. **Visual Proof**: Before-and-after screenshots archived for all significant visual changes.
6. **Accessibility & Security Gates**: Keyboard-only navigation works end-to-end; contrast meets WCAG AA; reduced motion respected; zero XSS/injection or unsafe execution paths.
7. **Composite Quality Score**: Independently verified score **≥ 95/100**.
8. **Authorization Gate**: No deployment, remote push, or destructive file deletion performed without explicit user confirmation.

## Escalation Protocol (After 3 Cycles)

If Cycle 3 completes and the implementation still scores `< 95/100` or fails any mandatory release check, STOP iterating and deliver an **Escalation Report** to the user containing:
1. Current score breakdown by dimension across Cycles 1–3.
2. Exact remaining unresolved findings (with all 7 fields).
3. Root-cause analysis of why automated cycles could not resolve them (e.g., conflicting requirements, external dependency, architectural trade-off).
4. Concrete options and a recommendation for user decision.
