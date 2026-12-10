import type { SearchResult } from './math/fibonacci';
import { format, interval } from './math/format';
import { createXlsxArchive } from './xlsx-archive';

function fibXmlEscape(value: string) {
  const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replace(/[&<>]/g, char => entities[char]);
}

function fibStrCell(address: string, value: string, style: number) {
  return `<c r="${address}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${fibXmlEscape(value)}</t></is></c>`;
}

function fibEmptyCell(address: string, style: number) {
  return `<c r="${address}" s="${style}"/>`;
}

function fibNumCell(address: string, value: number, style: number) {
  return `<c r="${address}" s="${style}"><v>${value}</v></c>`;
}

function fibFormulaCell(address: string, formula: string, cached: number, style: number) {
  return `<c r="${address}" s="${style}"><f>${fibXmlEscape(formula)}</f><v>${cached}</v></c>`;
}

function fibStrFormulaCell(address: string, formula: string, cached: string, style: number) {
  return `<c r="${address}" s="${style}" t="str"><f>${fibXmlEscape(formula)}</f><v>${fibXmlEscape(cached)}</v></c>`;
}

function fibRowXml(row: number, height: number, contents: string) {
  return `<row r="${row}" ht="${height}" customHeight="1">${contents}</row>`;
}

function fibBlankSpan(cols: string[], row: number, style: number) {
  return cols.map(c => fibEmptyCell(c + row, style)).join('');
}

const FIB_EXCEL_FUNCS: Record<string, string> = {
  sin: 'SIN', cos: 'COS', tan: 'TAN', asin: 'ASIN', acos: 'ACOS', atan: 'ATAN',
  sinh: 'SINH', cosh: 'COSH', tanh: 'TANH', exp: 'EXP', ln: 'LN', log: 'LN',
  log10: 'LOG10', sqrt: 'SQRT', abs: 'ABS',
};

function fibExprToExcel(rawExpr: string, cellRef: string): string | null {
  let s = rawExpr.trim();
  if (!s) return null;
  if (s.startsWith('=')) {
    s = s.slice(1).trim();
    const refs = new Set<string>();
    s = s.replace(/\$?[A-Za-z]{1,3}\$?[0-9]+/g, m => {
      refs.add(m.replace(/\$/g, '').toUpperCase());
      return 'x';
    });
    if (refs.size > 1) return null;
  }
  s = s
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/gi, 'pi')
    .replace(/\*\*/g, '^');

  if (!/^[0-9A-Za-z_+\-*/^().,\s]+$/.test(s)) return null;

  const tokens: Array<{ type: 'num' | 'id' | 'op' | 'lp' | 'rp' | 'comma'; val: string }> = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (/[0-9.]/.test(ch)) {
      let j = i + 1;
      while (j < s.length && /[0-9.]/.test(s[j])) j++;
      if (j < s.length && (s[j] === 'e' || s[j] === 'E')) {
        let k = j + 1;
        if (s[k] === '+' || s[k] === '-') k++;
        if (k < s.length && /[0-9]/.test(s[k])) {
          while (k < s.length && /[0-9]/.test(s[k])) k++;
          j = k;
        }
      }
      tokens.push({ type: 'num', val: s.slice(i, j) });
      i = j;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let j = i + 1;
      while (j < s.length && /[A-Za-z0-9_]/.test(s[j])) j++;
      const low = s.slice(i, j).toLowerCase();
      if (low === 'x' || low === 'pi' || low === 'e' || Object.hasOwn(FIB_EXCEL_FUNCS, low)) {
        tokens.push({ type: 'id', val: low });
      } else {
        return null;
      }
      i = j;
      continue;
    }
    if (ch === '(') { tokens.push({ type: 'lp', val: '(' }); i++; continue; }
    if (ch === ')') { tokens.push({ type: 'rp', val: ')' }); i++; continue; }
    if (ch === ',') { tokens.push({ type: 'comma', val: ',' }); i++; continue; }
    if ('+-*/^'.includes(ch)) { tokens.push({ type: 'op', val: ch }); i++; continue; }
    return null;
  }
  if (!tokens.length) return null;

  const out: string[] = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const cur = tokens[idx];
    const prev = idx > 0 ? tokens[idx - 1] : null;
    const prevIsVal = prev && (prev.type === 'num' || prev.type === 'rp' || (prev.type === 'id' && !Object.hasOwn(FIB_EXCEL_FUNCS, prev.val)));
    const curStartsVal = cur.type === 'id' || cur.type === 'lp' || cur.type === 'num';
    if (prevIsVal && curStartsVal && !(prev.type === 'num' && cur.type === 'num')) {
      out.push('*');
    }
    if (cur.type === 'id') {
      if (cur.val === 'x') out.push(cellRef);
      else if (cur.val === 'pi') out.push('PI()');
      else if (cur.val === 'e') out.push('EXP(1)');
      else if (Object.hasOwn(FIB_EXCEL_FUNCS, cur.val)) out.push(FIB_EXCEL_FUNCS[cur.val]);
      else return null;
    } else {
      out.push(cur.val);
    }
  }
  return out.join('');
}

