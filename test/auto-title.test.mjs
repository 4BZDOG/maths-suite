/**
 * Automatic title and subtitle (core/autoTitle.js): friendly names for every
 * topic and sub-op, the title and subtitle rules, and when a field counts as
 * automatic.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { SUB_OPS } from '../generators/subOps.js';
import {
    DEFAULT_TITLE, TOPIC_NAMES, SUB_OP_NAMES, LEGACY_TITLE, LEGACY_SUBTITLE,
    friendlyTopicName, friendlySubOpName, autoTitle, autoSubtitle, stageSubtitle, isAutomatic,
} from '../core/autoTitle.js';

const SYMBOLS = /[&\/=+×÷−%²³½]/;

test('every topic has its own friendly name, with no symbols', () => {
    for (const topic of Object.keys(SUB_OPS)) {
        assert.ok(topic in TOPIC_NAMES, `no friendly name for topic "${topic}"`);
        const name = friendlyTopicName(topic);
        assert.ok(name.length > 0, `empty name for "${topic}"`);
        assert.doesNotMatch(name, SYMBOLS, `"${topic}" → "${name}"`);
    }
});

test('every sub-op label reads as a friendly name', () => {
    for (const [topic, ops] of Object.entries(SUB_OPS)) {
        for (const op of ops) {
            const name = friendlySubOpName(op.label);
            assert.ok(name.length > 0, `empty name for "${op.label}" (${topic})`);
            assert.doesNotMatch(name, SYMBOLS, `"${op.label}" → "${name}" (${topic})`);
        }
    }
});

test('overrides are only used for labels that exist', () => {
    const labels = new Set(Object.values(SUB_OPS).flat().map(op => op.label));
    for (const label of Object.keys(SUB_OP_NAMES)) {
        assert.ok(labels.has(label), `stale override "${label}"`);
    }
});

test('the generic cleanup removes symbols and slashes', () => {
    assert.equal(friendlySubOpName('Add (+)'), 'Add');
    assert.equal(friendlySubOpName('Subtract (−)'), 'Subtract');
    assert.equal(friendlySubOpName('Multiply (×)'), 'Multiply');
    assert.equal(friendlySubOpName('Divide (÷)'), 'Divide');
    assert.equal(friendlySubOpName('Add / Subtract'), 'Add and subtract');
    assert.equal(friendlySubOpName('Mode / Range'), 'Mode and range');
    assert.equal(friendlySubOpName('Frequency tables & histograms'), 'Frequency tables and histograms');
});

test('title: no topics falls back to the default', () => {
    assert.equal(autoTitle([]), DEFAULT_TITLE);
    assert.equal(DEFAULT_TITLE, 'Maths quiz');
});

test('title: one to three topics are listed, the first capitalised', () => {
    assert.equal(autoTitle(['Fractions']), 'Fractions');
    assert.equal(autoTitle(['Fractions', 'Decimals']), 'Fractions, decimals');
    assert.equal(autoTitle(['Ratios & Rates', 'Algebra', 'Statistics']), 'Ratios and rates, algebra, statistics');
});

test('title: more than three topics reads as mixed practice', () => {
    assert.equal(autoTitle(['Fractions', 'Decimals', 'Algebra', 'Geometry']), 'Mixed practice');
});

test('subtitle: stage only when no skills are ticked', () => {
    assert.equal(autoSubtitle({ stage: 'Stage 4' }), 'Stage 4');
});

test('subtitle: ticked skills, de-duplicated and lowercased after the stage', () => {
    const subOpLabels = ['Add (+)', 'Subtract (−)', 'Add (+)'];
    assert.equal(autoSubtitle({ stage: 'Stage 4', subOpLabels }), 'Stage 4 · add, subtract');
});

test('subtitle: keeps proper nouns and acronyms capitalised', () => {
    assert.equal(
        autoSubtitle({ stage: 'Stage 5', subOpLabels: ['Pythagoras', 'BODMAS'] }),
        'Stage 5 · Pythagoras, BODMAS',
    );
});

test('subtitle: more than three skills reads as mixed skills', () => {
    const subOpLabels = ['Add (+)', 'Subtract (−)', 'Multiply (×)', 'Divide (÷)'];
    assert.equal(autoSubtitle({ stage: 'Stage 4', subOpLabels }), 'Stage 4 · Mixed skills');
});

test('subtitle: Path is named only when a Path question is on the sheet', () => {
    // Path questions alone: the stage says Path.
    assert.equal(stageSubtitle({ stage: 'Stage 5', hasPath: true, hasCore: false }), 'Stage 5 Path');
    // Path and Core questions together: the stage says Core + Path.
    assert.equal(stageSubtitle({ stage: 'Stage 5', hasPath: true, hasCore: true }), 'Stage 5 Core + Path');
    // No Path question on the sheet (the Path switch alone does not count): plain stage.
    assert.equal(stageSubtitle({ stage: 'Stage 5', hasPath: false, hasCore: true }), 'Stage 5');
    assert.equal(autoSubtitle({ stage: 'Stage 5', subOpLabels: ['Pythagoras'], hasPath: true, hasCore: true }), 'Stage 5 Core + Path · Pythagoras');
    assert.equal(autoSubtitle({ stage: 'Stage 5', subOpLabels: ['Pythagoras'], hasPath: false }), 'Stage 5 · Pythagoras');
});

test('automatic: blank, legacy defaults, or the last automatic value', () => {
    assert.equal(isAutomatic('', 'Fractions', LEGACY_TITLE), true);
    assert.equal(isAutomatic('Maths Quiz', '', LEGACY_TITLE), true);
    assert.equal(isAutomatic('Stage 4 Review', undefined, LEGACY_SUBTITLE), true);
    assert.equal(isAutomatic('Stage 5 review', '', LEGACY_SUBTITLE), true);
    assert.equal(isAutomatic('Fractions', 'Fractions', LEGACY_TITLE), true);
});

test('not automatic: anything the teacher typed', () => {
    assert.equal(isAutomatic('My Year 8 quiz', 'Fractions', LEGACY_TITLE), false);
    assert.equal(isAutomatic('Week 3 homework', undefined, LEGACY_SUBTITLE), false);
});

test('subtitle: a Stage 4 review selection names the review, not the Stage 5 it prints under', () => {
    const subOpLabels = ['Pythagoras', 'Add (+)', 'Subtract (−)', 'Multiply (×)'];
    assert.equal(
        autoSubtitle({ stage: 'Stage 5', subOpLabels, reviewOnly: true }),
        'Stage 4 review · Mixed skills',
    );
    assert.equal(autoSubtitle({ stage: 'Stage 5', subOpLabels: ['Add (+)'], reviewOnly: true }), 'Stage 4 review · add');
    // Mixed in with Stage 5 skills: the stage is Stage 5 and stays so.
    assert.equal(autoSubtitle({ stage: 'Stage 5', subOpLabels: ['Pythagoras'] }), 'Stage 5 · Pythagoras');
});
