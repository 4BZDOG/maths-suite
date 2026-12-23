// Saved setups (core/savedSetups.js) and the preset picker's DOM-free drawing
// (ui/presetsPanel.js). Storage is a fake object, so this runs under plain Node.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
    SETUPS_KEY, MAX_SETUPS, SETUP_NAME_MAX, sanitiseSelection, sanitiseSetup, sanitiseSetups,
    readSetups, writeSetups, saveSetup, deleteSetup, setupSnapshotFrom, hiddenSubOpsIn,
} from '../core/savedSetups.js';
import { presetSelection, CURRICULUM_PRESETS, findPreset } from '../core/presets.js';
import { renderPresetOptions, renderPresetDetail, renderSetupOptions } from '../ui/presetsPanel.js';
import { restoreInto, snapshotFrom } from '../core/historyCore.js';
import { ALL_SUBTOPICS } from '../generators/mathsQuestionGen.js';

const fakeStorage = (initial = null) => {
    const data = new Map(initial == null ? [] : [[SETUPS_KEY, initial]]);
    return {
        getItem: k => (data.has(k) ? data.get(k) : null),
        setItem: (k, v) => { data.set(k, String(v)); },
        _data: data,
    };
};

const sel = (id = 's4-integers') => presetSelection(findPreset(id));

const entry = (over = {}) => ({
    id: 'abc123', name: 'Year 8 fractions', savedAt: 1000,
    selection: sel('s4-fractions'), ...over,
});

describe('sanitiseSelection', () => {
    test('a valid selection comes back unchanged', () => {
        const s = sel('s5-indices');
        assert.deepEqual(sanitiseSelection(s), { ...s, includePath: false });
    });

    test('an unknown stage is rejected', () => {
        assert.equal(sanitiseSelection({ ...sel(), stage: 'Stage 6' }), null);
        assert.equal(sanitiseSelection(null), null);
        assert.equal(sanitiseSelection('Stage 4'), null);
    });

    test('unknown topics and op keys are dropped, known ones kept', () => {
        const s = sel('s4-integers');
        const out = sanitiseSelection({
            ...s,
            selectedTopics: { ...s.selectedTopics, 'Not a topic': true, Integers: 'yes' },
            selectedSubOps: { Integers: ['add', 'no-such-op'], 'Not a topic': ['x'] },
        });
        assert.ok(!('Not a topic' in out.selectedTopics));
        assert.equal(out.selectedTopics.Integers, undefined, 'a non-boolean topic value is dropped');
        assert.equal(out.selectedTopics.Decimals, s.selectedTopics.Decimals, 'valid topics are kept');
        assert.deepEqual(out.selectedSubOps.Integers, ['add']);
        assert.ok(!('Not a topic' in out.selectedSubOps));
    });

    test('Path is only kept on Stage 5', () => {
        const s = sel('p5-trig-rules');
        assert.equal(sanitiseSelection({ ...s, stage: 'Stage 4', includePath: true }).includePath, false);
        assert.equal(sanitiseSelection({ ...s, includePath: true }).includePath, true);
    });

    test('an outcome code must look like a NESA code', () => {
        const out = sanitiseSelection({ ...sel(), selectedOutcomes: { 'MA4-INT-C-01': true, '<script>': true, 'MA4-INT-C-01x': true } });
        assert.deepEqual(out.selectedOutcomes, { 'MA4-INT-C-01': true });
    });

    test('a non-object sub-op map is rejected rather than repaired', () => {
        assert.equal(sanitiseSelection({ ...sel(), selectedSubOps: ['add'] }), null);
    });
});

describe('sanitiseSetup and sanitiseSetups', () => {
    test('trims and caps the name, and defaults a bad savedAt to 0', () => {
        const out = sanitiseSetup(entry({ name: `  ${'x'.repeat(200)}  `, savedAt: 'soon' }));
        assert.equal(out.name.length, SETUP_NAME_MAX);
        assert.equal(out.savedAt, 0);
    });

    test('drops entries with a blank name, a bad id or a bad selection', () => {
        assert.equal(sanitiseSetup(entry({ name: '   ' })), null);
        assert.equal(sanitiseSetup(entry({ id: '../../etc' })), null);
        assert.equal(sanitiseSetup(entry({ id: '' })), null);
        assert.equal(sanitiseSetup(entry({ selection: { stage: 'Stage 9' } })), null);
        assert.equal(sanitiseSetup(42), null);
    });

    test('drops duplicate ids and a non-array list reads as empty', () => {
        const out = sanitiseSetups([entry(), entry({ name: 'Other' }), entry({ id: 'zz9', name: 'Third' })]);
        assert.deepEqual(out.map(s => s.id).sort(), ['abc123', 'zz9']);
        assert.deepEqual(sanitiseSetups({ not: 'a list' }), []);
    });

    test('keeps the newest MAX_SETUPS, newest first', () => {
        const many = Array.from({ length: MAX_SETUPS + 5 }, (_, i) => entry({ id: `s${i}`, name: `Setup ${i}`, savedAt: i }));
        const out = sanitiseSetups(many);
        assert.equal(out.length, MAX_SETUPS);
        assert.equal(out[0].savedAt, MAX_SETUPS + 4);
        assert.ok(out.every((s, i) => i === 0 || out[i - 1].savedAt >= s.savedAt));
    });
});

