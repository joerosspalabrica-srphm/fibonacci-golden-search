import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import { excelPackage, excelSheet, excelStyles } from '../src/excel-template.ts';
import { buildGssExcelExport } from '../src/gss-excel-export.ts';
import { fibonacciSearch } from '../src/math/fibonacci.ts';
import { interval } from '../src/math/format.ts';
import { goldenSectionSearch } from '../src/math/gss.ts';
import { createXlsxArchive } from '../src/xlsx-archive.ts';

// Load src/excel-export.ts the same way offline/build-offline.mjs does (it uses extensionless TS imports).
const fibExportSrc = stripTypeScriptTypes(
  readFileSync(new URL('../src/excel-export.ts', import.meta.url), 'utf8'),
)
  .replace(/^import [^\n]*\r?\n/gm, '')
  .replace(/^export\s+/gm, '');
const fibExportCtx = vm.createContext({
  interval,
  excelPackage,
  excelSheet,
  excelStyles,
  createXlsxArchive,
  Math,
  String,
  URL,
  setTimeout,
});
vm.runInContext(fibExportSrc, fibExportCtx, { filename: 'excel-export.ts' });
const { buildExcelExport } = fibExportCtx;

const quartic = x => x ** 4 - 14 * x ** 3 + 60 * x ** 2 - 70 * x;
const example9 = x => 3 * x * x - 6 * x + 5;

async function unzipStored(blob) {
  const buf = Buffer.from(await blob.arrayBuffer());
  assert.ok(buf.length >= 22, 'ZIP archive must be at least 22 bytes');
  // Local file header signature: PK\x03\x04
  assert.equal(buf[0], 0x50);
  assert.equal(buf[1], 0x4b);
  assert.equal(buf[2], 0x03);
  assert.equal(buf[3], 0x04);
  // End of Central Directory signature: PK\x05\x06
  const eocdOffset = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  assert.ok(eocdOffset >= 0, 'ZIP must contain EOCD signature');

  const entries = new Map();
  let pos = 0;
  while (pos + 30 <= buf.length && buf.readUInt32LE(pos) === 0x04034b50) {
    const method = buf.readUInt16LE(pos + 8);
    assert.equal(method, 0, 'XLSX archive uses stored ZIP entries');
    const compSize = buf.readUInt32LE(pos + 18);
    const uncompSize = buf.readUInt32LE(pos + 22);
    assert.equal(compSize, uncompSize);
    const nameLen = buf.readUInt16LE(pos + 26);
    const extraLen = buf.readUInt16LE(pos + 28);
    const name = buf.subarray(pos + 30, pos + 30 + nameLen).toString('utf8');
    const dataStart = pos + 30 + nameLen + extraLen;
    const data = buf.subarray(dataStart, dataStart + compSize).toString('utf8');
    entries.set(name, data);
    pos = dataStart + compSize;
  }
  return entries;
}

