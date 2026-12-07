import assert from 'node:assert/strict';
import test from 'node:test';
import { fibonacciSearch, planSearch } from '../src/math/fibonacci.ts';

const lecture = { a: 0, b: 2, tolerance: 0.3, perturbation: 0.1 };
const quartic = x => x ** 4 - 14 * x ** 3 + 60 * x ** 2 - 70 * x;
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) <= 1e-12, actual + ' ≠ ' + expected);

test('matches every ratio, retained interval, and final width in the lecture exercise', () => {
  const result = fibonacciSearch(lecture, quartic);
  assert.deepEqual(result.plan.fib, [1, 1, 2, 3, 5, 8]);
  assert.equal(result.plan.count, 4);
  assert.deepEqual(result.steps.map(row => row.ratio), [0.375, 0.4, 1 / 3, 0.4]);
  assert.deepEqual(result.steps.map(row => row.decision), ['left', 'right', 'left', 'right']);
  const expected = [[0, 1.25], [0.5, 1.25], [0.5, 1], [0.7, 1]];
  result.steps.forEach((row, i) => {
    near(row.after.a, expected[i][0]);
    near(row.after.b, expected[i][1]);
    near(row.fAlpha, quartic(row.alpha));
    near(row.fBeta, quartic(row.beta));
    near(row.width, row.after.b - row.after.a);
    if (i) assert.deepEqual(row.before, result.steps[i - 1].after);
  });
  near(result.steps[0].fAlpha, -24.33984375);
  near(result.steps[0].fBeta, -18.65234375);
  near(result.finalWidth, 0.3);
  assert.equal(result.steps.at(-1).final, true);
});

test('selects the smallest valid iteration count and honors perturbation', () => {
  const { count, fib, bound } = planSearch({ ...lecture, perturbation: 0.15 });
  assert.equal(count, 5);
  assert.ok(bound <= lecture.tolerance);
  assert.ok(2 * 1.3 / fib[count] > lecture.tolerance);
  const { steps } = fibonacciSearch({ ...lecture, perturbation: 0.15 }, quartic);
  near(steps.at(-1).ratio, 0.35);
});

test('zero iterations when the initial bracket already meets tolerance', () => {
  const result = fibonacciSearch({ ...lecture, tolerance: 2 }, () => assert.fail('No trial should be evaluated.'));
  assert.equal(result.plan.count, 0);
  assert.deepEqual(result.finalInterval, { a: 0, b: 2 });
});

test('one iteration, exact ties, and monotonic objectives', () => {
  const input = { ...lecture, tolerance: 1.3 };
  const tied = fibonacciSearch(input, x => (x - 1) ** 2);
  assert.equal(tied.plan.count, 1);
  assert.equal(tied.steps[0].decision, 'tie');
  assert.deepEqual(tied.finalInterval, { a: 0, b: 1.2 });
  assert.equal(fibonacciSearch(lecture, x => x).finalInterval.a, 0);
  assert.equal(fibonacciSearch(lecture, x => -x).finalInterval.b, 2);
});

test('rejects invalid inputs, undefined trials, and collapsed floating-point trials', () => {
  for (const input of [
    { ...lecture, a: 2 }, { ...lecture, b: Infinity },
    { ...lecture, tolerance: 0 }, { ...lecture, perturbation: 0 },
    { ...lecture, perturbation: 0.5 },
  ]) assert.throws(() => planSearch(input));
  assert.throws(() => fibonacciSearch(lecture, () => NaN), /finite real values/);
  assert.throws(() => fibonacciSearch({ ...lecture, a: 1, b: 1 + Number.EPSILON, tolerance: 1e-18 }, x => x), /collapse/);
});
