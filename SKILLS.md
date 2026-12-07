# Project workflows

## Change the calculator

Start in `src/math/fibonacci.ts` (protected unless user overrides) for Fibonacci planning/interval decisions, `src/math/gss.ts` for Golden Section Search (Min/Max, `p = (3 − √5)/2`, 0-based rows), `offline/offline-expression.js` (or `src/math/expression.ts` for React) for objective syntax and Excel formula normalization, or `src/math/run.ts` for input validation. Run `npm test`. The Fibonacci lecture preset on `[0, 2]` with tolerance `0.3` and `ε₁ = 0.1` should finish at `[0.7, 1.0]` after four comparisons; GSS Example 9 (`3*x^2 - 6*x + 5`) on `[0.5, 2]` with tolerance `0.1` should converge at Iteration 6 (`[0.937694, 1.021286]`).

## Change Excel / CSV exports

Start in `src/excel-export.ts` and `src/excel-template.ts` for Fibonacci `.xlsx` workbooks, `src/gss-excel-export.ts` for Golden Section `.xlsx` workbooks, `src/xlsx-archive.ts` for the dependency-free stored-ZIP OPC packager, and `offline/calc/history-export.js` for CSV/Excel download triggers. Verify with `tests/export.test.mjs`.

## Change the visualizer (React reference)

Start with `src/App.tsx` for shared state. Use `src/components/FunctionPlot.tsx` for the chart, `src/components/StepInspector.tsx` for the worked calculations, `src/components/IterationLog.tsx` for playback and CSV, and `src/styles.css` for base layout and theme. Check **Calculate**, **Next**, **Previous**, **Play**, and **Reset** when a change affects shared state.

## Change the offline edition (Calculator & 5-step dual-method Learn)

Edit the modular `offline/` and shared `src/` files:
- **Animation & timeline**: `src/animation-timeline.ts` (8-beat adaptive pacing, reuse detection, captions) and `src/plot-motion.ts`.
- **Calculator modules**: `offline/calc/state.js` (shared state & method/view switching), `offline/calc/chart-plot.js` (SVG choreography & pure `(step, elapsed)` painter), `offline/calc/inspector.js` (worked step cards), `offline/calc/history-export.js` (iteration table, CSV/Excel exports), and `offline/calc/controls.js` (form, playback, keyboard shortcuts).
- **5-step dual-method Learn tutorials**: `offline/learn/learn-shared.js`, `offline/learn/fib-learn.js` (Fibonacci 5 steps including Exam Cheat Sheet), `offline/learn/gss-learn.js` (Golden Section 5 steps including Exam Cheat Sheet), and `offline/learn/learn-router.js`.
- **Styles & shell**: `offline/styles/base-plot.css`, `offline/styles/inspector-history.css`, `offline/styles/learn.css`, `offline/styles/gss-theme.css`, and `offline/offline.html`.
- **Bundler**: `offline/build-offline.mjs` (compacts CSS/JS, injects SHA-256 CSP, outputs `Fibonacci_Search_Lab_Offline.html`).

Keep protected files (`src/math/fibonacci.ts`, `src/styles.css`, `src/App.tsx`, `src/components/*`) untouched unless explicitly authorized, then rebuild `Fibonacci_Search_Lab_Offline.html`. Run `npm test`, verify syntax, and check **Play**, **Next**, **Previous**, **Reset**, **Follow interval** (`⊕`/`⊖`), **Quick**/**Explain** modes, `Space`/`←`/`→`/`Home` shortcuts, `prefers-reduced-motion`, all 5 **Learn** steps for both Fibonacci Search and Golden Section Search, label overlap at `1320×900`, `1024×700`, `860×900`, and `390×800`, and that the lecture presets still match CCS 239 Unit 1.3 & 1.4.

## Preview or publish

With Node.js 22.18 or later, run `npm install` and `npm run dev` for the React app. For a dependency-free preview, run `node offline/build-offline.mjs Fibonacci_Search_Lab_Offline.html` and open the result. Run `npm run build` before hosted publication and verify the deployed URL after publishing. See `README.md` for setup and supported expressions.
