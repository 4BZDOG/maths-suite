// Year 12 Standard: every sub-topic has at least six kinds of question at each level (the plan asks for six or seven).
// SHORT lists the sub-topics that still have fewer. Take one off the list when its kinds are added, so the list only shrinks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    BIVARIATE_1, BIVARIATE_2, ALGEBRA_1, LINEAR_2, CURVES_2, RATIOS_1, RATIOS_2, RATES_1, RATES_2, FLOW_2, CRITICAL_2,
    INVEST_1, INVEST_2, LOANS_1, LOANS_2, ANNUITIES_2, TRIANGLES_1, TRIG_2, CHANCE_1, CHANCE_2, NORMAL_2,
} from '../../generators/topics/senior/year12.js';
import * as YEAR_12 from '../../generators/topics/senior/year12.js';
import { isPrintableAnswer } from '../../generators/engine/postprocess.js';

const TABLES = {
    BIVARIATE_1, BIVARIATE_2, ALGEBRA_1, LINEAR_2, CURVES_2, RATIOS_1, RATIOS_2, RATES_1, RATES_2, FLOW_2, CRITICAL_2,
    INVEST_1, INVEST_2, LOANS_1, LOANS_2, ANNUITIES_2, TRIANGLES_1, TRIG_2, CHANCE_1, CHANCE_2, NORMAL_2,
};
const LEVELS = ['Easy', 'Medium', 'Hard'];
const MIN = 6;

const SHORT = new Set([]);

const short = new Map();
for (const [name, table] of Object.entries(TABLES)) {
    for (const [op, levels] of Object.entries(table)) {
        const low = LEVELS.filter(d => levels[d].length < MIN);
        if (low.length) short.set(`${name}.${op}`, low.map(d => `${levels[d].length} ${d}`).join(', '));
    }
}

test('every Year 12 Standard sub-topic has at least six kinds at each level, unless it is on the short list', () => {
    for (const [key, detail] of short) assert.ok(SHORT.has(key), `${key} has ${detail} kinds`);
});

test('a sub-topic on the short list still has fewer than six kinds at some level, so take it off once fixed', () => {
    for (const key of SHORT) assert.ok(short.has(key), `${key} has six kinds at every level: remove it from SHORT`);
});

test('the answer of every Year 12 kind is short enough to print, so none is left out of the sheets', () => {
    const mulberry = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const kinds = new Set(Object.values(YEAR_12).flatMap(t => (t.Hard ? [t] : Object.values(t))).flatMap(t => LEVELS.flatMap(d => t[d])));
    for (const kind of kinds) {
        for (const seed of [1, 2, 3]) {
            const rng = mulberry(seed);
            let q = null;
            for (let i = 0; i < 300 && !q; i++) q = kind(rng);
            if (q) assert.ok(isPrintableAnswer(String(q.answer), String(q.answerDisplay), true), `${kind.name}: ${q.answerDisplay}`);
        }
    }
});