describe('saveSetup and deleteSetup', () => {
    test('saves a new name with a fresh id', () => {
        const r = saveSetup([], 'Year 9 trig', setupSnapshotFrom({ ...snapshotState(), selectedTopics: { Trigonometry: true }, stage: 'Stage 5' }), 5000);
        assert.ok(r.setup);
        assert.equal(r.replaced, false);
        assert.equal(r.list.length, 1);
        assert.equal(r.list[0].name, 'Year 9 trig');
        assert.equal(r.list[0].savedAt, 5000);
    });

    test('a name in use again, ignoring case and spaces at the ends, overwrites and keeps the id', () => {
        const first = saveSetup([], 'Algebra', sel('s4-algebra'), 1000);
        const again = saveSetup(first.list, '  algebra ', sel('s4-equations'), 2000);
        assert.equal(again.replaced, true);
        assert.equal(again.list.length, 1);
        assert.equal(again.list[0].id, first.setup.id);
        assert.equal(again.list[0].name, 'algebra');
        assert.deepEqual(again.list[0].selection.selectedTopics, sel('s4-equations').selectedTopics);
    });

    test('a blank name saves nothing', () => {
        const r = saveSetup([], '   ', sel(), 1000);
        assert.equal(r.setup, null);
        assert.deepEqual(r.list, []);
    });

    test('the name is capped at SETUP_NAME_MAX', () => {
        const r = saveSetup([], 'n'.repeat(90), sel(), 1000);
        assert.equal(r.setup.name.length, SETUP_NAME_MAX);
    });

    test('deleteSetup removes only the chosen id', () => {
        const a = saveSetup([], 'A', sel('s4-ratios'), 1000);
        const b = saveSetup(a.list, 'B', sel('s4-algebra'), 2000);
        const left = deleteSetup(b.list, a.setup.id);
        assert.deepEqual(left.map(s => s.name), ['B']);
    });
});

describe('storage', () => {
    test('round-trips through localStorage-style storage under SETUPS_KEY', () => {
        const storage = fakeStorage();
        const { list } = saveSetup([], 'Stats', sel('s5-statistics'), 1000);
        assert.equal(writeSetups(storage, list), true);
        assert.ok(storage._data.has(SETUPS_KEY));
        const back = readSetups(storage);
        assert.equal(back.length, 1);
        assert.deepEqual(back[0].selection, list[0].selection);
    });

    test('corrupt JSON reads as an empty list, and does not throw', () => {
        assert.deepEqual(readSetups(fakeStorage('{not json')), []);
        assert.deepEqual(readSetups(fakeStorage('"a string"')), []);
    });

    test('a missing or blocked storage reads empty and reports a failed write', () => {
        assert.deepEqual(readSetups(null), []);
        assert.deepEqual(readSetups(undefined), []);
        assert.equal(writeSetups(null, []), false);
        const full = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); } };
        assert.equal(writeSetups(full, [entry()]), false);
    });

    test('writes only the checked list, so bad entries never reach storage', () => {
        const storage = fakeStorage();
        writeSetups(storage, [entry(), { id: '!!', name: 'bad' }]);
        const stored = JSON.parse(storage._data.get(SETUPS_KEY));
        assert.equal(stored.length, 1);
        assert.equal(stored[0].id, 'abc123');
    });
});

describe('a saved setup restores like a preset', () => {
    test('applying a saved selection sets the stage, topics and question types it held', () => {
        const { list } = saveSetup([], 'Mine', sel('s5-probability'), 1000);
        const fake = { selectedTopics: {}, selectedSubOps: {}, stage: 'Stage 4', includePath: false, selectedOutcomes: {}, questionsPerSet: 1 };
        restoreInto(fake, { ...list[0].selection, questionsPerSet: 1 });
        assert.equal(fake.stage, 'Stage 5');
        assert.equal(fake.selectedTopics.Probability, true);
        assert.equal(fake.selectedTopics.Algebra, false);
    });

    test('setupSnapshotFrom leaves out pages per difficulty', () => {
        const st = { ...snapshotState(), questionsPerSet: 2 };
        const snap = setupSnapshotFrom(st);
        assert.ok(!('questionsPerSet' in snap));
        assert.equal(snapshotFrom(st).questionsPerSet, 2);
        assert.equal(sanitiseSelection(snap).stage, st.stage);
    });
});

