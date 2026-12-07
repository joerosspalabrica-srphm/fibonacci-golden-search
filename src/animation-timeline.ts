import type { SearchResult, SearchStep } from './math/fibonacci.ts';
import { format, interval } from './math/format.ts';

export type Beat = 'bracket' | 'ratio' | 'place' | 'evaluate' | 'compare' | 'discard' | 'reuse' | 'camera';

export const beatOrder: Beat[] = ['bracket', 'ratio', 'place', 'evaluate', 'compare', 'discard', 'reuse', 'camera'];

export const beatLabels: Record<Beat, string> = {
  bracket: 'Bracket',
  ratio: 'Ratio',
  place: 'Place α β',
  evaluate: 'Evaluate',
  compare: 'Compare',
  discard: 'Discard',
  reuse: 'Reuse / Result',
  camera: 'Zoom',
};

export const beatDurations: Record<Beat, number> = {
  bracket: 700,
  ratio: 1100,
  place: 1650,
  evaluate: 1100,
  compare: 1850,
  discard: 1250,
  reuse: 1050,
  camera: 1450,
};

export const quickScale = 0.35;
export const stepHold = 350;

export interface BeatSlice {
  id: Beat;
  start: number;
  duration: number;
}

export interface Timeline {
  beats: BeatSlice[];
  total: number;
}

export interface ReusedTrial {
  from: 'alpha' | 'beta';
  to: 'alpha' | 'beta';
  value: number;
}

export function buildTimeline(scale = 1): Timeline {
  const factor = Math.max(0.05, scale);
  let cursor = 0;
  const beats = beatOrder.map((id) => {
    const duration = beatDurations[id] * factor;
    const slice = { id, start: cursor, duration };
    cursor += duration;
    return slice;
  });
  return { beats, total: cursor };
}

/** Adaptive pedagogical pacing: teach Step 1 fully, pick up pace on middle steps, slow down for final split & stop. */
export function buildStepTimeline(stepIndex: number, totalSteps: number, modeScale = 1): Timeline {
  const isMiddle = totalSteps > 2 && stepIndex > 1 && stepIndex < totalSteps;
  const isFinal = totalSteps > 0 && stepIndex >= totalSteps;
  const beatMultipliers: Record<Beat, number> = isMiddle
    ? {
        bracket: 0.48,
        ratio: 0.42,
        place: 0.68,
        evaluate: 0.58,
        compare: 0.78,
        discard: 0.72,
        reuse: 0.62,
        camera: 0.76,
      }
    : isFinal
      ? {
          bracket: 0.75,
          ratio: 1.15,
          place: 0.95,
          evaluate: 0.9,
          compare: 1.15,
          discard: 0.95,
          reuse: 1.05,
          camera: 0.95,
        }
      : {
          bracket: 0.95,
          ratio: 1.0,
          place: 1.0,
          evaluate: 0.95,
          compare: 1.2,
          discard: 1.0,
          reuse: 0.9,
          camera: 0.92,
        };

  const factor = Math.max(0.05, modeScale);
  let cursor = 0;
  const beats = beatOrder.map((id) => {
    const duration = beatDurations[id] * beatMultipliers[id] * factor;
    const slice = { id, start: cursor, duration };
    cursor += duration;
    return slice;
  });
  return { beats, total: cursor };
}

export function locate(timeline: Timeline, elapsed: number) {
  const last = timeline.beats.length - 1;
  if (elapsed <= 0) return { index: 0, beat: timeline.beats[0].id, progress: 0 };
  if (elapsed >= timeline.total) return { index: last, beat: timeline.beats[last].id, progress: 1 };
  for (let index = 0; index <= last; index++) {
    const slice = timeline.beats[index];
    if (elapsed < slice.start + slice.duration) {
      const progress = slice.duration > 0 ? Math.max(0, Math.min(1, (elapsed - slice.start) / slice.duration)) : 1;
      return { index, beat: slice.id, progress };
    }
  }
  return { index: last, beat: timeline.beats[last].id, progress: 1 };
}

export function beatProgress(timeline: Timeline, elapsed: number, id: Beat): number {
  const slice = timeline.beats.find((item) => item.id === id);
  if (!slice) return 0;
  if (elapsed <= slice.start) return 0;
  if (elapsed >= slice.start + slice.duration) return 1;
  return slice.duration > 0 ? (elapsed - slice.start) / slice.duration : 1;
}

