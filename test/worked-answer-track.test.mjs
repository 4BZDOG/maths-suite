// =============================================================
// test/worked-answer-track.test.mjs — on the worked-answers copy the answer sits on
// the answer track, just after "Answer:", and the dotted leader runs on after it
// (pdf/pdfExport.js _drawAnswerTrack). Before, the answer was right-aligned at the
// far end of the track.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { runExport } from './_pdfHarness.mjs';

// The core fixture's first question is "Simplify: 2p + 7p", answer 9p, on the first page.
function workedPage() {
    const res = runExport({
        fixture: 'core',
        opts: { easy: true, medium: false, hard: false, key: false, worked: true },
        pageOrder: ['easy', 'worked'],
        workedPlacement: 'each',
    });
    return res.pages[1];
}

test('the worked answer starts on the track, just after the "Answer:" label', () => {
    const boxes = workedPage().boxes;
    const label = boxes.find(b => b.s === 'Answer:');
    const answer = boxes.find(b => b.s === '9p');
    assert.ok(label && answer, 'the label and the answer are drawn');
    const gap = answer.x - (label.x + label.w);
    assert.ok(gap > 1 && gap < 4, `answer starts ${gap.toFixed(2)} mm after the label (expected about 2.5 mm)`);
});

test('the dotted leader runs on after the answer, on the same line as the label', () => {
    const page = workedPage();
    const label = page.boxes.find(b => b.s === 'Answer:');
    const answer = page.boxes.find(b => b.s === '9p');
    // The label's baseline is the answer track; the harness box sits ASCENT/(ASCENT+DESCENT) above it.
    const trackY = label.y + label.h * (0.72 / 0.94);
    const leader = page.lines.find(l =>
        Math.abs(l.y1 - trackY) < 0.2 && Math.abs(l.y2 - trackY) < 0.2 &&
        Math.min(l.x1, l.x2) >= answer.x + answer.w && Math.min(l.x1, l.x2) < answer.x + answer.w + 3);
    assert.ok(leader, 'a dotted leader starts just after the answer, on the track');
    assert.ok(leader.dash.length > 0, 'the leader is dotted');
});