describe('picker drawing (ui/presetsPanel.js)', () => {
    test('renderPresetOptions lists the stage on screen: Stage 4 alone, or Core and Path for Stage 5', () => {
        const groupsOf = html => [...html.matchAll(/<optgroup label="([^"]+)"/g)].map(m => m[1]);
        const s4 = { innerHTML: '' };
        renderPresetOptions(s4, 'Stage 4');
        assert.equal(groupsOf(s4.innerHTML).length, 1);
        const s5 = { innerHTML: '' };
        renderPresetOptions(s5, 'Stage 5');
        assert.equal(groupsOf(s5.innerHTML).length, 2);
        for (const p of CURRICULUM_PRESETS) {
            const html = p.stage === 'Stage 4' ? s4.innerHTML : s5.innerHTML;
            assert.ok(html.includes(`value="${p.id}"`), p.id);
        }
        assert.ok(!s5.innerHTML.includes('value="s4-'), 'no Stage 4 preset in the Stage 5 list');
    });

    test('renderPresetDetail names the topics and, when codes are on, the focus areas', () => {
        const withCodes = { innerHTML: '' };
        renderPresetDetail(withCodes, 's4-integers', { showCodes: true });
        assert.match(withCodes.innerHTML, /Turns on /);
        assert.match(withCodes.innerHTML, /MA4-INT-C-01/);
        const noCodes = { innerHTML: '' };
        renderPresetDetail(noCodes, 's4-integers', { showCodes: false });
        assert.ok(!noCodes.innerHTML.includes('MA4-INT-C-01'));
        assert.ok(!noCodes.innerHTML.includes('preset-areas'));
    });

    test('renderPresetDetail clears for an unknown or missing preset', () => {
        const el = { textContent: 'old', innerHTML: 'old' };
        renderPresetDetail(el, 'nope');
        assert.equal(el.textContent, '');
    });

    test('an empty saved list disables the select and the controls that act on it', () => {
        const select = { innerHTML: '', disabled: false, value: '' };
        const controls = [{ disabled: false }, { disabled: false }];
        renderSetupOptions({ select, controls }, []);
        assert.equal(select.disabled, true);
        assert.ok(controls.every(c => c.disabled));
        assert.match(select.innerHTML, /No saved setups yet/);
    });

    test('a saved list fills the select and shows the chosen setup', () => {
        const select = { innerHTML: '', disabled: true, value: '' };
        const controls = [{ disabled: true }];
        const setups = [entry({ id: 'a1', name: 'One' }), entry({ id: 'b2', name: 'Two' })];
        renderSetupOptions({ select, controls }, setups, 'b2');
        assert.equal(select.disabled, false);
        assert.equal(controls[0].disabled, false);
        assert.match(select.innerHTML, /value="a1">One/);
    });

    test('the preset picker does not invent topics outside the sidebar list', () => {
        for (const p of CURRICULUM_PRESETS) {
            const sel2 = presetSelection(p);
            for (const t of Object.keys(sel2.selectedTopics)) assert.ok(ALL_SUBTOPICS.includes(t));
        }
    });
});

/** A plain state object with the undoable fields, as main.js holds them. */
function snapshotState() {
    return {
        selectedTopics: Object.fromEntries(ALL_SUBTOPICS.map(t => [t, false])),
        selectedSubOps: {},
        stage: 'Stage 4',
        includePath: false,
        selectedOutcomes: {},
        questionsPerSet: 1,
    };
}

describe('hiddenSubOpsIn: ticked types a stage does not offer', () => {
    const stage4 = (selectedSubOps, selectedTopics = { Equations: true }) =>
        ({ stage: 'Stage 4', includePath: false, selectedTopics, selectedSubOps, selectedOutcomes: {} });

    test('a Stage 4 setup holding only Variables on both sides names it as Stage 5 only', () => {
        assert.deepEqual(hiddenSubOpsIn(stage4({ Equations: ['both-sides'] })),
            ['Equations: Variables on both sides (Stage 5 only)']);
    });

    test('a type the stage still offers is not listed, and only the hidden one is', () => {
        assert.deepEqual(hiddenSubOpsIn(stage4({ Equations: ['one-step', 'both-sides'] })),
            ['Equations: Variables on both sides (Stage 5 only)']);
    });

    test('a topic that is not ticked is ignored, and Stage 5 offers both-sides', () => {
        assert.deepEqual(hiddenSubOpsIn(stage4({ Equations: ['both-sides'] }, { Equations: false })), []);
        assert.deepEqual(hiddenSubOpsIn({ ...stage4({ Equations: ['both-sides'] }), stage: 'Stage 5' }), []);
    });

    test('a Path type with Path content off is named as Path only', () => {
        const sel5 = { stage: 'Stage 5', includePath: false, selectedTopics: { Algebra: true },
            selectedSubOps: { Algebra: ['quadratic-solve'] }, selectedOutcomes: {} };
        assert.deepEqual(hiddenSubOpsIn(sel5), ['Algebra: Solve quadratics (Path only)']);
    });
});
