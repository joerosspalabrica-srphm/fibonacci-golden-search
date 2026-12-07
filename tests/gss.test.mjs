import assert from 'node:assert/strict';
import test from 'node:test';
import { GOLDEN_ONE_MINUS_P, GOLDEN_P, goldenSectionSearch } from '../src/math/gss.ts';

const example9 = x => 3 * x * x - 6 * x + 5;
const example8 = x => (((x - 14) * x + 60) * x - 70) * x;

function close(actual, expected, tolerance = 5e-7) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `expected ${actual} within ${tolerance} of ${expected}`);
}

test('matches every row of the uploaded GSS Excel template (Example 9, Minimization)', () => {
  const result = goldenSectionSearch({ a: 0.5, b: 2, tolerance: 0.1, goal: 'min' }, example9);

  close(result.p, 0.381966, 1e-6);
  close(result.oneMinusP, 0.618034, 1e-6);
  assert.equal(result.steps.length, 6);
  assert.equal(result.tableRows.length, 7);

  const expectedRows = [
    [0, 0.500000, 2.000000, 1.072949, 1.427051, 2.015965, 2.547118, 1.500000, 'left', 'CONTINUE'],
    [1, 0.500000, 1.427051, 0.854102, 1.072949, 2.063859, 2.015965, 0.927051, 'right', 'CONTINUE'],
    [2, 0.854102, 1.427051, 1.072949, 1.208204, 2.015965, 2.130047, 0.572949, 'left', 'CONTINUE'],
    [3, 0.854102, 1.208204, 0.989357, 1.072949, 2.000340, 2.015965, 0.354102, 'left', 'CONTINUE'],
    [4, 0.854102, 1.072949, 0.937694, 0.989357, 2.011646, 2.000340, 0.218847, 'right', 'CONTINUE'],
    [5, 0.937694, 1.072949, 0.989357, 1.021286, 2.000340, 2.001359, 0.135255, 'left', 'CONTINUE'],
    [6, 0.937694, 1.021286, 0.969623, 0.989357, 2.002768, 2.000340, 0.083592, 'right', 'STOP'],
  ];

  expectedRows.forEach(([iter, a, b, aNext, bNext, fA, fB, width, decision, status], i) => {
    const row = result.tableRows[i];
    assert.equal(row.iteration, iter);
    close(row.a, a, 1e-6);
    close(row.b, b, 1e-6);
    close(row.aNext, aNext, 1e-6);
    close(row.bNext, bNext, 1e-6);
    close(row.fANext, fA, 1e-6);
    close(row.fBNext, fB, 1e-6);
    close(row.width, width, 1e-6);
    assert.equal(row.decision, decision);
    assert.equal(row.status, status);
  });

  close(result.finalInterval.a, 0.937694, 1e-6);
  close(result.finalInterval.b, 1.021286, 1e-6);
  close(result.finalWidth, 0.083592, 1e-6);
  close(result.approxOptimum, 0.979490, 1e-6);
  close(result.approxValue, 2.001262, 1e-6);
});

test('supports maximization with exact opposite decision rule', () => {
  const maxFn = x => -example9(x); // maximum at x = 1, f(1) = -2
  const minRes = goldenSectionSearch({ a: 0.5, b: 2, tolerance: 0.1, goal: 'min' }, example9);
  const maxRes = goldenSectionSearch({ a: 0.5, b: 2, tolerance: 0.1, goal: 'max' }, maxFn);

  assert.equal(maxRes.steps.length, minRes.steps.length);
  close(maxRes.finalInterval.a, minRes.finalInterval.a, 1e-12);
  close(maxRes.finalInterval.b, minRes.finalInterval.b, 1e-12);
  close(maxRes.approxOptimum, minRes.approxOptimum, 1e-12);
  close(maxRes.approxValue, -minRes.approxValue, 1e-12);
});

test('solves Example 8 quartic and satisfies reuse identity across consecutive steps', () => {
  const result = goldenSectionSearch({ a: 0, b: 2, tolerance: 0.3, goal: 'min' }, example8);
  assert.equal(result.steps.length, 4);
  assert.ok(result.finalWidth < 0.3);
  for (let i = 0; i < result.steps.length - 1; i++) {
    const cur = result.steps[i];
    const next = result.steps[i + 1];
    if (cur.decision === 'left') close(next.beta, cur.alpha, 1e-12);
    else close(next.alpha, cur.beta, 1e-12);
  }
});

test('handles already-converged interval and invalid inputs cleanly', () => {
  const done = goldenSectionSearch({ a: 0.9, b: 1.0, tolerance: 0.2, goal: 'min' }, example9);
  assert.equal(done.steps.length, 0);
  assert.equal(done.tableRows.length, 1);
  assert.equal(done.tableRows[0].status, 'STOP');

  assert.throws(() => goldenSectionSearch({ a: 2, b: 1, tolerance: 0.1, goal: 'min' }, example9));
  assert.throws(() => goldenSectionSearch({ a: 0, b: 2, tolerance: 0, goal: 'min' }, example9));
  assert.throws(() => goldenSectionSearch({ a: 0, b: 2, tolerance: 0.1, goal: 'min' }, () => Number.NaN));
});
