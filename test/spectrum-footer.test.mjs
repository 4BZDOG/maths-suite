// =============================================================
// test/spectrum-footer.test.mjs — the grade guide in the printed PDF: every question page of
// every stage prints core/spectrum.js's words whole, inside the margins, clear of the score
// line, at any text size, and in the widest layout the app has.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { guideNote, spectrumLayout } from '../core/spectrum.js';
import { runExport } from './_pdfHarness.mjs';

const opts = { easy: true, medium: true, hard: true, key: false };

for (const stage of ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4', 'Stage 5', 'Stage 6']) {
    for (const extra of [{}, { scale: 1.4 }, { paperSize: 'letter' }]) {
        test(`${stage} ${JSON.stringify(extra)}: each page prints its own sentence, inside the margins`, () => {
            const res = runExport({ fixture: 'core', stage, opts, ...extra });
            ['EASY', 'MEDIUM', 'HARD'].forEach(name => {
                const page = res.pages.find(p => p.text.includes(name));
                const { lead, text } = spectrumLayout(name.toLowerCase(), stage);
                const a = page.boxes.find(b => b.s === lead), b = page.boxes.find(x => x.s === text);
                assert.ok(a && b, `${name}: the sentence is printed whole`);
                assert.equal(a.bold, true); assert.equal(b.bold, false);
                assert.ok(a.x + a.w <= b.x + 0.1, 'the opening does not run into the sentence');
                assert.ok(b.x + b.w <= (extra.paperSize === 'letter' ? 215.9 : 210) - 10 + 0.1, `${name}: ends at ${(b.x + b.w).toFixed(1)} mm`);
                const score = page.boxes.find(x => x.s === 'Score:');
                assert.ok(score.y + score.h <= b.y + 0.3, `${name}: under the score line`);
                const c = page.boxes.find(x => x.s === 'C' && Math.abs(x.y - a.y) < 3);
                if (c) assert.ok(Math.abs((c.y + c.h / 2) - (a.y + a.h / 2)) < 0.3, `${name}: letters and sentence share a line`);
            });
        });
    }
}

for (const course of ['std1-12', 'std2-12', 'adv-12', 'ext1-12', 'ext2-12']) {
    for (const extra of [{}, { scale: 1.4 }, { paperSize: 'letter' }]) {
        test(`${course} ${JSON.stringify(extra)}: the bands, the sentence and the key's note fit`, () => {
            const res = runExport({ fixture: 'core', stage: 'Stage 6', course, opts: { ...opts, key: true }, ...extra });
            const right = (extra.paperSize === 'letter' ? 215.9 : 210) - 10 + 0.1;
            ['EASY', 'MEDIUM', 'HARD'].forEach(name => {
                const page = res.pages.find(p => p.text.includes(name));
                const { lead, text, steps } = spectrumLayout(name.toLowerCase(), course);
                const a = page.boxes.find(b => b.s === lead), b = page.boxes.find(x => x.s === text);
                assert.ok(a && b && b.x + b.w <= right && a.x + a.w <= b.x + 0.1, name);
                assert.ok(a.h > 2, `${name}: still a readable size`);
                for (const s of steps) assert.ok(page.boxes.some(x => x.s === s.label && x.bold && Math.abs(x.y - a.y) < 3 && x.x + x.w < a.x), `${name}: ${s.label}`);
            });
            const key = res.pages.at(-1), note = key.boxes.find(b => b.s === guideNote(course)), total = key.boxes.find(b => b.s === 'TOTAL:');
            assert.ok(note && note.x + note.w < total.x, 'the note stops before the total');
        });
    }
}

test('a sheet with one difficulty, or pages in another order, prints the same guide', () => {
    const one = runExport({ fixture: 'core', opts: { easy: false, medium: false, hard: true, key: false } });
    const swapped = runExport({ fixture: 'core', opts, pageOrder: ['hard', 'easy', 'medium', 'key'] });
    const { text } = spectrumLayout('hard');
    assert.ok(one.pages[0].text.includes(text));
    assert.ok(swapped.pages[0].text.includes(text));
});
