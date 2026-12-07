import type { SearchResult } from './math/fibonacci';
import { interval } from './math/format';
import { excelPackage, excelSheet, excelStyles } from './excel-template';
import { createXlsxArchive } from './xlsx-archive';

type CellValue = string | number;

function excelText(value: string) {
  const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replace(/[&<>]/g, char => entities[char]);
}

function workbookCell(address: string, value: CellValue, style: number) {
  const cell = `<c r="${address}" s="${style}"`;
  return typeof value === 'number'
    ? `${cell}><v>${value}</v></c>`
    : `${cell} t="inlineStr"><is><t xml:space="preserve">${excelText(value)}</t></is></c>`;
}

function rowXml(row: number, height: number, contents: string) {
  return `<row r="${row}" ht="${height}" customHeight="1">${contents}</row>`;
}

function scientific(value: number) {
  const magnitude = Math.abs(value);
  return magnitude >= 1e9 || (magnitude > 0 && magnitude < 1e-6);
}

export function buildExcelExport(result: SearchResult, expression: string) {
  const { input, plan, steps, finalInterval, finalWidth } = result;
  const style = excelStyles;
  const cell = workbookCell;
  const rows: string[] = [];

  plan.fib.forEach((value, index) => {
    const row = 13 + index;
    const step = steps[index];
    const band = style.bands[index % 2];
    const iterationBand = step?.final ? style.bands[2] : band;
    const integerStyle = (number: number) => scientific(number) ? band.scientific : band.integer;
    const decimalStyle = (number: number) => scientific(number) ? iterationBand.scientific : iterationBand.decimal;
    let body = cell('B' + row, index, band.integer) + cell('C' + row, value, integerStyle(value));

    if (step) {
      const denominator = plan.fib[plan.count - step.k + 2];
      body += cell('D' + row, denominator, integerStyle(denominator)) + cell('E' + row, step.ratio, decimalStyle(step.ratio));
      body += cell('G' + row, step.k, iterationBand.integer);
      const values = [step.before.a, step.before.b, step.ratio, step.alpha, step.beta, step.fAlpha,
        step.fBeta, step.after.a, step.after.b, step.width];
      body += values.map((number, i) => cell('HIJKLMNOPQ'[i] + row, number, decimalStyle(number))).join('');
      const decision = { left: 'Keep left', right: 'Keep right', tie: 'Tie · keep left' }[step.decision];
      body += cell('R' + row, decision, iterationBand.text);
    } else if (!steps.length && index === 0) {
      body += cell('G' + row, 'The initial interval already meets the tolerance.', style.label);
    }
    rows.push(rowXml(row, 19, body));
  });

  const parts: Record<string, CellValue> = {
    RANGE: 'A1:R' + (12 + plan.fib.length),
    EXPRESSION: excelText('f(x) = ' + expression),
    OBJECTIVE_HEIGHT: expression.length > 145 ? 33 : 23,
    INITIAL: interval(input),
    TOLERANCE: input.tolerance,
    OFFSET: input.perturbation,
    FINAL: interval(finalInterval),
    WIDTH: finalWidth,
    COUNT: plan.count,
    ROWS: rows.join(''),
  };
  const worksheet = excelSheet.replace(/__FIB_([A-Z_]+)__/g, (_, key) => String(parts[key]));
  return createXlsxArchive({ ...excelPackage, 'xl/worksheets/sheet1.xml': worksheet });
}

export function downloadExcel(result: SearchResult, expression: string) {
  const url = URL.createObjectURL(buildExcelExport(result, expression));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Fibonacci-Search-Iterations.xlsx';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
