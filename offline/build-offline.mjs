import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const src = '../src/';
const transpile = path => stripTypeScriptTypes(read(src + path))
  .replace(/^import [^\n]*\r?\n/gm, '')
  .replace(/^export\s+/gm, '');

function compactCssChunk(chunk) {
  return chunk
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};,>~])\s*/g, '$1')
    .replace(/:\s+/g, ':')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/;}/g, '}');
}

function compactCss(css) {
  let out = '';
  let plain = '';
  let i = 0;
  const flush = () => {
    if (!plain) return;
    out += compactCssChunk(plain);
    plain = '';
  };
  while (i < css.length) {
    const ch = css[i];
    if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      plain += ' ';
      i = end === -1 ? css.length : end + 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      flush();
      const quote = ch;
      let j = i + 1;
      while (j < css.length) {
        if (css[j] === '\\') { j += 2; continue; }
        if (css[j] === quote) { j++; break; }
        j++;
      }
      out += css.slice(i, j);
      i = j;
      continue;
    }
    const prev = i > 0 ? css[i - 1] : '';
    if ((ch === 'u' || ch === 'U') && !/[a-z0-9_-]/i.test(prev) && /^url\(/i.test(css.slice(i, i + 4))) {
      let k = i + 4;
      while (k < css.length && /\s/.test(css[k])) k++;
      if (css[k] !== '"' && css[k] !== "'") {
        flush();
        let j = k;
        while (j < css.length && css[j] !== ')') {
          if (css[j] === '\\') { j += 2; continue; }
          j++;
        }
        if (j < css.length && css[j] === ')') j++;
        out += 'url(' + css.slice(k, j).trim();
        i = j;
        continue;
      }
    }
    plain += ch;
    i++;
  }
  flush();
  return out.trim();
}

const REGEX_PREV_KEYWORDS = new Set([
  'return', 'case', 'throw', 'typeof', 'void', 'delete', 'in', 'instanceof', 'new', 'of', 'else', 'do', 'yield', 'await',
]);

function compactJs(js) {
  const lines = js.split(/\r?\n/);
  const out = [];
  let mode = 'normal';
  const templateBraceDepth = [];

  for (const line of lines) {
    const startMode = mode;
    let i = 0;
    let allowRegex = true;
    while (i < line.length) {
      const ch = line[i];
      if (mode === 'blockComment') {
        const end = line.indexOf('*/', i);
        if (end === -1) { i = line.length; break; }
        mode = 'normal';
        i = end + 2;
        continue;
      }
      if (mode === 'single' || mode === 'double') {
        const quote = mode === 'single' ? "'" : '"';
        if (ch === '\\') { i += 2; continue; }
        if (ch === quote) { mode = 'normal'; allowRegex = false; }
        i++;
        continue;
      }
      if (mode === 'template') {
        if (ch === '\\') { i += 2; continue; }
        if (ch === '$' && line[i + 1] === '{') {
          templateBraceDepth.push(0);
          mode = 'normal';
          allowRegex = true;
          i += 2;
          continue;
        }
        if (ch === '`') {
          mode = 'normal';
          allowRegex = false;
        }
        i++;
        continue;
      }
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '/' && line[i + 1] === '/') { i = line.length; break; }
      if (ch === '/' && line[i + 1] === '*') { mode = 'blockComment'; i += 2; continue; }
      if (ch === "'") { mode = 'single'; i++; continue; }
      if (ch === '"') { mode = 'double'; i++; continue; }
      if (ch === '`') { mode = 'template'; i++; continue; }
      if (ch === '/' && allowRegex) {
        i++;
        let inClass = false;
        while (i < line.length) {
          const rc = line[i];
          if (rc === '\\') { i += 2; continue; }
          if (rc === '[') inClass = true;
          else if (rc === ']') inClass = false;
          else if (rc === '/' && !inClass) { i++; break; }
          i++;
        }
        while (i < line.length && /[a-z]/i.test(line[i])) i++;
        allowRegex = false;
        continue;
      }
      if (ch === '{') {
        if (templateBraceDepth.length) templateBraceDepth[templateBraceDepth.length - 1]++;
        allowRegex = true;
        i++;
        continue;
      }
      if (ch === '}') {
        if (templateBraceDepth.length) {
          if (templateBraceDepth[templateBraceDepth.length - 1] === 0) {
            templateBraceDepth.pop();
            mode = 'template';
          } else {
            templateBraceDepth[templateBraceDepth.length - 1]--;
            allowRegex = true;
          }
        } else {
          allowRegex = true;
        }
        i++;
        continue;
      }
      if (/[a-zA-Z_$]/.test(ch)) {
        let j = i + 1;
        while (j < line.length && /[a-zA-Z0-9_$]/.test(line[j])) j++;
        allowRegex = REGEX_PREV_KEYWORDS.has(line.slice(i, j));
        i = j;
        continue;
      }
      if (/[0-9]/.test(ch)) {
        let j = i + 1;
        while (j < line.length && /[0-9a-fA-FxXoObBn._eE+-]/.test(line[j])) {
          if ((line[j] === '+' || line[j] === '-') && line[j - 1] !== 'e' && line[j - 1] !== 'E') break;
          j++;
        }
        allowRegex = false;
        i = j;
        continue;
      }
      allowRegex = ch !== ')' && ch !== ']';
      i++;
    }
    if ((mode === 'single' || mode === 'double') && !line.endsWith('\\')) {
      mode = 'normal';
    }
    if (startMode === 'normal') {
      if (/^\s*$/.test(line) || /^\s*\/\//.test(line)) continue;
      out.push(mode === 'normal' ? line.replace(/[ \t]+$/, '') : line);
    } else {
      out.push(line);
    }
  }
  return out.join('\n');
}

