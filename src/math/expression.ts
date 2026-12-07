import { parse, type MathNode } from 'mathjs';
import { format } from './format';

const constants = new Map(Object.entries({ pi: Math.PI, e: Math.E, tau: 2 * Math.PI }));
const functions = new Map(Object.entries({
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
  exp: Math.exp, sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs,
  ln: Math.log, log: Math.log, log10: Math.log10, log2: Math.log2,
  floor: Math.floor, ceil: Math.ceil, round: Math.round,
}));
const binary = new Map<string, (a: number, b: number) => number>([
  ['+', (a, b) => a + b], ['-', (a, b) => a - b], ['*', (a, b) => a * b],
  ['/', (a, b) => a / b], ['^', Math.pow], ['pow', Math.pow], ['min', Math.min], ['max', Math.max],
]);

type Evaluator = (x: number) => number;

/** Math.js parses the expression. Only this explicitly allowed scalar AST can run. */
function buildEvaluator(node: MathNode): Evaluator {
  switch (node.type) {
    case 'ConstantNode': {
      const { value } = node as import('mathjs').ConstantNode;
      if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error('Enter finite numerical literals.');
      return () => value;
    }
    case 'ParenthesisNode':
      return buildEvaluator((node as import('mathjs').ParenthesisNode).content);
    case 'SymbolNode': {
      const { name } = node as import('mathjs').SymbolNode;
      if (name === 'x') return x => x;
      const value = constants.get(name);
      if (value !== undefined) return () => value;
      throw new Error('Unknown symbol "' + name + '". Use x, e, pi, or tau.');
    }
    case 'OperatorNode': {
      const { op, args } = node as import('mathjs').OperatorNode;
      const [left, right] = args.map(buildEvaluator);
      if (args.length === 1 && (op === '+' || op === '-')) return x => op === '-' ? -left(x) : left(x);
      const operation = binary.get(op);
      if (args.length === 2 && operation) return x => operation(left(x), right(x));
      throw new Error('Unsupported operator "' + op + '". Use +, -, *, /, or ^.');
    }
    case 'FunctionNode': {
      const { fn, args } = node as import('mathjs').FunctionNode;
      const name = fn.type === 'SymbolNode' ? (fn as import('mathjs').SymbolNode).name : '';
      const unary = functions.get(name);
      const operation = name.length > 1 ? binary.get(name) : undefined;
      if (unary && args.length === 1) {
        const argument = buildEvaluator(args[0]);
        return x => unary(argument(x));
      }
      if (operation && args.length === 2) {
        const [left, right] = args.map(buildEvaluator);
        return x => operation(left(x), right(x));
      }
      if (unary || operation) throw new Error('Check the number of arguments to ' + name + '.');
      throw new Error('Unsupported function. Try sin, exp, log, sqrt, abs, min, max, or pow.');
    }
    default:
      throw new Error('Enter a scalar expression in x, such as (x - 1)^2.');
  }
}

export function compileObjective(source: string) {
  const normalized = source.trim().replaceAll('−', '-').replaceAll('×', '*').replaceAll('÷', '/').replaceAll('π', 'pi');
  if (!normalized || normalized.length > 220) throw new Error('Enter an objective expression of 1–220 characters.');
  let parsed: MathNode;
  try {
    parsed = parse(normalized);
  } catch (error) {
    throw new Error('Unable to parse f(x). ' + (error instanceof Error ? error.message : 'Check the expression.'));
  }
  const calculate = buildEvaluator(parsed);
  const evaluate = (x: number) => {
    const value = calculate(x);
    if (!Number.isFinite(value)) throw new Error('f(' + format(x, 8) + ') is outside the finite real domain. Check the expression or bounds.');
    return value;
  };
  return { evaluate, tex: parsed.toTex({ parenthesis: 'keep' }) };
}
