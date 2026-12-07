# Quick context for follow-up work

| Task | Start here |
| --- | --- |
| Method assumptions, usage, lecture values | `README.md`, `AGENTS.md` |
| Fibonacci planning & comparison rules | `src/math/fibonacci.ts`, `tests/fibonacci.test.mjs` |
| Golden Section Search solver (Min/Max) | `src/math/gss.ts`, `tests/gss.test.mjs` |
| Offline expression & Excel formula parser | `offline/offline-expression.js`, `tests/expression.test.mjs` |
| Input validation, formatting, presets | `src/math/run.ts`, `src/math/format.ts`, `src/math/presets.ts`, `src/math/expression.ts` |
| Offline `.xlsx` workbook exporters | `src/excel-export.ts`, `src/excel-template.ts`, `src/gss-excel-export.ts`, `src/xlsx-archive.ts`, `tests/export.test.mjs` |
| Animation beats, captions, reuse, camera motion | `src/animation-timeline.ts`, `src/plot-motion.ts`, `tests/animation-timeline.test.mjs` |
| Offline calculator state, plot, inspector, history, controls | `offline/calc/state.js`, `offline/calc/chart-plot.js`, `offline/calc/inspector.js`, `offline/calc/history-export.js`, `offline/calc/controls.js` |
| Offline 5-step dual-method Learn tutorials | `offline/learn/learn-shared.js`, `offline/learn/fib-learn.js`, `offline/learn/gss-learn.js`, `offline/learn/learn-router.js` |
| Offline styles, shell & single-file bundler | `offline/styles/base-plot.css`, `offline/styles/inspector-history.css`, `offline/styles/learn.css`, `offline/styles/gss-theme.css`, `offline/offline.html`, `offline/build-offline.mjs` |
| React reference UI (protected unless authorized) | `src/App.tsx`, `src/styles.css`, `src/components/` |

Read the affected file and its immediate caller first. Consult the lecture material when a task changes the algorithm or requires a course-specific answer. Rebuild the single-file offline bundle with `node offline/build-offline.mjs Fibonacci_Search_Lab_Offline.html` and run `npm test` after edits. Skip dependency directories and generated output during source searches.