test('Fibonacci Excel export builds valid XLSX archive matching lecture preset', async () => {
  const result = fibonacciSearch({ a: 0, b: 2, tolerance: 0.3, perturbation: 0.1 }, quartic);
  const blob = buildExcelExport(result, 'x^4 - 14x^3 + 60x^2 - 70x');
  assert.equal(blob.type, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

  const files = await unzipStored(blob);
  for (const required of ['[Content_Types].xml', '_rels/.rels', 'xl/workbook.xml', 'xl/styles.xml', 'xl/worksheets/sheet1.xml']) {
    assert.ok(files.has(required), `missing OPC part ${required}`);
  }
  assert.match(files.get('xl/workbook.xml'), /name="Fibonacci Search"/);

  const sheet = files.get('xl/worksheets/sheet1.xml');
  assert.match(sheet, /f\(x\) = x\^4 - 14x\^3 \+ 60x\^2 - 70x/);
  assert.match(sheet, /\[0, 2\]/);
  assert.match(sheet, /\[0\.7, 1\]/);
  assert.match(sheet, /<v>-24\.33984375<\/v>/);
  assert.match(sheet, /Keep left/);
  assert.match(sheet, /Keep right/);
  assert.match(sheet, /<row r="18"/);
  assert.doesNotMatch(sheet, /<f[\s>]/);
});

test('Fibonacci Excel export handles zero-iteration converged interval', async () => {
  const result = fibonacciSearch({ a: 0, b: 2, tolerance: 2, perturbation: 0.1 }, quartic);
  const files = await unzipStored(buildExcelExport(result, 'x^2'));
  const sheet = files.get('xl/worksheets/sheet1.xml');
  assert.match(sheet, /The initial interval already meets the tolerance\./);
});

test('Golden Section Excel export builds valid XLSX for Example 9 Minimization & Maximization', async () => {
  const minRes = goldenSectionSearch({ a: 0.5, b: 2, tolerance: 0.1, goal: 'min' }, example9);
  const minBlob = buildGssExcelExport(minRes, '3*x^2 - 6*x + 5');
  assert.equal(minBlob.type, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

  const minFiles = await unzipStored(minBlob);
  assert.match(minFiles.get('xl/workbook.xml'), /name="Golden Section Search"/);
  const minSheet = minFiles.get('xl/worksheets/sheet1.xml');
  assert.match(minSheet, /GOLDEN SECTION SEARCH — MINIMIZATION/);
  assert.match(minSheet, /Find the minimizer of f\(x\) = 3\*x\^2 - 6\*x \+ 5/);
  assert.match(minSheet, /Approx\. minimizer/);
  assert.match(minSheet, /CONTINUE/);
  assert.match(minSheet, /STOP/);
  assert.match(minSheet, /\[0\.937694, 1\.021286\]/);
  assert.match(minSheet, /Iteration 6/);
  assert.doesNotMatch(minSheet, /<f[\s>]/);

  const maxRes = goldenSectionSearch({ a: 0.5, b: 2, tolerance: 0.1, goal: 'max' }, x => -example9(x));
  const maxFiles = await unzipStored(buildGssExcelExport(maxRes, '-(3*x^2 - 6*x + 5)'));
  const maxSheet = maxFiles.get('xl/worksheets/sheet1.xml');
  assert.match(maxSheet, /GOLDEN SECTION SEARCH — MAXIMIZATION/);
  assert.match(maxSheet, /Find the maximizer of/);
  assert.match(maxSheet, /Approx\. maximizer/);
  assert.match(maxSheet, /STOP/);
  assert.doesNotMatch(maxSheet, /<f[\s>]/);
});

test('Both Excel exporters XML-escape <, >, & and prevent formula injection on objective cells', async () => {
  const malicious = '=SUM(A1:A5) & <script>alert(1)</script> > 0';

  const fibRes = fibonacciSearch({ a: 0, b: 2, tolerance: 0.3, perturbation: 0.1 }, quartic);
  const fibSheet = (await unzipStored(buildExcelExport(fibRes, malicious))).get('xl/worksheets/sheet1.xml');
  assert.doesNotMatch(fibSheet, /<script>/);
  assert.doesNotMatch(fibSheet, /<f[\s>]/);
  assert.match(fibSheet, /<c r="D4" s="8" t="str"><v>f\(x\) = =SUM\(A1:A5\) &amp; &lt;script&gt;alert\(1\)&lt;\/script&gt; &gt; 0<\/v><\/c>/);

  const gssRes = goldenSectionSearch({ a: 0.5, b: 2, tolerance: 0.1, goal: 'min' }, example9);
  const gssSheet = (await unzipStored(buildGssExcelExport(gssRes, malicious))).get('xl/worksheets/sheet1.xml');
  assert.doesNotMatch(gssSheet, /<script>/);
  assert.doesNotMatch(gssSheet, /<f[\s>]/);
  assert.match(gssSheet, /<c r="B5" s="6" t="inlineStr"><is><t xml:space="preserve">f\(x\) = =SUM\(A1:A5\) &amp; &lt;script&gt;alert\(1\)&lt;\/script&gt; &gt; 0<\/t><\/is><\/c>/);
});