// Blueprint Blue Design System (#145BC5 primary, #E8F0FE soft ice, #F7FAFF zebra, #E0F2E7 emerald STOP)
const fibWorkbookStyles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="2">
    <numFmt numFmtId="200" formatCode="0.000000"/>
    <numFmt numFmtId="201" formatCode="0"/>
  </numFmts>
  <fonts count="6">
    <font><sz val="11"/><color rgb="FF18284D"/><name val="Calibri"/></font>
    <font><b/><sz val="17"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF18284D"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF145333"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF145BC5"/><name val="Calibri"/></font>
  </fonts>
  <fills count="7">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF145BC5"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE8F0FE"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF7FAFF"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE0F2E7"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFFFFF"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFBFD4F2"/></left>
      <right style="thin"><color rgb="FFBFD4F2"/></right>
      <top style="thin"><color rgb="FFBFD4F2"/></top>
      <bottom style="thin"><color rgb="FFBFD4F2"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="17">
    <!-- 0: Default -->
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <!-- 1: Blueprint Blue Title Banner (#145BC5) -->
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 2: Blueprint Blue Section Header (#145BC5) -->
    <xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 3: Soft Ice-Blue Column Header (#E8F0FE) -->
    <xf numFmtId="0" fontId="3" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 4: Soft Ice-Blue Card Label (left) -->
    <xf numFmtId="0" fontId="3" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <!-- 5: White Card Value (left) -->
    <xf numFmtId="0" fontId="0" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <!-- 6: White Card Number (right, 6dp) -->
    <xf numFmtId="200" fontId="0" fillId="6" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <!-- 7: White Table Integer (center) -->
    <xf numFmtId="201" fontId="0" fillId="6" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 8: White Table Decimal (right, 6dp) -->
    <xf numFmtId="200" fontId="0" fillId="6" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <!-- 9: White Table Center (CONTINUE) -->
    <xf numFmtId="0" fontId="5" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 10: Zebra Table Integer (center, #F7FAFF) -->
    <xf numFmtId="201" fontId="0" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 11: Zebra Table Decimal (right, 6dp, #F7FAFF) -->
    <xf numFmtId="200" fontId="0" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <!-- 12: Zebra Table Center (CONTINUE, #F7FAFF) -->
    <xf numFmtId="0" fontId="5" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 13: Highlight Ice-Blue Integer (F_{N+1}) -->
    <xf numFmtId="201" fontId="3" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 14: Emerald Converged Integer (#E0F2E7) -->
    <xf numFmtId="201" fontId="4" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 15: Emerald Converged Decimal (6dp, #E0F2E7) -->
    <xf numFmtId="200" fontId="4" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <!-- 16: Emerald Converged Center (STOP / Result, #E0F2E7) -->
    <xf numFmtId="0" fontId="4" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
  </cellXfs>
</styleSheet>`;

const fibStaticPackage: Record<string, string> = {
  '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`,
  '_rels/.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`,
  'xl/workbook.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets><sheet name="Fibonacci Search" sheetId="1" r:id="rId1"/></sheets>
  <calcPr fullCalcOnLoad="1"/>
</workbook>`,
  'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`,
  'xl/styles.xml': fibWorkbookStyles,
};

export function buildExcelExport(result: SearchResult, expression: string, evaluate?: (x: number) => number) {
  const { input, plan, steps, finalInterval, finalWidth } = result;
  const N = plan.count;
  const finalRow = 14 + N;
  const approxX = (finalInterval.a + finalInterval.b) / 2;
  let exactF: number | null = null;
  if (typeof evaluate === 'function') {
    const val = evaluate(approxX);
    if (Number.isFinite(val)) exactF = val;
  }
  const fallbackF = steps.length > 0 ? Math.min(steps[steps.length - 1].fAlpha, steps[steps.length - 1].fBeta) : 0;
  const rows: string[] = [];

  // Row 2: Merged Blueprint Blue Title Banner (B2:O2)
  rows.push(
    fibRowXml(
      2,
      30,
      fibStrCell('B2', 'Fibonacci Search Method', 1) +
        fibBlankSpan(['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O'], 2, 1),
    ),
  );

  // Row 4: Objective Function Banner (B4:C4 label, D4:O4 equation)
  rows.push(
    fibRowXml(
      4,
      23,
      fibStrCell('B4', 'Objective function', 4) +
        fibEmptyCell('C4', 4) +
        fibStrCell('D4', `f(x) = ${expression}`, 5) +
        fibBlankSpan(['E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O'], 4, 5),
    ),
  );

  // Row 6: Side-by-side Section Headers ("Search inputs" B6:D6, "Result" F6:I6)
  rows.push(
    fibRowXml(
      6,
      22,
      fibStrCell('B6', 'Search inputs', 2) +
        fibBlankSpan(['C', 'D'], 6, 2) +
        fibStrCell('F6', 'Result', 2) +
        fibBlankSpan(['G', 'H', 'I'], 6, 2),
    ),
  );

  // Rows 7-10: Inputs (B7:D10) & Live Result Summary (F7:I10)
  rows.push(
    fibRowXml(
      7,
      20,
      fibStrCell('B7', 'Initial a₀', 4) +
        fibNumCell('C7', input.a, 6) +
        fibEmptyCell('D7', 6) +
        fibStrCell('F7', 'Final bracket', 4) +
        fibEmptyCell('G7', 4) +
        fibStrCell('H7', interval(finalInterval), 16) +
        fibEmptyCell('I7', 16),
    ),
  );
  rows.push(
    fibRowXml(
      8,
      20,
      fibStrCell('B8', 'Initial b₀', 4) +
        fibNumCell('C8', input.b, 6) +
        fibEmptyCell('D8', 6) +
        fibStrCell('F8', 'Final width', 4) +
        fibEmptyCell('G8', 4) +
        fibFormulaCell('H8', `N${finalRow}`, finalWidth, 15) +
        fibEmptyCell('I8', 15),
    ),
  );
  rows.push(
    fibRowXml(
      9,
      20,
      fibStrCell('B9', 'Tolerance ε', 4) +
        fibNumCell('C9', input.tolerance, 6) +
        fibEmptyCell('D9', 6) +
        fibStrCell('F9', 'Approx. minimizer x*', 4) +
        fibEmptyCell('G9', 4) +
        fibFormulaCell('H9', `(G${finalRow}+H${finalRow})/2`, approxX, 15) +
        fibEmptyCell('I9', 15),
    ),
  );
  const fOptFormula = fibExprToExcel(expression, 'H9');
  rows.push(
    fibRowXml(
      10,
      20,
      fibStrCell('B10', 'Offset ε₁', 4) +
        fibNumCell('C10', input.perturbation, 6) +
        fibEmptyCell('D10', 6) +
        fibStrCell('F10', 'Objective f(x*)', 4) +
        fibEmptyCell('G10', 4) +
        (fOptFormula
          ? (exactF !== null
            ? fibFormulaCell('H10', fOptFormula, exactF, 15)
            : `<c r="H10" s="15"><f>${fibXmlEscape(fOptFormula)}</f></c>`)
          : fibNumCell('H10', exactF ?? fallbackF, 15)) +
        fibEmptyCell('I10', 15),
    ),
  );

  // Row 12: Section Headers ("Fibonacci sequence" B12:D12, "Iteration table" F12:O12)
  rows.push(
    fibRowXml(
      12,
      22,
      fibStrCell('B12', 'Fibonacci sequence', 2) +
        fibBlankSpan(['C', 'D'], 12, 2) +
        fibStrCell('F12', 'Iteration table', 2) +
        fibBlankSpan(['G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O'], 12, 2),
    ),
  );

  // Row 13: Soft Ice-Blue Column Headers (#E8F0FE)
  rows.push(
    fibRowXml(
      13,
      21,
      fibStrCell('B13', 'k', 3) +
        fibStrCell('C13', 'F_k', 3) +
        fibStrCell('D13', 'F_inv', 3) +
        fibStrCell('F13', 'Iter', 3) +
        fibStrCell('G13', 'a', 3) +
        fibStrCell('H13', 'b', 3) +
        fibStrCell('I13', 'p_k', 3) +
        fibStrCell('J13', 'α', 3) +
        fibStrCell('K13', 'β', 3) +
        fibStrCell('L13', 'f(α)', 3) +
        fibStrCell('M13', 'f(β)', 3) +
        fibStrCell('N13', 'b − a', 3) +
        fibStrCell('O13', 'Status', 3),
    ),
  );

  // Rows 14 .. 14 + N: Side-by-side Fibonacci Sequence + Live Formula Iteration Table
  const totalRows = N + 1;
  for (let idx = 0; idx < totalRows; idx++) {
    const r = 14 + idx;
    const isZebra = idx % 2 === 1;
    const isFinal = idx === N;
    const intStyle = isFinal ? 14 : (isZebra ? 10 : 7);
    const decStyle = isFinal ? 15 : (isZebra ? 11 : 8);
    const statStyle = isFinal ? 16 : (isZebra ? 12 : 9);
    const fibIntStyle = isFinal ? 13 : (isZebra ? 10 : 7);

    let body = '';
    // Left table: k (1..N+1), F_k (live =C{r-2}+C{r-1}), F_inv (descending)
    body += idx === 0
      ? fibNumCell('B' + r, 1, fibIntStyle)
      : fibFormulaCell('B' + r, `B${r - 1}+1`, idx + 1, fibIntStyle);

    const fVal = plan.fib[idx + 1] ?? 1;
    if (idx === 0) body += fibNumCell('C' + r, 1, fibIntStyle);
    else if (idx === 1) body += fibNumCell('C' + r, 2, fibIntStyle);
    else body += fibFormulaCell('C' + r, `C${r - 2}+C${r - 1}`, fVal, fibIntStyle);

    body += fibNumCell('D' + r, plan.fib[N + 1 - idx], fibIntStyle);

    // Right table: Iter (0..N), a, b, p_k, α, β, f(α), f(β), b − a, Status (<=)
    body += idx === 0
      ? fibNumCell('F' + r, 0, intStyle)
      : fibFormulaCell('F' + r, `F${r - 1}+1`, idx, intStyle);

    const curA = isFinal ? finalInterval.a : steps[idx].before.a;
    const curB = isFinal ? finalInterval.b : steps[idx].before.b;
    const curW = curB - curA;

    if (idx === 0) {
      body += fibFormulaCell('G' + r, '$C$7', curA, decStyle);
      body += fibFormulaCell('H' + r, '$C$8', curB, decStyle);
    } else {
      body += fibFormulaCell('G' + r, `IF(L${r - 1}<M${r - 1},G${r - 1},J${r - 1})`, curA, decStyle);
      body += fibFormulaCell('H' + r, `IF(L${r - 1}>=M${r - 1},H${r - 1},K${r - 1})`, curB, decStyle);
    }

    if (!isFinal) {
      const step = steps[idx];
      const pFormula = idx === N - 1
        ? `(1-D${r + 1}/D${r})-$C$10`
        : `1-D${r + 1}/D${r}`;
      body += fibFormulaCell('I' + r, pFormula, step.ratio, decStyle);
      body += fibFormulaCell('J' + r, `G${r}+I${r}*(H${r}-G${r})`, step.alpha, decStyle);
      body += fibFormulaCell('K' + r, `G${r}+(1-I${r})*(H${r}-G${r})`, step.beta, decStyle);

      const fAForm = fibExprToExcel(expression, `J${r}`);
      const fBForm = fibExprToExcel(expression, `K${r}`);
      body += fAForm
        ? fibFormulaCell('L' + r, fAForm, step.fAlpha, decStyle)
        : fibNumCell('L' + r, step.fAlpha, decStyle);
      body += fBForm
        ? fibFormulaCell('M' + r, fBForm, step.fBeta, decStyle)
        : fibNumCell('M' + r, step.fBeta, decStyle);
    } else {
      // Exact dragged formulas on the converged STOP row (blank p_k -> α = a, β = b, live f(α) & f(β))
      body += fibEmptyCell('I' + r, decStyle);
      body += fibFormulaCell('J' + r, `G${r}+I${r}*(H${r}-G${r})`, curA, decStyle);
      body += fibFormulaCell('K' + r, `G${r}+(1-I${r})*(H${r}-G${r})`, curB, decStyle);

      const fAForm = fibExprToExcel(expression, `J${r}`);
      const fBForm = fibExprToExcel(expression, `K${r}`);
      body += fAForm
        ? `<c r="L${r}" s="${decStyle}"><f>${fibXmlEscape(fAForm)}</f></c>`
        : fibEmptyCell('L' + r, decStyle);
      body += fBForm
        ? `<c r="M${r}" s="${decStyle}"><f>${fibXmlEscape(fBForm)}</f></c>`
        : fibEmptyCell('M' + r, decStyle);
    }

    const isStop = curW <= input.tolerance + 4 * Number.EPSILON * Math.max(1, input.tolerance);
    body += fibFormulaCell('N' + r, `ABS(H${r}-G${r})`, curW, decStyle);
    body += fibStrFormulaCell('O' + r, `IF(N${r}<=$C$9,"STOP","CONTINUE")`, isStop ? 'STOP' : 'CONTINUE', statStyle);

    rows.push(fibRowXml(r, 20, body));
  }

  // Zero-iteration note if already converged at start
  const noteRow = finalRow + 2;
  const conclusionText = N === 0
    ? 'The initial interval already meets the tolerance.'
    : `Minimizer bracket ${interval(finalInterval)} reached after ${N} iterations (b − a <= ${format(input.tolerance)}).`;
  rows.push(
    fibRowXml(
      noteRow,
      20,
      fibStrCell('B' + noteRow, 'Conclusion:', 4) +
        fibEmptyCell('C' + noteRow, 4) +
        fibStrCell('D' + noteRow, conclusionText, 5) +
        fibBlankSpan(['E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O'], noteRow, 5),
    ),
  );

  // NOTE: No <pane state="frozen"/> so the entire sheet scrolls smoothly without freeze-pane effect!
  const worksheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <dimension ref="A1:O${noteRow}"/>
  <sheetViews><sheetView workbookViewId="0"/></sheetViews>
  <sheetFormatPr defaultRowHeight="18"/>
  <cols>
    <col min="1" max="1" width="3" customWidth="1"/>
    <col min="2" max="2" width="12" customWidth="1"/>
    <col min="3" max="3" width="11" customWidth="1"/>
    <col min="4" max="4" width="10" customWidth="1"/>
    <col min="5" max="5" width="3" customWidth="1"/>
    <col min="6" max="6" width="9" customWidth="1"/>
    <col min="7" max="11" width="13" customWidth="1"/>
    <col min="12" max="13" width="15" customWidth="1"/>
    <col min="14" max="14" width="13" customWidth="1"/>
    <col min="15" max="15" width="13" customWidth="1"/>
  </cols>
  <sheetData>${rows.join('')}</sheetData>
  <mergeCells>
    <mergeCell ref="B2:O2"/>
    <mergeCell ref="B4:C4"/>
    <mergeCell ref="D4:O4"/>
    <mergeCell ref="B6:D6"/>
    <mergeCell ref="F6:I6"/>
    <mergeCell ref="C7:D7"/>
    <mergeCell ref="C8:D8"/>
    <mergeCell ref="C9:D9"/>
    <mergeCell ref="C10:D10"/>
    <mergeCell ref="F7:G7"/>
    <mergeCell ref="H7:I7"/>
    <mergeCell ref="F8:G8"/>
    <mergeCell ref="H8:I8"/>
    <mergeCell ref="F9:G9"/>
    <mergeCell ref="H9:I9"/>
    <mergeCell ref="F10:G10"/>
    <mergeCell ref="H10:I10"/>
    <mergeCell ref="B12:D12"/>
    <mergeCell ref="F12:O12"/>
    <mergeCell ref="B${noteRow}:C${noteRow}"/>
    <mergeCell ref="D${noteRow}:O${noteRow}"/>
  </mergeCells>
  <pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>
</worksheet>`;

  return createXlsxArchive({ ...fibStaticPackage, 'xl/worksheets/sheet1.xml': worksheet });
}

export function downloadExcel(result: SearchResult, expression: string) {
  const url = URL.createObjectURL(buildExcelExport(result, expression));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Fibonacci-Search-Iterations.xlsx';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