function clamp01(t: number) {
  return Math.max(0, Math.min(1, t));
}

export function easeInOutCubic(t: number) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2;
}

export function easeOutCubic(t: number) {
  const x = clamp01(t);
  return 1 - (1 - x) ** 3;
}

export function easeOutBack(t: number, overshoot = 1.4) {
  const u = clamp01(t) - 1;
  return 1 + (overshoot + 1) * u * u * u + overshoot * u * u;
}

export function easeInOutQuart(t: number) {
  const x = clamp01(t);
  return x < 0.5 ? 8 * x * x * x * x : 1 - ((-2 * x + 2) ** 4) / 2;
}

export function easeSpring(t: number) {
  const x = clamp01(t);
  if (x === 0 || x === 1) return x;
  return 1 - Math.exp(-6.5 * x) * Math.cos(10.5 * x);
}

export function reusedPoint(step: SearchStep | undefined, next: SearchStep | undefined): ReusedTrial | null {
  if (!step || !next) return null;
  const tol = 1e-9 * Math.max(1, Math.abs(step.before.b - step.before.a));
  if (Math.abs(next.beta - step.alpha) <= tol) {
    return { from: 'alpha', to: 'beta', value: step.alpha };
  }
  if (Math.abs(next.alpha - step.beta) <= tol) {
    return { from: 'beta', to: 'alpha', value: step.beta };
  }
  return null;
}

export function captionFor(
  beat: Beat,
  step: SearchStep & { iteration?: number },
  result: SearchResult & { method?: 'fib' | 'gss'; input: SearchResult['input'] & { goal?: 'min' | 'max' } },
  reuse: ReusedTrial | null,
): string {
  const isGss = result.method === 'gss';
  const isMax = isGss && result.input.goal === 'max';
  const optWord = isMax ? 'maximizer' : 'minimizer';
  const leftName = isGss ? `a_${(step.iteration ?? step.k - 1) + 1}` : 'α';
  const rightName = isGss ? `b_${(step.iteration ?? step.k - 1) + 1}` : 'β';
  const index = !isGss && result.plan ? result.plan.count - step.k + 2 : 0;

  switch (beat) {
    case 'bracket':
      return isGss
        ? `Iteration ${step.iteration ?? step.k - 1}: interval ${interval(step.before)}, width ${format(step.before.b - step.before.a)}.`
        : `Step ${step.k}: interval ${interval(step.before)}, width ${format(step.before.b - step.before.a)}.`;
    case 'ratio':
      if (isGss) {
        return `Golden ratio p = (3 − √5)/2 ≈ ${format(step.ratio, 6)} — shrinks bracket by 38.2% every iteration.`;
      }
      return step.final
        ? `Last iteration N: p_${step.k} = 1/2 − ε₁ = 0.5 − ${format(result.input.perturbation)} = ${format(step.ratio, 6)} so points stay distinct.`
        : `p_${step.k} = 1 − F_${index - 1}/F_${index} = ${format(step.ratio, 6)} (0 ≤ p_k ≤ 1/2).`;
    case 'place':
      return isGss
        ? `${leftName} = a + p(b − a) = ${format(step.alpha)}, ${rightName} = a + (1 − p)(b − a) = ${format(step.beta)}.`
        : `α = a + p_${step.k}(b − a) = ${format(step.alpha)}, β = b − p_${step.k}(b − a) = ${format(step.beta)}.`;
    case 'evaluate':
      return `Evaluate objective: f(${leftName}) = ${format(step.fAlpha, 6)}, f(${rightName}) = ${format(step.fBeta, 6)}.`;
    case 'compare': {
      const cmp = step.fAlpha < step.fBeta ? '<' : step.fAlpha > step.fBeta ? '>' : '=';
      if (step.decision === 'left') {
        return `f(${leftName}) ${cmp} f(${rightName}) (${format(step.fAlpha, 6)} ${cmp} ${format(step.fBeta, 6)}) → ${optWord} lies left of ${rightName}.`;
      }
      if (step.decision === 'right') {
        return `f(${leftName}) ${cmp} f(${rightName}) (${format(step.fAlpha, 6)} ${cmp} ${format(step.fBeta, 6)}) → ${optWord} lies right of ${leftName}.`;
      }
      return `f(${leftName}) = f(${rightName}) (${format(step.fAlpha, 6)}) → tie, retain ${isGss ? 'right' : 'left'} interval by convention.`;
    }
    case 'discard': {
      const cmp = step.fAlpha < step.fBeta ? '<' : step.fAlpha > step.fBeta ? '>' : '=';
      if (step.decision === 'left') return `f(${leftName}) ${cmp} f(${rightName}) → retain ${interval(step.after)}, discard right of ${rightName}.`;
      if (step.decision === 'right') return `f(${leftName}) ${cmp} f(${rightName}) → retain ${interval(step.after)}, discard left of ${leftName}.`;
      return isGss
        ? `f(${leftName}) = f(${rightName}) → retain ${interval(step.after)} by tie convention, discard left of ${leftName}.`
        : `f(${leftName}) = f(${rightName}) → retain ${interval(step.after)} by tie convention, discard right of ${rightName}.`;
    }
    case 'reuse':
      if (reuse) {
        const nextIdx = (step.iteration ?? step.k - 1) + 2;
        const target = isGss ? (reuse.to === 'alpha' ? `a_${nextIdx}` : `b_${nextIdx}`) : (reuse.to === 'alpha' ? 'α' : 'β');
        return `Kept point x = ${format(reuse.value)} becomes next step's ${target} — only 1 new evaluation needed.`;
      }
      if (step.final) {
        const midpoint = (step.after.a + step.after.b) / 2;
        return `Converged: ${optWord} x* ≈ ${format(midpoint)} in ${interval(step.after)}, width ${format(step.width)} ${isGss ? '<' : '≤'} ε (${format(result.input.tolerance)}).`;
      }
      return `Last iteration uses p_N = 1/2 − ε₁ so α and β stay distinct instead of coinciding at the midpoint.`;
    case 'camera':
      return `Updated interval ${interval(step.after)}, width ${format(step.width)}.`;
  }
}

