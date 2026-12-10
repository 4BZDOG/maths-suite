// test/acara.test.mjs — ACARA v9.0 codes (core/acara.js) and their mapping to
// the NESA focus-area codes (core/outcomes.js). The descriptor counts and the
// opening words were checked against the QCAA v9.0 sequence; these tests pin
// the structure and the corrections made to the first draft of the mapping.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AC_DESCRIPTORS, NESA_TO_AC, acCodesFor, acLabelFor, acTitleFor } from '../core/acara.js';
import { STAGE_OUTCOMES } from '../core/outcomes.js';

const NESA_CODES = Object.values(STAGE_OUTCOMES).flatMap(st => st.outcomes.map(o => o.code));
const STRAND = { N: 'Number', A: 'Algebra', M: 'Measurement', SP: 'Space', ST: 'Statistics', P: 'Probability' };

test('every NESA outcome in both stages has an entry in the mapping', () => {
    for (const code of new Set(NESA_CODES)) {
        assert.ok(Object.hasOwn(NESA_TO_AC, code), `${code} missing from NESA_TO_AC`);
    }
});

test('the mapping has no entries for codes NESA does not define', () => {
    for (const code of Object.keys(NESA_TO_AC)) {
        assert.ok(NESA_CODES.includes(code), `${code} is not a NESA outcome code`);
    }
});

test('the 101 ACARA v9.0 descriptors split 30 / 27 / 23 / 21 across Years 7–10', () => {
    const byYear = {};
    for (const d of Object.values(AC_DESCRIPTORS)) byYear[d.year] = (byYear[d.year] || 0) + 1;
    assert.equal(Object.keys(AC_DESCRIPTORS).length, 101);
    assert.deepEqual(byYear, { 7: 30, 8: 27, 9: 23, 10: 21 });
});

test('each descriptor code agrees with its year and strand', () => {
    for (const [code, d] of Object.entries(AC_DESCRIPTORS)) {
        const m = /^AC9M(\d+)(SP|ST|N|A|M|P)(\d{2})$/.exec(code);
        assert.ok(m, `${code} is not an AC9M code`);
        assert.equal(Number(m[1]), d.year, `${code} year`);
        assert.equal(STRAND[m[2]], d.strand, `${code} strand`);
        assert.ok(d.text.length > 20, `${code} has descriptor text`);
    }
});

test('every mapped ACARA code is a real descriptor, with no repeats in a list', () => {
    for (const [nesa, codes] of Object.entries(NESA_TO_AC)) {
        assert.equal(new Set(codes).size, codes.length, `${nesa} repeats a code`);
        for (const c of codes) assert.ok(Object.hasOwn(AC_DESCRIPTORS, c), `${nesa} → ${c} is not a descriptor`);
    }
});

test('Stage 4 maps to Year 7–8 codes, with the one documented Year 9 cross-reference', () => {
    const stage4 = NESA_CODES.filter(c => c.startsWith('MA4') || c === 'MAO-WM-01');
    for (const c of stage4) {
        for (const ac of NESA_TO_AC[c]) {
            const year = AC_DESCRIPTORS[ac].year;
            if (ac === 'AC9M9M01') assert.equal(c, 'MA4-VOL-C-01', 'AC9M9M01 is only mapped for cylinders in volume');
            else assert.ok(year === 7 || year === 8, `${c} → ${ac} is Year ${year}`);
        }
    }
});

test('Stage 5 codes come from Years 8–10, with the documented Year 7 cross-reference', () => {
    for (const c of NESA_CODES.filter(c => c.startsWith('MA5'))) {
        for (const ac of NESA_TO_AC[c]) {
            // Financial modelling in Year 7 is the one Year 7 link (AC9M7N09, financial contexts).
            if (ac === 'AC9M7N09') assert.equal(c, 'MA5-FIN-C-01', 'AC9M7N09 is only mapped for financial maths');
            else assert.ok([8, 9, 10].includes(AC_DESCRIPTORS[ac].year), `${c} → ${ac}`);
        }
    }
});

test('MAO-WM-01 is uncoded: v9.0 removed the proficiency strands', () => {
    assert.deepEqual(acCodesFor('MAO-WM-01'), []);
});

test('the Stage 4 corrections are in place', () => {
    const frc = NESA_TO_AC['MA4-FRC-C-01'];
    assert.ok(!frc.includes('AC9M8N01'), 'irrational numbers moved from FRC to IND');
    assert.ok(!frc.includes('AC9M7N03'), 'natural-number expanded notation is not FRC');
    assert.ok(NESA_TO_AC['MA4-IND-C-01'].includes('AC9M8N01'));
    assert.ok(NESA_TO_AC['MA4-ALG-C-01'].includes('AC9M7A06'), 'formula manipulation moved to ALG');
    assert.ok(!NESA_TO_AC['MA4-LIN-C-01'].includes('AC9M7A06'));
    assert.ok(!NESA_TO_AC['MA4-LIN-C-01'].includes('AC9M7SP03'), 'transformations have no NESA Stage 4 outcome');
    assert.ok(!NESA_TO_AC['MA4-GEO-C-01'].includes('AC9M7SP01'));
    assert.deepEqual(NESA_TO_AC['MA4-DAT-C-01'], ['AC9M7ST02']);
    assert.ok(!NESA_TO_AC['MA4-DAT-C-02'].includes('AC9M8ST03'), 'sampling variation is beyond Stage 4');
    assert.ok(!NESA_TO_AC['MA4-DAT-C-02'].includes('AC9M8ST04'), 'inference is beyond Stage 4');
});

test('the Stage 5 corrections are in place', () => {
    assert.ok(!NESA_TO_AC['MA5-RAT-P-01'].includes('AC9M10A05'));
    assert.ok(!NESA_TO_AC['MA5-RAT-P-02'].includes('AC9M7A04'), 'AC9M7A04 is a Year 7 descriptor');
});

test('Stage 5 Path codes with no coded ACARA equivalent are empty, not guessed', () => {
    assert.deepEqual(NESA_TO_AC['MA5-POL-P-01'], []);
    assert.deepEqual(NESA_TO_AC['MA5-TRG-P-02'], []);
});

test('ACARA codes with no NESA equivalent are exactly the documented set', () => {
    const used = new Set(Object.values(NESA_TO_AC).flat());
    const unmapped = Object.keys(AC_DESCRIPTORS).filter(c => !used.has(c)).sort();
    // Sorted as strings, so AC9M10SP03 sorts first.
    assert.deepEqual(unmapped, [
        'AC9M10SP03', 'AC9M7N03', 'AC9M7SP01', 'AC9M7SP03', 'AC9M7SP04', 'AC9M7ST03', 'AC9M8M04',
        'AC9M8SP03', 'AC9M8SP04', 'AC9M8ST01', 'AC9M8ST03', 'AC9M8ST04', 'AC9M9SP03',
    ]);
});

test('label and hover text for a focus area', () => {
    assert.equal(acLabelFor(['AC9M7N07', 'AC9M8N04']), 'AC9M7N07 AC9M8N04');
    const title = acTitleFor(['AC9M7N07']);
    assert.ok(title.startsWith('AC9M7N07: compare, order and solve problems'));
});
