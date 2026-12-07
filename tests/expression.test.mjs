import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { format } from '../src/math/format.ts';

const source = readFileSync(new URL('../offline/offline-expression.js', import.meta.url), 'utf8');
const context = vm.createContext({ format, Math, Number, Map, Object, Set, Error });
vm.runInContext(source, context, { filename: 'offline-expression.js' });
const { compileObjective, normalizeExcelExpression } = context;

function near(actual, expected, tol = 1e-12) {
  assert.ok(Math.abs(actual - expected) <= tol, `expected ${actual} within ${tol} of ${expected}`);
}

test('evaluates standard math, constants, unicode symbols, and binary functions', () => {
  const quartic = compileObjective('x^4 - 14x^3 + 60x^2 - 70x');
  near(quartic.evaluate(0.75), -24.33984375);

  const prefixed = compileObjective('f(x) = 3×x^2 − 6×x + 10 ÷ 2');
  near(prefixed.evaluate(1), 2);

  const trig = compileObjective('sin(pi * x) + cos(tau * x) + ln(e) + pow(2, 3) + min(4, 1) + max(-2, 5)');
  near(trig.evaluate(0.5), 1 + (-1) + 1 + 8 + 1 + 5);
});

test('supports Excel formulas, absolute cell references, PI(), and case-insensitivity', () => {
  assert.equal(normalizeExcelExpression('=LN(A2^2 + 1) - COS(A2)'), 'LN(x^2 + 1) - COS(x)');
  assert.equal(normalizeExcelExpression('=LN($A$2^2 + 1) - COS($A$2)'), 'LN(x^2 + 1) - COS(x)');

  const excel = compileObjective('=LN($A$2^2 + 1) - COS($A$2)');
  near(excel.evaluate(1.5), Math.log(1.5 ** 2 + 1) - Math.cos(1.5));

  const withPi = compileObjective('=PI()*A2 + pi()');
  near(withPi.evaluate(2), 3 * Math.PI);

  const mixedCase = compileObjective('=SIN(X) + COS(x) + ABS(-X)');
  near(mixedCase.evaluate(0.5), Math.sin(0.5) + Math.cos(0.5) + 0.5);
});

test('preserves unary precedence and valid implicit multiplication', () => {
  const negSq = compileObjective('-x^2');
  near(negSq.evaluate(3), -9);
  near(compileObjective('(-x)^2').evaluate(3), 9);
  near(compileObjective('2^3^2').evaluate(0), 512);

  near(compileObjective('14x^3').evaluate(2), 112);
  near(compileObjective('2x').evaluate(4), 8);
  near(compileObjective('2(x+1)').evaluate(4), 10);
  near(compileObjective('2sin(x)').evaluate(Math.PI / 6), 1);
  near(compileObjective('(x+1)(x-1)').evaluate(5), 24);
  near(compileObjective('x(x+1)').evaluate(3), 12);
  near(compileObjective('pi x').evaluate(2), 2 * Math.PI);
});

test('parses scientific notation without misclassifying exponents as Excel cell refs', () => {
  assert.equal(normalizeExcelExpression('1e2'), '1e2');
  near(compileObjective('1e2').evaluate(7), 100);
  near(compileObjective('2.5e-4').evaluate(3), 0.00025);

  assert.equal(normalizeExcelExpression('=1e3 * A2^2'), '1e3 * x^2');
  near(compileObjective('=1e3*A2^2').evaluate(2), 4000);
  near(compileObjective('=1e3 * A2^2').evaluate(2), 4000);

  assert.equal(normalizeExcelExpression('=2*E2 + 1e2'), '2*x + 1e2');
  near(compileObjective('=2*E2 + 1e2').evaluate(5), 110);

  near(compileObjective('=1.5E+2 * $E$2 - 3e-1').evaluate(2), 299.7);
});

test('rejects non-finite numeric overflow and out-of-domain evaluations', () => {
  assert.throws(() => compileObjective('1e309'), /not a finite number/i);
  assert.throws(() => compileObjective('=1e309 + A2'), /not a finite number/i);

  const reciprocal = compileObjective('1 / x');
  assert.throws(() => reciprocal.evaluate(0), /finite real domain/i);
  const logFn = compileObjective('ln(x)');
  assert.throws(() => logFn.evaluate(-1), /finite real domain/i);
});

test('rejects malformed numbers and invalid numeric-to-numeric implicit multiplication', () => {
  for (const bad of ['1.2.3', '1..2', '1e2.3', '.', '2 3', '1 000 * x^2', '1.2 .3']) {
    assert.throws(() => compileObjective(bad), `expected syntax error for "${bad}"`);
  }
});

test('rejects multi-cell Excel formulas, XSS payloads, and prototype escapes', () => {
  for (const bad of [
    'A2 + B2',
    '=A2 + B2',
    '<img src=x onerror=1>',
    'constructor.constructor("return 1")()',
    '__proto__',
    'toString(x)',
    'valueOf(x)',
    'window.alert(1)',
  ]) {
    assert.throws(() => compileObjective(bad), `expected rejection for "${bad}"`);
  }
});

test('enforces raw length > 500, normalized length > 220, and non-string/empty rejections', () => {
  assert.throws(() => compileObjective(' '.repeat(501)), /1–220 characters/);
  assert.throws(() => compileObjective('x + '.repeat(130) + 'x'), /1–220 characters/);
  assert.throws(() => compileObjective('x+'.repeat(115) + 'x'), /1–220 characters/);
  assert.throws(() => compileObjective(''), /1–220 characters/);
  assert.throws(() => compileObjective('   '), /1–220 characters/);
  assert.throws(() => compileObjective(null), /1–220 characters/);
  assert.throws(() => compileObjective(42), /1–220 characters/);
});

test('enforces recursion depth limit > 48 across parens, unary chains, powers, and calls', () => {
  assert.throws(() => compileObjective('('.repeat(60) + 'x' + ')'.repeat(60)), /too deep/i);
  assert.throws(() => compileObjective('-'.repeat(60) + 'x'), /too deep/i);
  assert.throws(() => compileObjective('2^'.repeat(55) + '2'), /too deep/i);
  assert.throws(() => compileObjective('ln('.repeat(50) + 'x' + ')'.repeat(50)), /too deep/i);

  // Moderate nesting within MAX_DEPTH succeeds
  near(compileObjective('('.repeat(12) + 'x + 1' + ')'.repeat(12)).evaluate(4), 5);
});