const baseStyles = `
*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }
button, input, select { font: inherit; }
button { border: 0; background: transparent; color: inherit; }
`;

const offlineStyles = [
  read('./styles/base-plot.css'),
  read('./styles/inspector-history.css'),
  read('./styles/learn.css'),
  read('./styles/gss-theme.css'),
  read('./styles/game.css'),
  read('./styles/ultimate-ux.css'),
].join('\n');

const stylesheet = compactCss(baseStyles + read(src + 'styles.css').replace(/^@import[^\n]*\n/, '') + offlineStyles);

const isPwa = process.argv.includes('--pwa');
const pwaBootstrap = isPwa
  ? `\nif ('serviceWorker' in navigator && location.protocol !== 'file:') { window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); }); }`
  : '';

const script = compactJs([
  transpile('math/fibonacci.ts'),
  transpile('math/gss.ts'),
  transpile('math/format.ts'),
  transpile('math/presets.ts'),
  read('./offline-expression.js'),
  transpile('math/run.ts'),
  transpile('plot-motion.ts'),
  transpile('animation-timeline.ts'),
  transpile('excel-template.ts'),
  transpile('xlsx-archive.ts'),
  transpile('excel-export.ts'),
  transpile('gss-excel-export.ts'),
  read('./calc/state.js'),
  read('./calc/chart-plot.js'),
  read('./calc/inspector.js'),
  read('./calc/history-export.js'),
  read('./calc/controls.js'),
  read('./learn/learn-shared.js'),
  read('./learn/fib-learn.js'),
  read('./learn/gss-learn.js'),
  read('./learn/learn-router.js'),
  read('./game/game-audio.js'),
  read('./game/game-characters.js'),
  read('./game/game-engine.js'),
  read('./race/race-engine.js'),
  read('./calc/ux-enhancements.js'),
  pwaBootstrap,
].join('\n'));

const scriptHash = createHash('sha256').update(script, 'utf8').digest('base64');
const cspDirectives = isPwa
  ? `default-src 'self'; script-src 'sha256-${scriptHash}' 'self'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self' data:; manifest-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none';`
  : `default-src 'none'; script-src 'sha256-${scriptHash}'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; font-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none';`;
const cspMeta = `<meta http-equiv="Content-Security-Policy" content="${cspDirectives}">`;
const pwaHead = isPwa
  ? `<link rel="manifest" href="./manifest.json">\n  <meta name="theme-color" content="#145bc5">`
  : '';

const page = read('./offline.html')
  .replace('<!-- APP_CSP -->', () => cspMeta)
  .replace('<!-- APP_PWA_HEAD -->', () => pwaHead)
  .replace('/* APP_STYLES */', () => stylesheet)
  .replace('/* APP_SCRIPT */', () => script);

if (!process.argv[2]) throw new Error('Provide the destination HTML filename.');
writeFileSync(process.argv[2], page, 'utf8');
