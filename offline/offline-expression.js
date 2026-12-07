const constants = new Map(Object.entries({ pi: Math.PI, e: Math.E, tau: 2 * Math.PI }));
const unaryFunctions = new Map(Object.entries({
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, exp: Math.exp, sqrt: Math.sqrt,
  cbrt: Math.cbrt, abs: Math.abs, ln: Math.log, log: Math.log, log10: Math.log10,
  log2: Math.log2, floor: Math.floor, ceil: Math.ceil, round: Math.round,
}));
const binaryFunctions = new Map(Object.entries({ pow: Math.pow, min: Math.min, max: Math.max }));
const arithmetic = new Map(Object.entries({
  '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b,
  '/': (a, b) => a / b, '^': Math.pow,
}));

function normalizeExcelExpression(source) {
  let expr = source.trim()
    .replace(/^(?:f\s*\(\s*x\s*\)\s*)?=\s*/i, '')
    .replaceAll('−', '-')
    .replaceAll('×', '*')
    .replaceAll('÷', '/')
    .replaceAll('π', 'pi')
    .replace(/\bpi\s*\(\s*\)/gi, 'pi');
  const tokenScan = /(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|(\$?[a-z][a-z0-9$]*)/gi;
  const words = [];
  for (const match of expr.matchAll(tokenScan)) {
    if (match[1]) words.push(match[1]);
  }
  const hasX = words.some(w => w.toLowerCase() === 'x');
  if (!hasX) {
    const cellRefs = new Set();
    for (const w of words) {
      const clean = w.replaceAll('$', '').toLowerCase();
      if (unaryFunctions.has(clean) || binaryFunctions.has(clean) || constants.has(clean)) continue;
      if (/^\$?[a-z]{1,2}\$?\d+$/i.test(w)) cellRefs.add(clean);
    }
    if (cellRefs.size === 1) {
      const [ref] = cellRefs;
      expr = expr.replace(tokenScan, (match, word) => {
        if (!word || !/^\$?[a-z]{1,2}\$?\d+$/i.test(word)) return match;
        return word.replaceAll('$', '').toLowerCase() === ref ? 'x' : match;
      });
    }
  }
  return expr;
}

function compileObjective(source) {
  if (typeof source !== 'string' || source.length > 500) throw new Error('Enter an objective expression of 1–220 characters.');
  const expression = normalizeExcelExpression(source);
  if (!expression || expression.length > 220) throw new Error('Enter an objective expression of 1–220 characters.');
  const tokens = expression.match(/(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?(?:\.[\d.]*)*|[a-z][a-z0-9]*|[^\s]/gi) ?? [];
  let index = 0;
  let depth = 0;
  const MAX_DEPTH = 48;
  const peek = () => tokens[index];
  function withDepth(run) {
    if (++depth > MAX_DEPTH) throw new Error('Expression nesting is too deep.');
    try {
      return run();
    } finally {
      depth--;
    }
  }
  function expect(token) {
    if (peek() !== token) throw new Error('Expected “' + token + '” in the objective.');
    index++;
  }
  function atom() {
    const token = tokens[index++];
    if (token === '(') {
      return withDepth(() => {
        const value = sum();
        expect(')');
        return value;
      });
    }
    if (/^[\d.]/.test(token ?? '')) {
      const num = Number(token);
      if (!Number.isFinite(num)) {
        throw new Error(Number.isNaN(num)
          ? 'Malformed number “' + token + '” in the objective.'
          : 'Numeric literal “' + token + '” is not a finite number.');
      }
      return () => num;
    }
    const lower = (token ?? '').toLowerCase();
    if (lower === 'x') return x => x;
    if (constants.has(lower)) return () => constants.get(lower);
    const fn = unaryFunctions.get(lower) ?? binaryFunctions.get(lower);
    if (!fn) throw new Error('Unexpected “' + (token ?? 'end of expression') + '”. Use x, numbers, or a supported function.');
    return withDepth(() => {
      expect('(');
      const left = sum();
      if (binaryFunctions.has(lower)) {
        expect(',');
        const right = sum();
        expect(')');
        return x => fn(left(x), right(x));
      }
      expect(')');
      return x => fn(left(x));
    });
  }
  function unary() {
    if (peek() === '+' || peek() === '-') {
      const sign = tokens[index++] === '-' ? -1 : 1;
      return withDepth(() => {
        const operand = unary();
        return x => sign * operand(x);
      });
    }
    const base = atom();
    if (peek() !== '^') return base;
    index++;
    return withDepth(() => {
      const exponent = unary();
      return x => Math.pow(base(x), exponent(x));
    });
  }
  function product() {
    let value = unary();
    while (peek() === '*' || peek() === '/' || /^(?:\(|[a-z])/i.test(peek() ?? '')) {
      const operation = peek() === '*' || peek() === '/' ? tokens[index++] : '*';
      const left = value;
      const right = unary();
      value = x => arithmetic.get(operation)(left(x), right(x));
    }
    return value;
  }
  function sum() {
    let value = product();
    while (peek() === '+' || peek() === '-') {
      const operation = arithmetic.get(tokens[index++]);
      const left = value;
      const right = product();
      value = x => operation(left(x), right(x));
    }
    return value;
  }
  const calculate = sum();
  if (index < tokens.length) throw new Error('Unexpected “' + peek() + '” in the objective.');
  return { evaluate(x) {
    const value = calculate(x);
    if (!Number.isFinite(value)) throw new Error('f(' + format(x, 8) + ') is outside the finite real domain. Check the objective and bounds.');
    return value;
  } };
}
