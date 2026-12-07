export interface Interval { a: number; b: number }

export interface SearchInput extends Interval {
  tolerance: number;
  perturbation: number;
}

export interface SearchPlan {
  count: number;
  fib: number[];
  bound: number;
}

export interface SearchStep {
  k: number;
  before: Interval;
  after: Interval;
  ratio: number;
  alpha: number;
  beta: number;
  fAlpha: number;
  fBeta: number;
  width: number;
  decision: 'left' | 'right' | 'tie';
  final: boolean;
}

export interface SearchResult {
  input: SearchInput;
  plan: SearchPlan;
  steps: SearchStep[];
  finalInterval: Interval;
  finalWidth: number;
}

/** Only compensate for a few representable rounding units near the threshold. */
function withinTolerance(value: number, tolerance: number) {
  return value <= tolerance || value - tolerance <= 4 * Number.EPSILON * tolerance;
}

export function planSearch(input: SearchInput): SearchPlan {
  const { a, b, tolerance, perturbation } = input;
  const width = b - a;
  if (!Number.isFinite(a) || !Number.isFinite(b) || a >= b || !Number.isFinite(width)) {
    throw new Error('Enter finite bounds with a lower bound smaller than the upper bound and a finite width.');
  }
  if (!Number.isFinite(tolerance) || tolerance <= 0) {
    throw new Error('Tolerance must be a finite number greater than zero.');
  }
  if (!Number.isFinite(perturbation) || perturbation <= 0 || perturbation >= 0.5) {
    throw new Error('Final ratio offset must be strictly between 0 and 0.5.');
  }
  if (withinTolerance(width, tolerance)) return { count: 0, fib: [1, 1], bound: width };

  const fib = [1, 1];
  for (let count = 1; ; count++) {
    const denominator = fib[count] + fib[count - 1];
    if (!Number.isFinite(denominator)) {
      throw new Error('The requested search exceeds floating-point range. Increase the tolerance or rescale the problem.');
    }
    fib.push(denominator);
    const bound = (width / denominator) * (1 + 2 * perturbation);
    if (withinTolerance(bound, tolerance)) return { count, fib, bound };
  }
}

/** Exact ties retain the left side. The planned contraction is unchanged. */
export function fibonacciSearch(input: SearchInput, evaluate: (x: number) => number): SearchResult {
  const plan = planSearch(input);
  const steps: SearchStep[] = [];
  let current = { a: input.a, b: input.b };
  for (let k = 1; k <= plan.count; k++) {
    const final = k === plan.count;
    const index = plan.count - k + 2;
    // F_(j-2) / F_j is algebraically identical to 1 - F_(j-1) / F_j.
    const ratio = final ? 0.5 - input.perturbation : plan.fib[index - 2] / plan.fib[index];
    const { a, b } = current;
    const offset = ratio * (b - a);
    const alpha = a + offset;
    const beta = b - offset;
    if (!(a < alpha && alpha < beta && beta < b)) {
      throw new Error('Trial points collapse at iteration ' + k + '. Increase the tolerance, adjust the final ratio offset, or rescale the bounds.');
    }
    const fAlpha = evaluate(alpha);
    const fBeta = evaluate(beta);
    if (!Number.isFinite(fAlpha) || !Number.isFinite(fBeta)) {
      throw new Error('The objective must return finite real values at both trial points in iteration ' + k + '.');
    }
    const decision = fAlpha < fBeta ? 'left' : fAlpha > fBeta ? 'right' : 'tie';
    const after = decision === 'right' ? { a: alpha, b } : { a, b: beta };
    const width = after.b - after.a;
    steps.push({ k, before: current, after, ratio, alpha, beta, fAlpha, fBeta, width, decision, final });
    current = after;
  }
  const last = steps.at(-1);
  const finalWidth = current.b - current.a;
  // Accumulated endpoint rounding can differ from the theoretical width.
  const scale = Math.max(Math.abs(current.a), Math.abs(current.b), finalWidth);
  const roundingAllowance = Math.min(8 * Number.EPSILON * scale, 1e-10 * input.tolerance);
  if (finalWidth > input.tolerance && finalWidth - input.tolerance > roundingAllowance) {
    throw new Error('The final interval misses the tolerance at this numerical scale. Increase the tolerance or rescale the bounds.');
  }
  return { input, plan, steps, finalInterval: last?.after ?? current, finalWidth };
}
