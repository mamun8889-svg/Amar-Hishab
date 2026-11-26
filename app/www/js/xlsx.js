// ছোট্ট XLSX লেখক (ZIP "store" মোড, inline string) — বাইরের লাইব্রেরি ছাড়া
const enc = new TextEncoder();
const T = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
const x = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const col = i => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - m - 1) / 26; } return s; };
export const colName = col;
const STY = { normal: 0, hdr: 1, title: 2, sub: 3, money: 4, moneyG: 5, moneyR: 6, moneyB: 7, tot: 8, totL: 9, pct: 10, muted: 11, sec: 12, label: 13, totPct: 14, center: 15 };
const NS = 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const stylesXml = () => {
  const f = (o = '', sz = 11, c) => `<font>${o}<sz val="${sz}"/>${c ? `<color rgb="FF${c}"/>` : ''}<name val="Calibri"/></font>`;
  const fonts = [f(), f('<b/>', 11, 'FFFFFF'), f('<b/>', 18, '1E3A8A'), f('', 12, '475569'), f('<b/>', 11, '15803D'), f('<b/>', 11, 'DC2626'), f('<b/>', 11, '2563EB'), f('<b/>'), f('', 10, '94A3B8'), f('<b/>', 13, '1E3A8A'), f('<b/>', 11, '475569')];
  const fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>', '<fill><patternFill patternType="solid"><fgColor rgb="FF1E3A8A"/><bgColor indexed="64"/></patternFill></fill>', '<fill><patternFill patternType="solid"><fgColor rgb="FFEFF6FF"/><bgColor indexed="64"/></patternFill></fill>'];
  const borders = ['<border><left/><right/><top/><bottom/><diagonal/></border>', '<border><left/><right/><top style="medium"><color rgb="FF1E3A8A"/></top><bottom/><diagonal/></border>', '<border><left/><right/><top/><bottom style="thin"><color rgb="FF2563EB"/></bottom><diagonal/></border>'];
  const xf = (nf, fo, fi, bo, al) => `<xf numFmtId="${nf}" fontId="${fo}" fillId="${fi}" borderId="${bo}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"${al ? ' applyAlignment="1">' + al + '</xf>' : '/>'}`;
  const xfs = [xf(0, 0, 0, 0), xf(0, 1, 2, 0, '<alignment horizontal="center" vertical="center" wrapText="1"/>'), xf(0, 2, 0, 0), xf(0, 3, 0, 0), xf(3, 0, 0, 0), xf(3, 4, 0, 0), xf(3, 5, 0, 0), xf(3, 6, 0, 0), xf(3, 7, 3, 1), xf(0, 7, 3, 1), xf(164, 0, 0, 0), xf(0, 8, 0, 0), xf(0, 9, 0, 2), xf(0, 10, 0, 0), xf(164, 7, 3, 1), xf(0, 0, 0, 0, '<alignment horizontal="center"/>')];
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="0.0&quot;%&quot;"/></numFmts><fonts count="${fonts.length}">${fonts.join('')}</fonts><fills count="${fills.length}">${fills.join('')}</fills><borders count="${borders.length}">${borders.join('')}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
};
function sheetXml(sh, hasDraw) {
  const rows = sh.rows, rh = sh.rh || {};
  const cell = (v, ref) => { let st = 0; if (v && typeof v === 'object') { st = STY[v.s] || 0; v = v.v; } if ((v === '' || v == null) && !st) return ''; const a = st ? ` s="${st}"` : ''; return typeof v === 'number' && isFinite(v) ? `<c r="${ref}"${a}><v>${v}</v></c>` : `<c r="${ref}"${a} t="inlineStr"><is><t xml:space="preserve">${x(v)}</t></is></c>`; };
  const views = sh.freeze || sh.grid === false ? `<sheetViews><sheetView workbookViewId="0"${sh.grid === false ? ' showGridLines="0"' : ''}>${sh.freeze ? `<pane ySplit="${sh.freeze}" topLeftCell="A${sh.freeze + 1}" activePane="bottomLeft" state="frozen"/>` : ''}</sheetView></sheetViews>` : '';
  const cols = sh.widths ? '<cols>' + sh.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('') + '</cols>' : '';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ${NS}>${views}<sheetFormatPr defaultRowHeight="15"/>${cols}<sheetData>` +
    rows.map((r, ri) => `<row r="${ri + 1}"${rh[ri + 1] ? ` ht="${rh[ri + 1]}" customHeight="1"` : ''}>` + r.map((v, ci) => cell(v, col(ci) + (ri + 1))).join('') + '</row>').join('') + '</sheetData>' +
    (sh.merges && sh.merges.length ? `<mergeCells count="${sh.merges.length}">${sh.merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : '') + (hasDraw ? '<drawing r:id="rId1"/>' : '') + '</worksheet>';
}
// ---- চার্ট ----
const CNS = 'xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const solid = (c, al) => `<a:solidFill><a:srgbClr val="${c}">${al ? `<a:alpha val="${al}"/>` : ''}</a:srgbClr></a:solidFill>`;
function chartXml(ch) {
  const strC = a => `<c:strCache><c:ptCount val="${a.length}"/>${a.map((t, i) => `<c:pt idx="${i}"><c:v>${x(t)}</c:v></c:pt>`).join('')}</c:strCache>`;
  const numC = a => `<c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="${a.length}"/>${a.map((t, i) => `<c:pt idx="${i}"><c:v>${+t || 0}</c:v></c:pt>`).join('')}</c:numCache>`;
  const T = ch.type;
  const ser = ch.series.map((s, i) => {
    let sp = '';
    if (T === 'col') sp = `<c:spPr>${solid(s.color)}</c:spPr><c:invertIfNegative val="0"/>`;
    else if (T === 'area') sp = `<c:spPr>${solid(s.color, 35000)}<a:ln w="28575">${solid(s.color)}</a:ln></c:spPr>`;
    else if (T === 'line') sp = `<c:spPr><a:ln w="28575" cap="rnd">${solid(s.color)}<a:round/></a:ln></c:spPr><c:marker><c:symbol val="circle"/><c:size val="6"/><c:spPr>${solid(s.color)}</c:spPr></c:marker>`;
    const dpt = (s.pts || []).map((c, k) => `<c:dPt><c:idx val="${k}"/>${T === 'col' ? '<c:invertIfNegative val="0"/>' : ''}<c:bubble3D val="0"/><c:spPr>${solid(c)}${T === 'doughnut' ? '<a:ln w="19050"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:ln>' : ''}</c:spPr></c:dPt>`).join('');
    const dl = T === 'doughnut' ? '<c:dLbls><c:numFmt formatCode="0%" sourceLinked="0"/><c:spPr><a:noFill/></c:spPr><c:txPr><a:bodyPr/><a:p><a:pPr><a:defRPr sz="900" b="1"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:defRPr></a:pPr><a:endParaRPr lang="en-US"/></a:p></c:txPr><c:showLegendKey val="0"/><c:showVal val="0"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="1"/><c:showBubbleSize val="0"/><c:showLeaderLines val="0"/></c:dLbls>' : '';
    return `<c:ser><c:idx val="${i}"/><c:order val="${i}"/><c:tx><c:v>${x(s.name)}</c:v></c:tx>${T === 'col' || T === 'area' || T === 'line' ? sp.replace(/<c:invertIfNegative val="0"\/>$/, '') + (T === 'col' ? '<c:invertIfNegative val="0"/>' : '') : ''}${dpt}${dl}<c:cat><c:strRef><c:f>${x(ch.cat.ref)}</c:f>${strC(ch.cat.cache)}</c:strRef></c:cat><c:val><c:numRef><c:f>${x(s.ref)}</c:f>${numC(s.cache)}</c:numRef></c:val>${T === 'line' ? '<c:smooth val="0"/>' : ''}</c:ser>`;
  }).join('');
  const ax = '<c:axId val="111"/><c:axId val="112"/>';
  const plot = T === 'col' ? `<c:barChart><c:barDir val="col"/><c:grouping val="clustered"/><c:varyColors val="0"/>${ser}<c:gapWidth val="70"/><c:overlap val="-5"/>${ax}</c:barChart>`
    : T === 'area' ? `<c:areaChart><c:grouping val="standard"/><c:varyColors val="0"/>${ser}${ax}</c:areaChart>`
    : T === 'line' ? `<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>${ser}<c:marker val="1"/>${ax}</c:lineChart>`
    : `<c:doughnutChart><c:varyColors val="1"/>${ser}<c:firstSliceAng val="0"/><c:holeSize val="55"/></c:doughnutChart>`;
  const tx = '<c:txPr><a:bodyPr/><a:p><a:pPr><a:defRPr sz="900"><a:solidFill><a:srgbClr val="64748B"/></a:solidFill></a:defRPr></a:pPr><a:endParaRPr lang="en-US"/></a:p></c:txPr>';
  const axes = T === 'doughnut' ? '' : `<c:catAx><c:axId val="111"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:ln w="9525">${solid('CBD5E1')}</a:ln></c:spPr>${tx}<c:crossAx val="112"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx><c:valAx><c:axId val="112"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="l"/><c:majorGridlines><c:spPr><a:ln w="6350">${solid('E2E8F0')}</a:ln></c:spPr></c:majorGridlines><c:numFmt formatCode="#,##0" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:ln><a:noFill/></a:ln></c:spPr>${tx}<c:crossAx val="111"/><c:crosses val="autoZero"/><c:crossBetween val="${T === 'col' ? 'between' : 'midCat'}"/></c:valAx>`;
  const leg = ch.legend === false ? '' : `<c:legend><c:legendPos val="${T === 'doughnut' ? 'r' : 'b'}"/><c:overlay val="0"/>${tx}</c:legend>`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><c:chartSpace ${CNS}><c:roundedCorners val="0"/><c:chart><c:title><c:tx><c:rich><a:bodyPr/><a:p><a:pPr><a:defRPr sz="1200" b="1"/></a:pPr><a:r><a:rPr lang="bn-BD" sz="1200" b="1">${solid('1E3A8A')}</a:rPr><a:t>${x(ch.title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>${plot}${axes}</c:plotArea>${leg}<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart><c:spPr>${solid('FFFFFF')}<a:ln w="9525">${solid('E2E8F0')}</a:ln></c:spPr></c:chartSpace>`;
}
const drawXml = list => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart">` + list.map((c, i) => `<xdr:twoCellAnchor><xdr:from><xdr:col>${c.at[0]}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${c.at[1]}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>${c.at[2]}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${c.at[3]}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${i + 2}" name="Chart ${i + 1}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart r:id="rId${i + 1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`).join('') + '</xdr:wsDr>';
const REL = '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">';
export function xlsx(input) { // sheets: [name, rows[][]] অথবা { name, rows, widths, rh, merges, freeze, grid, charts }
  const sheets = input.map(s => Array.isArray(s) ? { name: s[0], rows: s[1] } : s);
  const files = [];
  const add = (n, s) => files.push([n, enc.encode(s)]);
  const draws = []; let nch = 0; sheets.forEach((s, i) => { if (s.charts && s.charts.length) { draws.push(i); } });
  add('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') + draws.map((_, k) => `<Override PartName="/xl/drawings/drawing${k + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`).join('') + sheets.flatMap(s => s.charts || []).map((_, k) => `<Override PartName="/xl/charts/chart${k + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`).join('') + '</Types>');
  add('_rels/.rels', REL + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  add('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + sheets.map((s, i) => `<sheet name="${x(s.name).slice(0, 31)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') + '</sheets></workbook>');
  add('xl/_rels/workbook.xml.rels', REL + sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') + `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
  add('xl/styles.xml', stylesXml());
  sheets.forEach((s, i) => {
    const di = draws.indexOf(i);
    add(`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s, di >= 0));
    if (di >= 0) {
      add(`xl/worksheets/_rels/sheet${i + 1}.xml.rels`, REL + `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing${di + 1}.xml"/></Relationships>`);
      add(`xl/drawings/drawing${di + 1}.xml`, drawXml(s.charts));
      add(`xl/drawings/_rels/drawing${di + 1}.xml.rels`, REL + s.charts.map((c, k) => `<Relationship Id="rId${k + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart${nch + k + 1}.xml"/>`).join('') + '</Relationships>');
      s.charts.forEach((c, k) => add(`xl/charts/chart${nch + k + 1}.xml`, chartXml(c))); nch += s.charts.length;
    }
  });
  const parts = [], cen = []; let off = 0;
  const u16 = n => [n & 255, n >> 8 & 255], u32 = n => [n & 255, n >> 8 & 255, n >> 16 & 255, n >>> 24 & 255];
  for (const [name, data] of files) {
    const nm = enc.encode(name), c = crc(data);
    const lh = new Uint8Array([0x50, 0x4b, 3, 4, 20, 0, 0, 8, 0, 0, 0, 0, 0x21, 0, ...u32(c), ...u32(data.length), ...u32(data.length), ...u16(nm.length), 0, 0]);
    parts.push(lh, nm, data);
    cen.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0, 20, 0, 0, 8, 0, 0, 0, 0, 0x21, 0, ...u32(c), ...u32(data.length), ...u32(data.length), ...u16(nm.length), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...u32(off)]), nm);
    off += lh.length + nm.length + data.length;
  }
  const cl = cen.reduce((a, b) => a + b.length, 0);
  const end = new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...u16(files.length), ...u16(files.length), ...u32(cl), ...u32(off), 0, 0]);
  const all = [...parts, ...cen, end]; const out = new Uint8Array(all.reduce((a, b) => a + b.length, 0)); let p = 0; all.forEach(b => { out.set(b, p); p += b.length; });
  return out;
}
