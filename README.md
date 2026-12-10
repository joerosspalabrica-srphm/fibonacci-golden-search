# Fibonacci and Golden Section Search Lab

An interactive calculator and visualizer for the Fibonacci Search Method in one-dimensional minimization. It uses React, TypeScript, Tailwind CSS, Framer Motion, Math.js, KaTeX, and SVG.

## Run locally

To try the calculator without installing dependencies, open `Fibonacci_Search_Lab_Offline.html` in a browser. The offline edition uses the same search and presets with a small JavaScript expression parser. It includes the plot, step animation, inspector, and CSV export. To rebuild it after source edits, run `node offline/build-offline.mjs Fibonacci_Search_Lab_Offline.html` with Node.js 22.18 or later.

Install Node.js 22.18 or later. Extract the ZIP, open a terminal in the folder containing `package.json`, and run:

```sh
npm install
npm run dev
```

Open the Local URL printed by Vite. The calculator starts on the first step of the lecture example. Press **Reset** for the initial interval, use **Play** or **Next** to advance, or select a step in the timeline or iteration history. Use **Calculate** to apply custom inputs.

```sh
npm test         # Checks the lecture example, planning, ties and precision limits
npm run build    # Type-checks the source and writes the static app to dist/
npm run preview  # Serves the production build locally
```

## Project structure

| Path | Purpose |
| --- | --- |
| `src/math/fibonacci.ts` | Plans the search, computes trial points, and records interval decisions. |
| `src/math/expression.ts` | Parses expressions with Math.js and evaluates an allowlisted scalar syntax tree. |
| `src/math/run.ts` | Validates form inputs and checks sampled objective values. |
| `src/components/` | Setup form, plot, inspector, playback, table, CSV export, and lessons. |
| `tests/fibonacci.test.mjs` | Regression checks for the lecture example and numerical edge cases. |

## Entering an objective

Enter an expression in `x`, such as `(x - 1)^2`, `x^4 - 14x^3 + 60x^2 - 70x`, or `3*x*cos(x) + exp(x) + 8`. The calculator accepts standard arithmetic, `pi`, `e`, and `tau`. It also accepts common scalar functions such as `sin`, `cos`, `exp`, `sqrt`, `abs`, `ln`, `log`, and `pow`. Trigonometric arguments are in radians. `log` and `ln` are natural logarithms. Use `log10(x)` for base 10.

Use a finite lower bound smaller than the upper bound, a positive tolerance, and a final perturbation strictly between 0 and 0.5. The initial interval requires zero iterations when it already meets the tolerance. Other searches finish after the smallest planned positive iteration count. Exact ties retain the left interval. The app uses full numerical precision for comparisons and CSV export and rounds values for display. Tolerance checks permit a small floating-point allowance.

The objective should be real and finite throughout the interval and either strictly decrease toward a minimum and strictly increase afterward, or be monotone. The calculator screens for sampled domain errors. A plot and finite samples cannot certify continuity or unimodality. Interpret the result as an interval for a minimizer under these assumptions.

## Lecture verification

For `x^4 - 14x^3 + 60x^2 - 70x` on `[0, 2]`, with tolerance `0.3` and final perturbation `0.1`, planning yields `F₀…F₅ = 1, 1, 2, 3, 5, 8` and `N = 4`.

| Step | Ratio | Retained interval | Width |
| --- | ---: | --- | ---: |
| 1 | 0.375 | [0, 1.25] | 1.25 |
| 2 | 0.400 | [0.5, 1.25] | 0.75 |
| 3 | 0.333333… | [0.5, 1.0] | 0.50 |
| 4 | 0.400 | [0.7, 1.0] | 0.30 |

The Excel preset uses the exponential–cosine example with the lecture’s ratio schedule and final perturbation. The practice quadratic is useful for seeing an exact tie.

## Animation and shortcuts

In `Fibonacci_Search_Lab_Offline.html`, each iteration plays as an 8-beat visual walkthrough synchronized across the plot, caption bar, Fibonacci sequence list, and step inspector:

1. **Bracket** (`[a, b]` bounds & width arrow)
2. **Ratio** (highlights F<sub>j−1</sub>, F<sub>j</sub> and computes `p_k`)
3. **Place α β** (grows placement rulers `p(b − a)` and drops new points)
4. **Evaluate** (raises points to the curve and draws guides to the axes)
5. **Compare** (pulses the lower trial point and shows `f(α)` vs `f(β)`)
6. **Discard** (wipes out the rejected region and contracts the retained bracket)
7. **Reuse / Result** (crossfades the kept point into next step's `α` or `β`, or marks `x*` on the final step)
8. **Zoom** (smoothly follows the narrowed interval when **Follow interval** `⊕` is active)

- **Mode**: **Explain** plays each step in detail; **Quick** speeds through the beats (`0.35×` duration).
- **Beat strip**: click any beat pill within a step to jump directly to and inspect that beat.
- **Follow interval (`⊕` / `⊖`)**: smoothly zooms the camera into the active bracket and back out.
- **Shortcuts**: `Space` play/pause, `→` next step, `←` previous step, `Home` reset to Step 0.
