import { compileObjective } from './expression';
import { fibonacciSearch } from './fibonacci';
import type { Draft } from './presets';

function readNumber(value: string, label: string) {
  const trimmed = value.trim().replaceAll('−', '-');
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(trimmed) || !Number.isFinite(Number(trimmed))) {
    throw new Error(label + ' must be a finite number, such as 0.3 or 1e-3.');
  }
  return Number(trimmed);
}

export function runSearch(draft: Draft) {
  const objective = compileObjective(draft.expression);
  const input = {
    a: readNumber(draft.a, 'Lower bound'),
    b: readNumber(draft.b, 'Upper bound'),
    tolerance: readNumber(draft.tolerance, 'Tolerance'),
    perturbation: readNumber(draft.perturbation, 'Final ratio offset'),
  };

  const result = fibonacciSearch(input, objective.evaluate);
  // Detect common domain errors across the requested domain, including its endpoints.
  // Sampling does not certify continuity or unimodality between sampled points.
  for (let i = 0; i <= 640; i++) {
    const x = i === 640 ? input.b : input.a + (input.b - input.a) * (i / 640);
    objective.evaluate(x);
  }
  return { result, expression: draft.expression, ...objective };
}
