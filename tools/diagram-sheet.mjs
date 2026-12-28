// tools/diagram-sheet.mjs — contact sheets of the Stage 6 diagrams, exactly as the PDF export draws them.
//
//   node tools/diagram-sheet.mjs [out.pdf] [words]     # default stage-6-diagrams.pdf; words filter by name or course
//   pdftoppm -r 110 -png stage-6-diagrams.pdf sheet    # then look at the pages
//   pdftoppm -r 110 -gray -png …                       # and as a black and white printer shows them
//
// No topic uses these diagrams until its questions are written, so this is how to see them.
import { writeFileSync } from 'node:fs';
import { jsPDF } from 'jspdf';
import { SENIOR_SAMPLES } from './diagram-samples-senior.mjs';
import { buildPrims, printScale } from '../renderers/diagramPrims.js';
import { drawPrimDiagramPDF } from '../pdf/pdfPrims.js';

const [out = 'stage-6-diagrams.pdf', ...words] = process.argv.slice(2);
const wanted = SENIOR_SAMPLES.filter(([name, d, courses]) => !words.length || words.some(w => `${name} ${d.type} ${courses}`.toLowerCase().includes(w.toLowerCase())));
const doc = new jsPDF({ unit: 'mm', format: 'a4' });
const M = 10, COLS = 2, W = (210 - 2 * M - 6) / COLS;
let x = 0, y = M + 8, row = 0;
const head = () => { doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(17); doc.text('Stage 6 diagrams', M, M + 2); };
head();
for (const [name, d, courses] of wanted) {
    const p = buildPrims(d), h = p.h * printScale(d, p, W, 1);
    if (x === 0) row = 0;
    if (y + h + 12 > 297 - M && x === 0) { doc.addPage(); head(); y = M + 8; }
    // both cells of a row start level, so look ahead when the second one is taller
    const next = x === 0 ? wanted[wanted.findIndex(w => w[0] === name) + 1] : null;
    if (next) { const q = buildPrims(next[1]), nh = q.h * printScale(next[1], q, W, 1); if (y + nh + 12 > 297 - M) { doc.addPage(); head(); y = M + 8; } }
    const x0 = M + x * (W + 6);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(85);
    doc.text(`${name}  (${courses})`, x0, y + 2);
    drawPrimDiagramPDF(doc, d, x0, y + 4, W, h + 1, 1, 'helvetica');
    row = Math.max(row, h + 12);
    if (++x === COLS) { x = 0; y += row; }
}
writeFileSync(out, Buffer.from(doc.output('arraybuffer')));
console.log(`Wrote ${out} (${wanted.length} diagrams)`);
