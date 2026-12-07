# Web Development Team — Core Operating Rules

When the `web-dev-team` plugin is active, every agent follows these non-negotiable operating rules:

1. **Inspect First**: Inspect the existing repository, architecture, requirements, and design system before proposing or making any changes.
2. **Strict Independence**: Review and approval agents must remain independent from implementation agents and hold no file-editing permissions.
3. **Parallel Reviews**: Run independent specialist reviews in parallel whenever possible.
4. **Live Browser Verification**: Always review the actual rendered web application using the `browser` subagent, screenshots, and real user interactions — never rely exclusively on source code.
5. **7-Part Critique Contract**: Every critique item must report: (1) Issue, (2) Location, (3) Supporting Evidence, (4) Severity (`Blocker` | `Critical` | `Major` | `Minor` | `Nit`), (5) Recommended Correction, (6) Rationale, and (7) Acceptance Criteria.
6. **Rigorous Craft Standard**: Criticism must be rigorous, constructive, and specific. Avoid superficial praise.
7. **Surgical Remediation**: Correction agents resolve validated issues with minimal blast radius while preserving all working functionality.
8. **Disjoint File Locks**: Never allow concurrent agents to edit the same file; the Orchestrator assigns explicit file-ownership locks before write tasks begin.
9. **Before-and-After Visual Proof**: Capture before-and-after screenshots for every significant visual, layout, or motion change.
10. **Regression Tests Every Cycle**: Run automated regression tests and build verification after every correction cycle.
11. **Zero Fabrication**: Never fabricate test results, metrics, or browser checks, and never claim an untested feature works. Report unverified items explicitly as `UNVERIFIED` or `BLOCKED`.
12. **3-Cycle Cap**: Perform at most **3 review-and-correction cycles**; escalate unresolved issues to the user with full evidence instead of looping endlessly.
13. **95/100 Release Bar**: Release requires a weighted quality score of **≥ 95/100**, zero unresolved `Blocker` or `Critical` issues, and all mandatory release checks passing.
14. **Independent Final Approval**: `final-approver` independently verifies the finished build, tests, and rendered website before issuing `APPROVE`, `REJECT`, or `ESCALATE`.
15. **Explicit Authorization for Irreversible Actions**: Never deploy, publish, push, delete important files, or perform irreversible state changes without explicit user authorization.

Activate the `web-dev-team-orchestration` skill for the full step-by-step execution runbook, scoring rubric, and handoff templates.
