// =============================================================
// test/topics/dataviz.test.mjs — Data Classification & Visualisation.
//
// Works out every dot-plot answer (mode, range, total, counts) again from the plotted
// values. The other skills of the topic have their own files: data-viz.test.mjs (types of
// data, tally charts, frequency tables, choosing a display) and exam-displays.test.mjs.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, DIFFS, checkStructure } from '../_helpers.mjs';

const TOPIC = 'Data Classification and Visualisation';

test('DataViz: every question is structurally valid', () => {
    for (const diff of DIFFS) {
        let total = 0;
        for (let seed = 1; seed <= 40; seed++) {
            const qs = gen({ topic: TOPIC, difficulty: diff, count: 6, seed });
            total += qs.length;
            for (const q of qs) checkStructure(q, `DataViz/${diff}/seed${seed}`, assert);
        }
        assert.ok(total >= 30, `DataViz/${diff}: only ${total} questions`);
    }
});

test('DataViz: dot-plot answers match the plotted values', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 250; seed++) {
            const qs = gen({ topic: TOPIC, difficulty: diff, count: 8, seed, subOpsFilter: { [TOPIC]: ['dot-plot-read'] } });
            for (const q of qs) {
                const c = q.clue;
                const a = String(q.answer);
                const L = `${diff}/seed${seed}: "${c.slice(0, 70)}…" → ${a}`;
                const dg = q.diagram;
                if (dg?.type === 'dot-plot') {
                    assert.ok(dg.essential, `${L}: dot plot must be essential`);
                    const vals = [];
                    for (const [v, n] of Object.entries(dg.counts)) for (let i = 0; i < n; i++) vals.push(Number(v));
                    if (/How many data values are shown in total/.test(c)) { assert.equal(Number(a), vals.length, L); checked++; continue; }
                    if (/range/.test(c)) { assert.equal(Number(a), Math.max(...vals) - Math.min(...vals), L); checked++; continue; }
                    let m2 = c.match(/equal to \$(-?\d+)\$/);
                    if (m2) { assert.equal(Number(a), vals.filter(v => v === +m2[1]).length, L); checked++; continue; }
                    m2 = c.match(/greater than\* \$(-?\d+)\$/);
                    if (m2) { assert.equal(Number(a), vals.filter(v => v > +m2[1]).length, L); checked++; continue; }
                    if (/mode/.test(c)) {
                        const counts = {};
                        for (const v of vals) counts[v] = (counts[v] || 0) + 1;
                        const maxC = Math.max(...Object.values(counts));
                        const modes = Object.keys(counts).filter(k => counts[k] === maxC).map(Number);
                        assert.equal(modes.length, 1, `${L}: mode not unique`);
                        assert.equal(Number(a), modes[0], L);
                        checked++; continue;
                    }
                }
            }
        }
    }
    assert.ok(checked > 300, `only ${checked} dot-plot questions verified`);
});
