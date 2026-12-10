import type { GssResult } from './math/gss.ts';
import { format, interval } from './math/format.ts';
import { createXlsxArchive } from './xlsx-archive.ts';

function gssXmlEscape(value: string) {
  const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replace(/[&<>]/g, ch => entities[ch]);
}

function gssStrCell(address: string, value: string, style: number) {
  return `<c r="${address}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${gssXmlEscape(value)}</t></is></c>`;
}

function gssEmptyCell(address: string, style: number) {
  return `<c r="${address}" s="${style}"/>`;
}

function gssNumCell(address: string, value: number, style: number) {
  return `<c r="${address}" s="${style}"><v>${value}</v></c>`;
}

function gssFormulaCell(address: string, formula: string, cached: number, style: number) {
  return `<c r="${address}" s="${style}"><f>${gssXmlEscape(formula)}</f><v>${cached}</v></c>`;
}

function gssStrFormulaCell(address: string, formula: string, cached: string, style: number) {
  return `<c r="${address}" s="${style}" t="str"><f>${gssXmlEscape(formula)}</f><v>${gssXmlEscape(cached)}</v></c>`;
}

function gssRowXml(row: number, height: number, contents: string) {
  return `<row r="${row}" ht="${height}" customHeight="1">${contents}</row>`;
}

function gssBlankSpan(cols: string[], row: number, style: number) {
  return cols.map(c => gssEmptyCell(c + row, style)).join('');
}

const GSS_EXCEL_FUNCS: Record<string, string> = {
  sin: 'SIN', cos: 'COS', tan: 'TAN', asin: 'ASIN', acos: 'ACOS', atan: 'ATAN',
  sinh: 'SINH', cosh: 'COSH', tanh: 'TANH', exp: 'EXP', ln: 'LN', log: 'LN',
  log10: 'LOG10', sqrt: 'SQRT', abs: 'ABS',
};

function gssExprToExcel(rawExpr: string, cellRef: string): string | null {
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
      if (low === 'x' || low === 'pi' || low === 'e' || Object.hasOwn(GSS_EXCEL_FUNCS, low)) {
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
    const prevIsVal = prev && (prev.type === 'num' || prev.type === 'rp' || (prev.type === 'id' && !Object.hasOwn(GSS_EXCEL_FUNCS, prev.val)));
    const curStartsVal = cur.type === 'id' || cur.type === 'lp' || cur.type === 'num';
    if (prevIsVal && curStartsVal && !(prev.type === 'num' && cur.type === 'num')) {
      out.push('*');
    }
    if (cur.type === 'id') {
      if (cur.val === 'x') out.push(cellRef);
      else if (cur.val === 'pi') out.push('PI()');
      else if (cur.val === 'e') out.push('EXP(1)');
      else if (Object.hasOwn(GSS_EXCEL_FUNCS, cur.val)) out.push(GSS_EXCEL_FUNCS[cur.val]);
      else return null;
    } else {
      out.push(cur.val);
    }
  }
  return out.join('');
}

