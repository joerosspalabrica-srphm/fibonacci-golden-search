import type { GssResult } from './math/gss.ts';
import { format, interval } from './math/format.ts';
import { createXlsxArchive } from './xlsx-archive.ts';

function gssXmlText(value: string) {
  const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replace(/[&<>]/g, char => entities[char]);
}

function gssCell(address: string, value: string | number, style: number) {
  const open = `<c r="${address}" s="${style}"`;
  return typeof value === 'number'
    ? `${open}><v>${value}</v></c>`
    : `${open} t="inlineStr"><is><t xml:space="preserve">${gssXmlText(value)}</t></is></c>`;
}

function gssRowXml(row: number, height: number, contents: string) {
  return `<row r="${row}" ht="${height}" customHeight="1">${contents}</row>`;
}

const gssWorkbookStyles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="2">
    <numFmt numFmtId="164" formatCode="0.000000"/>
    <numFmt numFmtId="165" formatCode="0.000000E+00"/>
  </numFmts>
  <fonts count="7">
    <font><sz val="10"/><color rgb="FF163240"/><name val="Calibri"/></font>
    <font><b/><sz val="13"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><i/><sz val="10"/><color rgb="FF0B5C72"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF0B5C72"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF92400E"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF065F46"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="7">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF0B6A82"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE6F5F9"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFBCEBF5"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEF3C7"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFD1FAE5"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFD3E5EC"/></left>
      <right style="thin"><color rgb="FFD3E5EC"/></right>
      <top style="thin"><color rgb="FFD3E5EC"/></top>
      <bottom style="thin"><color rgb="FFD3E5EC"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="12">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="4" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="5" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="6" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
  </cellXfs>
</styleSheet>`;

const gssPackageBase: Readonly<Record<string, string>> = {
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
</workbook>`,
  'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`,
  'xl/styles.xml': gssWorkbookStyles,
};