export function stageCueFor(
  beat: Beat,
  step: SearchStep & { iteration?: number },
  result: SearchResult & { method?: 'fib' | 'gss'; input: SearchResult['input'] & { goal?: 'min' | 'max' } },
  reuse: ReusedTrial | null,
): string {
  const isGss = result.method === 'gss';
  const index = !isGss && result.plan ? result.plan.count - step.k + 2 : 0;
  const sub = isGss ? String((step.iteration ?? step.k - 1) + 1) : '';
  const leftName = isGss ? `a${sub}` : 'α';
  const rightName = isGss ? `b${sub}` : 'β';
  const keepRight = isGss ? step.decision !== 'left' : step.decision === 'right';

  switch (beat) {
    case 'bracket':
      return `① Bracket ${interval(step.before)}`;
    case 'ratio':
      if (isGss) return `② Golden ratio p = (3−√5)/2 ≈ ${format(step.ratio, 4)}`;
      return step.final
        ? `② Split midpoint by ε₁ = ${format(result.input.perturbation)}`
        : `② Ratio 1 − F${index - 1}/F${index} = ${format(step.ratio, 4)}`;
    case 'place':
      return `③ Slide ${leftName} & ${rightName} along curve`;
    case 'evaluate':
      return `④ Read heights f(${leftName}) & f(${rightName})`;
    case 'compare': {
      const sym = step.fAlpha < step.fBeta ? '<' : step.fAlpha > step.fBeta ? '>' : '=';
      return `⑤ Pause & compare: f(${leftName}) ${sym} f(${rightName})`;
    }
    case 'discard':
      return keepRight
        ? `⑥ Fade out left of ${leftName}`
        : `⑥ Fade out right of ${rightName}`;
    case 'reuse':
      if (reuse) {
        const nextIdx = (step.iteration ?? step.k - 1) + 2;
        const target = isGss ? (reuse.to === 'alpha' ? `a${nextIdx}` : `b${nextIdx}`) : (reuse.to === 'alpha' ? 'α' : 'β');
        return `⑦ Pin reused point → ${target}`;
      }
      if (step.final) return `⑦ Converged: x* ≈ ${format((step.after.a + step.after.b) / 2)}`;
      return `⑦ Prepare final ε₁ split`;
    case 'camera':
      return step.final
        ? `⑧ Zoom into final bracket ${interval(step.after)}`
        : `⑧ Zoom into ${interval(step.after)}`;
  }
}