// Golden Section Amber Design System (#B45309 primary, #FEF3C7 soft cream, #FFFBEB zebra, #E0F2E7 emerald STOP)
const gssWorkbookStyles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="2">
    <numFmt numFmtId="200" formatCode="0.000000"/>
    <numFmt numFmtId="201" formatCode="0"/>
  </numFmts>
  <fonts count="6">
    <font><sz val="11"/><color rgb="FF3B240B"/><name val="Calibri"/></font>
    <font><b/><sz val="17"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF78350F"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF145333"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFB45309"/><name val="Calibri"/></font>
  </fonts>
  <fills count="7">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFB45309"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEF3C7"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFFBEB"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE0F2E7"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFFFFF"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFE5C79B"/></left>
      <right style="thin"><color rgb="FFE5C79B"/></right>
      <top style="thin"><color rgb="FFE5C79B"/></top>
      <bottom style="thin"><color rgb="FFE5C79B"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="16">
    <!-- 0: Default -->
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <!-- 1: Golden Amber Title Banner (#B45309) -->
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 2: Golden Amber Section Header (#B45309) -->
    <xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 3: Warm Cream Column Header (#FEF3C7) -->
    <xf numFmtId="0" fontId="3" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 4: Warm Cream Card Label (left) -->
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
    <!-- 10: Zebra Table Integer (#FFFBEB) -->
    <xf numFmtId="201" fontId="0" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 11: Zebra Table Decimal (6dp, #FFFBEB) -->
    <xf numFmtId="200" fontId="0" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <!-- 12: Zebra Table Center (CONTINUE, #FFFBEB) -->
    <xf numFmtId="0" fontId="5" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 13: Emerald Converged Integer (#E0F2E7) -->
    <xf numFmtId="201" fontId="4" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 14: Emerald Converged Decimal (6dp, #E0F2E7) -->
    <xf numFmtId="200" fontId="4" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <!-- 15: Emerald Converged Center (STOP / Result, #E0F2E7) -->
    <xf numFmtId="0" fontId="4" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
  </cellXfs>
</styleSheet>`;

const gssStaticPackage: Record<string, string> = {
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
  <sheets><sheet name="Golden Section Search" sheetId="1" r:id="rId1"/></sheets>
  <calcPr fullCalcOnLoad="1"/>
</workbook>`,
  'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`,
  'xl/styles.xml': gssWorkbookStyles,
};

export function buildGssExcelExport(result: GssResult, expression: string) {
  const { input, p, tableRows, finalInterval, finalWidth, approxOptimum, approxValue } = result;
  const isMax = input.goal === 'max';
  const modeTitle = isMax ? 'MAXIMIZATION' : 'MINIMIZATION';
  const optWord = isMax ? 'maximizer' : 'minimizer';
  const finalRow = 14 + tableRows.length - 1;
  const stopIter = tableRows.at(-1)?.iteration ?? 0;
  const rows: string[] = [];

  // Row 2: Merged Golden Amber Title Banner (B2:J2)
  rows.push(
    gssRowXml(
      2,
      30,
      gssStrCell('B2', `Golden Section Search Method — ${modeTitle}`, 1) +
        gssBlankSpan(['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'], 2, 1),
    ),
  );

  // Row 4: Objective Function Banner (B4:C4 label, D4:J4 equation)
  rows.push(
    gssRowXml(
      4,
      23,
      gssStrCell('B4', 'Objective function', 4) +
        gssEmptyCell('C4', 4) +
        gssStrCell('D4', `f(x) = ${expression}`, 5) +
        gssBlankSpan(['E', 'F', 'G', 'H', 'I', 'J'], 4, 5),
    ),
  );

  // Row 6: Side-by-side Section Headers ("Search inputs" B6:D6, "Result" F6:J6)
  rows.push(
    gssRowXml(
      6,
      22,
      gssStrCell('B6', 'Search inputs', 2) +
        gssBlankSpan(['C', 'D'], 6, 2) +
        gssStrCell('F6', 'Result', 2) +
        gssBlankSpan(['G', 'H', 'I', 'J'], 6, 2),
    ),
  );

  // Rows 7-10: Inputs (B7:D10) & Live Result Summary (F7:J10)
  rows.push(
    gssRowXml(
      7,
      20,
      gssStrCell('B7', 'Initial a₀', 4) +
        gssNumCell('C7', input.a, 6) +
        gssEmptyCell('D7', 6) +
        gssStrCell('F7', 'Final bracket', 4) +
        gssEmptyCell('G7', 4) +
        gssStrCell('H7', `[${finalInterval.a.toFixed(6)}, ${finalInterval.b.toFixed(6)}]`, 15) +
        gssBlankSpan(['I', 'J'], 7, 15),
    ),
  );
  rows.push(
    gssRowXml(
      8,
      20,
      gssStrCell('B8', 'Initial b₀', 4) +
        gssNumCell('C8', input.b, 6) +
        gssEmptyCell('D8', 6) +
        gssStrCell('F8', 'Final width', 4) +
        gssEmptyCell('G8', 4) +
        gssFormulaCell('H8', `I${finalRow}`, finalWidth, 14) +
        gssBlankSpan(['I', 'J'], 8, 14),
    ),
  );
  rows.push(
    gssRowXml(
      9,
      20,
      gssStrCell('B9', 'Tolerance ε', 4) +
        gssNumCell('C9', input.tolerance, 6) +
        gssEmptyCell('D9', 6) +
        gssStrCell('F9', `Approx. ${optWord} x*`, 4) +
        gssEmptyCell('G9', 4) +
        gssFormulaCell('H9', `(C${finalRow}+D${finalRow})/2`, approxOptimum, 14) +
        gssBlankSpan(['I', 'J'], 9, 14),
    ),
  );
  const fOptFormula = gssExprToExcel(expression, 'H9');
  rows.push(
    gssRowXml(
      10,
      20,
      gssStrCell('B10', 'Golden ratio p', 4) +
        gssFormulaCell('C10', '(3-SQRT(5))/2', p, 6) +
        gssEmptyCell('D10', 6) +
        gssStrCell('F10', 'Objective f(x*)', 4) +
        gssEmptyCell('G10', 4) +
        (fOptFormula
          ? gssFormulaCell('H10', fOptFormula, approxValue, 14)
          : gssNumCell('H10', approxValue, 14)) +
        gssBlankSpan(['I', 'J'], 10, 14),
    ),
  );

  // Row 12: Golden Amber Table Section Banner (B12:J12)
  rows.push(
    gssRowXml(
      12,
      22,
      gssStrCell('B12', 'Iteration table', 2) +
        gssBlankSpan(['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'], 12, 2),
    ),
  );

  // Row 13: Warm Cream Column Headers (#FEF3C7)
  rows.push(
    gssRowXml(
      13,
      21,
      gssStrCell('B13', 'Iter', 3) +
        gssStrCell('C13', 'a', 3) +
        gssStrCell('D13', 'b', 3) +
        gssStrCell('E13', 'aᵢ₊₁', 3) +
        gssStrCell('F13', 'bᵢ₊₁', 3) +
        gssStrCell('G13', 'f(aᵢ₊₁)', 3) +
        gssStrCell('H13', 'f(bᵢ₊₁)', 3) +
        gssStrCell('I13', 'b − a', 3) +
        gssStrCell('J13', 'Status', 3),
    ),
  );

  // Rows 14+: Live Excel formulas for every row with <= stopping rule!
  tableRows.forEach((tr, idx) => {
    const r = 14 + idx;
    const isStop = tr.status === 'STOP';
    const isZebra = idx % 2 === 1;
    const intStyle = isStop ? 13 : (isZebra ? 10 : 7);
    const decStyle = isStop ? 14 : (isZebra ? 11 : 8);
    const statStyle = isStop ? 15 : (isZebra ? 12 : 9);

    const iterCell = idx === 0
      ? gssNumCell('B' + r, 0, intStyle)
      : gssFormulaCell('B' + r, `B${r - 1}+1`, tr.iteration, intStyle);

    const aCmp = isMax ? `G${r - 1}>H${r - 1}` : `G${r - 1}<H${r - 1}`;
    const bCmp = isMax ? `G${r - 1}<=H${r - 1}` : `G${r - 1}>=H${r - 1}`;
    const aCell = idx === 0
      ? gssFormulaCell('C' + r, '$C$7', tr.a, decStyle)
      : gssFormulaCell('C' + r, `IF(${aCmp},C${r - 1},E${r - 1})`, tr.a, decStyle);
    const bCell = idx === 0
      ? gssFormulaCell('D' + r, '$C$8', tr.b, decStyle)
      : gssFormulaCell('D' + r, `IF(${bCmp},D${r - 1},F${r - 1})`, tr.b, decStyle);

    const aNextCell = gssFormulaCell('E' + r, `C${r}+$C$10*(D${r}-C${r})`, tr.aNext, decStyle);
    const bNextCell = gssFormulaCell('F' + r, `C${r}+(1-$C$10)*(D${r}-C${r})`, tr.bNext, decStyle);

    const fAForm = gssExprToExcel(expression, `E${r}`);
    const fBForm = gssExprToExcel(expression, `F${r}`);
    const fACell = fAForm
      ? gssFormulaCell('G' + r, fAForm, tr.fANext, decStyle)
      : gssNumCell('G' + r, tr.fANext, decStyle);
    const fBCell = fBForm
      ? gssFormulaCell('H' + r, fBForm, tr.fBNext, decStyle)
      : gssNumCell('H' + r, tr.fBNext, decStyle);

    const widthCell = gssFormulaCell('I' + r, `ABS(D${r}-C${r})`, tr.width, decStyle);
    const statusCell = gssStrFormulaCell('J' + r, `IF(I${r}<=$C$9,"STOP","CONTINUE")`, isStop ? 'STOP' : 'CONTINUE', statStyle);

    rows.push(
      gssRowXml(r, 20, iterCell + aCell + bCell + aNextCell + bNextCell + fACell + fBCell + widthCell + statusCell),
    );
  });

  // Conclusion Row
  const noteRow = finalRow + 2;
  const noteText = `The ${optWord} is in [${finalInterval.a.toFixed(6)}, ${finalInterval.b.toFixed(6)}] after ${stopIter} iterations (b − a <= ${format(input.tolerance)}).`;
  rows.push(
    gssRowXml(
      noteRow,
      20,
      gssStrCell('B' + noteRow, 'Conclusion:', 4) +
        gssEmptyCell('C' + noteRow, 4) +
        gssStrCell('D' + noteRow, noteText, 5) +
        gssBlankSpan(['E', 'F', 'G', 'H', 'I', 'J'], noteRow, 5),
    ),
  );

  // NOTE: No <pane state="frozen"/> so the entire sheet scrolls smoothly without freeze-pane effect!
  const worksheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <dimension ref="A1:J${noteRow}"/>
  <sheetViews><sheetView workbookViewId="0"/></sheetViews>
  <sheetFormatPr defaultRowHeight="18"/>
  <cols>
    <col min="1" max="1" width="3" customWidth="1"/>
    <col min="2" max="2" width="13" customWidth="1"/>
    <col min="3" max="6" width="14" customWidth="1"/>
    <col min="7" max="8" width="16" customWidth="1"/>
    <col min="9" max="9" width="14" customWidth="1"/>
    <col min="10" max="10" width="13" customWidth="1"/>
  </cols>
  <sheetData>${rows.join('')}</sheetData>
  <mergeCells>
    <mergeCell ref="B2:J2"/>
    <mergeCell ref="B4:C4"/>
    <mergeCell ref="D4:J4"/>
    <mergeCell ref="B6:D6"/>
    <mergeCell ref="F6:J6"/>
    <mergeCell ref="C7:D7"/>
    <mergeCell ref="C8:D8"/>
    <mergeCell ref="C9:D9"/>
    <mergeCell ref="C10:D10"/>
    <mergeCell ref="F7:G7"/>
    <mergeCell ref="H7:J7"/>
    <mergeCell ref="F8:G8"/>
    <mergeCell ref="H8:J8"/>
    <mergeCell ref="F9:G9"/>
    <mergeCell ref="H9:J9"/>
    <mergeCell ref="F10:G10"/>
    <mergeCell ref="H10:J10"/>
    <mergeCell ref="B12:J12"/>
    <mergeCell ref="B${noteRow}:C${noteRow}"/>
    <mergeCell ref="D${noteRow}:J${noteRow}"/>
  </mergeCells>
  <pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>
</worksheet>`;

  return createXlsxArchive({ ...gssStaticPackage, 'xl/worksheets/sheet1.xml': worksheet });
}

export function downloadGssExcel(result: GssResult, expression: string) {
  const url = URL.createObjectURL(buildGssExcelExport(result, expression));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Golden-Section-Iterations.xlsx';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