export function buildGssExcelExport(result: GssResult, expression: string) {
  const { input, p, oneMinusP, tableRows, finalInterval, finalWidth, approxOptimum, approxValue } = result;
  const isMax = input.goal === 'max';
  const modeTitle = isMax ? 'MAXIMIZATION' : 'MINIMIZATION';
  const optWord = isMax ? 'maximizer' : 'minimizer';
  const rows: string[] = [];

  rows.push(gssRowXml(1, 26, gssCell('A1', `GOLDEN SECTION SEARCH — ${modeTitle}`, 1)));
  rows.push(
    gssRowXml(
      2,
      20,
      gssCell('A2', `Find the ${optWord} of f(x) = ${expression} on ${interval(input)} using Golden Section Search to within ε = ${format(input.tolerance)}.`, 2),
    ),
  );
  rows.push(gssRowXml(4, 20, gssCell('A4', 'INPUT / PARAMETER', 3) + gssCell('B4', 'VALUE', 3)));
  rows.push(gssRowXml(5, 19, gssCell('A5', 'Function', 4) + gssCell('B5', `f(x) = ${expression}`, 6)));
  rows.push(gssRowXml(6, 19, gssCell('A6', 'Initial a₀', 4) + gssCell('B6', input.a, 5)));
  rows.push(gssRowXml(7, 19, gssCell('A7', 'Initial b₀', 4) + gssCell('B7', input.b, 5)));
  rows.push(gssRowXml(8, 19, gssCell('A8', 'Tolerance ε', 4) + gssCell('B8', input.tolerance, 5)));
  rows.push(gssRowXml(9, 19, gssCell('A9', 'Golden ratio p', 4) + gssCell('B9', p, 5)));
  rows.push(gssRowXml(10, 19, gssCell('A10', '1 - p', 4) + gssCell('B10', oneMinusP, 5)));

  const headers = ['Iteration', 'a', 'b', 'aᵢ₊₁', 'bᵢ₊₁', 'f(aᵢ₊₁)', 'f(bᵢ₊₁)', 'b - a', 'Decision', 'Status'];
  rows.push(gssRowXml(12, 22, headers.map((h, i) => gssCell('ABCDEFGHIJ'[i] + '12', h, 3)).join('')));

  tableRows.forEach((tr, idx) => {
    const r = 13 + idx;
    const statusStyle = tr.status === 'STOP' ? 9 : 8;
    const body = [
      gssCell('A' + r, tr.iteration, 6),
      gssCell('B' + r, tr.a, 7),
      gssCell('C' + r, tr.b, 7),
      gssCell('D' + r, tr.aNext, 7),
      gssCell('E' + r, tr.bNext, 7),
      gssCell('F' + r, tr.fANext, 7),
      gssCell('G' + r, tr.fBNext, 7),
      gssCell('H' + r, tr.width, 7),
      gssCell('I' + r, tr.decisionLabel, 6),
      gssCell('J' + r, tr.status, statusStyle),
    ].join('');
    rows.push(gssRowXml(r, 19, body));
  });

  const footerStart = 13 + tableRows.length + 1;
  const stopIter = tableRows.at(-1)?.iteration ?? 0;
  const noteText = `The interval width satisfies b − a ≤ ε = ${format(input.tolerance)} at Iteration ${stopIter}. The estimated ${optWord} is the midpoint of the final bracket: x* ≈ ${format(approxOptimum, 6)}.`;

  rows.push(gssRowXml(footerStart, 22, gssCell('A' + footerStart, 'FINAL APPROXIMATION', 10)));
  rows.push(
    gssRowXml(
      footerStart + 1,
      20,
      gssCell('A' + (footerStart + 1), 'Final bracket', 4) +
        gssCell('B' + (footerStart + 1), `[${finalInterval.a.toFixed(6)}, ${finalInterval.b.toFixed(6)}]`, 6) +
        gssCell('C' + (footerStart + 1), noteText, 11),
    ),
  );
  rows.push(gssRowXml(footerStart + 2, 19, gssCell('A' + (footerStart + 2), 'Bracket width', 4) + gssCell('B' + (footerStart + 2), finalWidth, 5)));
  rows.push(gssRowXml(footerStart + 3, 19, gssCell('A' + (footerStart + 3), `Approx. ${optWord}`, 4) + gssCell('B' + (footerStart + 3), approxOptimum, 5)));
  rows.push(gssRowXml(footerStart + 4, 19, gssCell('A' + (footerStart + 4), 'f(x*)', 4) + gssCell('B' + (footerStart + 4), approxValue, 5)));

  const lastRow = footerStart + 4;
  const worksheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <dimension ref="A1:J${lastRow}"/>
  <sheetViews><sheetView workbookViewId="0"/></sheetViews>
  <sheetFormatPr defaultRowHeight="19"/>
  <cols>
    <col min="1" max="1" width="18" customWidth="1"/>
    <col min="2" max="2" width="22" customWidth="1"/>
    <col min="3" max="8" width="14" customWidth="1"/>
    <col min="9" max="9" width="17" customWidth="1"/>
    <col min="10" max="10" width="13" customWidth="1"/>
  </cols>
  <sheetData>${rows.join('')}</sheetData>
  <mergeCells count="4">
    <mergeCell ref="A1:J1"/>
    <mergeCell ref="A2:J2"/>
    <mergeCell ref="A${footerStart}:J${footerStart}"/>
    <mergeCell ref="C${footerStart + 1}:J${footerStart + 4}"/>
  </mergeCells>
</worksheet>`;

  return createXlsxArchive({ ...gssPackageBase, 'xl/worksheets/sheet1.xml': worksheet });
}

export function downloadGssExcel(result: GssResult, expression: string) {
  const url = URL.createObjectURL(buildGssExcelExport(result, expression));
  const link = document.createElement('a');
  link.href = url;
  const suffix = result.input.goal === 'max' ? 'Maximization' : 'Minimization';
  link.download = `Golden-Section-Search-${suffix}.xlsx`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