export function narrationFor(
  beat: Beat,
  beatProg: number,
  step: SearchStep & { iteration?: number },
  result: SearchResult & { method?: 'fib' | 'gss'; input: SearchResult['input'] & { goal?: 'min' | 'max' } },
  reuseIn: ReusedTrial | null,
  reuseOut: ReusedTrial | null,
): string {
  const isGss = result.method === 'gss';
  const subNum = (step.iteration ?? step.k - 1) + 1;
  const subDigits = '₀₁₂₃₄₅₆₇₈₉';
  const toSub = (n: number) => String(n).replace(/[0-9]/g, ch => subDigits[Number(ch)]);
  const leftName = isGss ? `a${toSub(subNum)}` : 'α';
  const rightName = isGss ? `b${toSub(subNum)}` : 'β';
  const keepRight = isGss ? step.decision !== 'left' : step.decision === 'right';
  const cmp = step.fAlpha < step.fBeta ? '<' : step.fAlpha > step.fBeta ? '>' : '=';
  const fAStr = format(step.fAlpha, 4);
  const fBStr = format(step.fBeta, 4);
  const keepDecision = keepRight
    ? `Keep ${interval(step.after)}. Discard everything to the left of ${leftName}.`
    : `Keep ${interval(step.after)}. Discard everything to the right of ${rightName}.`;
  const mid = (step.after.a + step.after.b) / 2;
  const tolOp = isGss ? '<' : '≤';

  switch (beat) {
    case 'bracket':
      return isGss
        ? `Iteration ${step.iteration ?? step.k - 1}: Inspect bracket ${interval(step.before)} (width ${format(step.before.b - step.before.a)}).`
        : `Step ${step.k}: Inspect bracket ${interval(step.before)} (width ${format(step.before.b - step.before.a)}).`;
    case 'ratio':
      if (isGss) {
        return `Apply constant golden ratio p = (3 − √5)/2 ≈ ${format(step.ratio, 4)} to place ${leftName} and ${rightName}.`;
      }
      if (step.final) {
        return `Final midpoint split: p${toSub(step.k)} = 1/2 − ε₁ = ${format(step.ratio, 4)} so α and β stay distinct.`;
      }
      return `Fibonacci ratio p${toSub(step.k)} = ${format(step.ratio, 4)} positions α and β inside ${interval(step.before)}.`;
    case 'place':
      if (reuseIn) {
        const pinned = reuseIn.to === 'alpha' ? leftName : rightName;
        const moving = reuseIn.to === 'alpha' ? rightName : leftName;
        return `Keep reused ${pinned} = ${format(reuseIn.value)} pinned on the curve; slide only new ${moving} along f(x).`;
      }
      return `Slide ${leftName} = ${format(step.alpha)} and ${rightName} = ${format(step.beta)} smoothly along f(x).`;
    case 'evaluate':
      return `Read heights on the curve: f(${leftName}) = ${fAStr}, f(${rightName}) = ${fBStr}.`;
    case 'compare':
      if (beatProg < 0.44) {
        return `Compare heights: ${fAStr} ${cmp} ${fBStr} (f(${leftName}) ${cmp} f(${rightName})).`;
      }
      return `${fAStr} ${cmp} ${fBStr} — ${keepDecision}`;
    case 'discard':
      return keepDecision;
    case 'reuse':
      if (step.final) {
        return `Tolerance reached. Width ${format(step.width)} ${tolOp} ε (${format(result.input.tolerance)}). Midpoint estimate: ${format(mid)}.`;
      }
      if (reuseOut) {
        const nextTarget = isGss
          ? (reuseOut.to === 'alpha' ? `a${toSub(subNum + 1)}` : `b${toSub(subNum + 1)}`)
          : (reuseOut.to === 'alpha' ? 'α' : 'β');
        return `Pin x = ${format(reuseOut.value)} on the curve as next step’s ${nextTarget} — only 1 new evaluation needed.`;
      }
      return `Retained ${interval(step.after)}. Next step uses the final ε₁ midpoint split.`;
    case 'camera':
      if (step.final) {
        return `Tolerance reached. Width ${format(step.width)} ${tolOp} ε (${format(result.input.tolerance)}). Midpoint estimate: ${format(mid)}.`;
      }
      return `Zooming smoothly into retained bracket ${interval(step.after)}…`;
  }
}
