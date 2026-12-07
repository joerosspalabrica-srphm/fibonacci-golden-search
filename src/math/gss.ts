import type { Interval } from './fibonacci.ts';

export type OptimizationGoal = 'min' | 'max';

export interface GssInput extends Interval {
  tolerance: number;
  goal: OptimizationGoal;
}

export interface GssStep {
  k: number;
  iteration: number;
  before: Interval;
  after: Interval;
  ratio: number;
  alpha: number;
  beta: number;
  fAlpha: number;
  fBeta: number;
  beforeWidth: number;
  width: number;
  decision: 'left' | 'right' | 'tie';
  status: 'CONTINUE' | 'STOP';
  final: boolean;
}

export interface GssTableRow {
  iteration: number;
  a: number;
  b: number;
  aNext: number;
  bNext: number;
  fANext: number;
  fBNext: number;
  width: number;
  decision: 'left' | 'right' | 'tie';
  decisionLabel: string;
  status: 'CONTINUE' | 'STOP';
  stepIndex: number;
}

export interface GssResult {
  method: 'gss';
  input: GssInput;
  p: number;
  oneMinusP: number;
  estimatedIterations: number;
  steps: GssStep[];
  tableRows: GssTableRow[];
  finalInterval: Interval;
  finalWidth: number;
  approxOptimum: number;
  approxValue: number;
}

export const GOLDEN_P = (3 - Math.sqrt(5)) / 2;
export const GOLDEN_ONE_MINUS_P = (Math.sqrt(5) - 1) / 2;
const GSS_MAX_ITERATIONS = 200;

function gssWithinTolerance(width: number, tolerance: number) {
  return width < tolerance || Math.abs(width - tolerance) <= 4 * Number.EPSILON * Math.max(1, tolerance);
}

function decideGss(fAlpha: number, fBeta: number, goal: OptimizationGoal): 'left' | 'right' | 'tie' {
  if (fAlpha === fBeta) return 'tie';
  if (goal === 'max') return fAlpha > fBeta ? 'left' : 'right';
  return fAlpha < fBeta ? 'left' : 'right';
}

function gssDecisionLabel(decision: 'left' | 'right' | 'tie') {
  // CCS 239 Unit 1.3 Slide 37 & 42: f(a_1) < f(b_1) keeps [a, b_{i+1}], f(a_1) >= f(b_1) keeps [a_{i+1}, b].
  return decision === 'left' ? 'Keep [a, bᵢ₊₁]' : 'Keep [aᵢ₊₁, b]';
}

export function estimateGssIterations(width: number, tolerance: number) {
  if (width <= 0 || tolerance <= 0 || gssWithinTolerance(width, tolerance)) return 0;
  return Math.max(1, Math.ceil(Math.log(tolerance / width) / Math.log(GOLDEN_ONE_MINUS_P)));
}

export function goldenSectionSearch(input: GssInput, evaluate: (x: number) => number): GssResult {
  const { a, b, tolerance, goal } = input;
  const initialWidth = b - a;
  if (!Number.isFinite(a) || !Number.isFinite(b) || a >= b || !Number.isFinite(initialWidth)) {
    throw new Error('Enter finite bounds with a lower bound smaller than the upper bound and a finite width.');
  }
  if (!Number.isFinite(tolerance) || tolerance <= 0) {
    throw new Error('Tolerance must be a finite number greater than zero.');
  }

  const steps: GssStep[] = [];
  const tableRows: GssTableRow[] = [];
  let current: Interval = { a, b };

  for (let iteration = 0; iteration <= GSS_MAX_ITERATIONS; iteration++) {
    const curA = current.a;
    const curB = current.b;
    const curWidth = curB - curA;
    const stopNow = gssWithinTolerance(curWidth, tolerance);

    const alpha = curA + GOLDEN_P * curWidth;
    const beta = curA + GOLDEN_ONE_MINUS_P * curWidth;
    if (!(curA < alpha && alpha < beta && beta < curB)) {
      if (stopNow) {
        const mid = curA + (curB - curA) / 2;
        const fMid = evaluate(mid);
        if (!Number.isFinite(fMid)) {
          throw new Error('The objective must return finite real values on the final bracket.');
        }
        tableRows.push({
          iteration,
          a: curA,
          b: curB,
          aNext: alpha,
          bNext: beta,
          fANext: fMid,
          fBNext: fMid,
          width: curWidth,
          decision: 'tie',
          decisionLabel: gssDecisionLabel('tie'),
          status: 'STOP',
          stepIndex: steps.length,
        });
        break;
      }
      throw new Error('Trial points collapse at iteration ' + iteration + '. Increase the tolerance or rescale the bounds.');
    }

    const fAlpha = evaluate(alpha);
    const fBeta = evaluate(beta);
    if (!Number.isFinite(fAlpha) || !Number.isFinite(fBeta)) {
      throw new Error('The objective must return finite real values at both trial points in iteration ' + iteration + '.');
    }

    const decision = decideGss(fAlpha, fBeta, goal);
    // Slide 37/42 convention: strict inequality keeps left [a, b_{i+1}]; tie (>= or <=) keeps right [a_{i+1}, b].
    const after: Interval = decision === 'left' ? { a: curA, b: beta } : { a: alpha, b: curB };
    const nextWidth = after.b - after.a;

    tableRows.push({
      iteration,
      a: curA,
      b: curB,
      aNext: alpha,
      bNext: beta,
      fANext: fAlpha,
      fBNext: fBeta,
      width: curWidth,
      decision,
      decisionLabel: gssDecisionLabel(decision),
      status: stopNow ? 'STOP' : 'CONTINUE',
      stepIndex: stopNow ? steps.length : iteration + 1,
    });

    if (stopNow) break;

    if (iteration === GSS_MAX_ITERATIONS) {
      throw new Error('Golden Section Search reached the 200-iteration limit. Increase the tolerance or rescale the bounds.');
    }

    const isFinalStep = gssWithinTolerance(nextWidth, tolerance);
    steps.push({
      k: iteration + 1,
      iteration,
      before: current,
      after,
      ratio: GOLDEN_P,
      alpha,
      beta,
      fAlpha,
      fBeta,
      beforeWidth: curWidth,
      width: nextWidth,
      decision,
      status: isFinalStep ? 'STOP' : 'CONTINUE',
      final: isFinalStep,
    });
    current = after;
  }

  const finalInterval = current;
  const finalWidth = finalInterval.b - finalInterval.a;
  const approxOptimum = finalInterval.a + (finalInterval.b - finalInterval.a) / 2;
  const approxValue = evaluate(approxOptimum);
  if (!Number.isFinite(approxValue)) {
    throw new Error('The objective must return a finite real value at the final midpoint estimate.');
  }

  return {
    method: 'gss',
    input,
    p: GOLDEN_P,
    oneMinusP: GOLDEN_ONE_MINUS_P,
    estimatedIterations: estimateGssIterations(initialWidth, tolerance),
    steps,
    tableRows,
    finalInterval,
    finalWidth,
    approxOptimum,
    approxValue,
  };
}
