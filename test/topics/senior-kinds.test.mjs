// Year 12 Standard: every sub-topic has at least six kinds of question at each level (the plan asks for six or seven).
// SHORT lists the sub-topics that still have fewer. Take one off the list when its kinds are added, so the list only shrinks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BIVARIATE_1, BIVARIATE_2 } from '../../generators/topics/senior/std12Bivariate.js';
import { ALGEBRA_1, LINEAR_2 } from '../../generators/topics/senior/std12Algebra.js';
import { CURVES_2 } from '../../generators/topics/senior/std12Curves.js';
import { RATIOS_1, RATIOS_2 } from '../../generators/topics/senior/std12Ratios.js';
import { RATES_1, RATES_2 } from '../../generators/topics/senior/std12Rates.js';
import { FLOW_2 } from '../../generators/topics/senior/std12Flow.js';
import { CRITICAL_2 } from '../../generators/topics/senior/std12Critical.js';
import { INVEST_1, INVEST_2 } from '../../generators/topics/senior/std12Invest.js';
import { LOANS_1, LOANS_2 } from '../../generators/topics/senior/std12Loans.js';
import { ANNUITIES_2 } from '../../generators/topics/senior/std12Annuities.js';
import { TRIANGLES_1 } from '../../generators/topics/senior/std12Triangles.js';
import { TRIG_2 } from '../../generators/topics/senior/std12Trig.js';
import { CHANCE_1, CHANCE_2 } from '../../generators/topics/senior/std12Chance.js';
import { NORMAL_2 } from '../../generators/topics/senior/std12Normal.js';

const TABLES = {
    BIVARIATE_1, BIVARIATE_2, ALGEBRA_1, LINEAR_2, CURVES_2, RATIOS_1, RATIOS_2, RATES_1, RATES_2, FLOW_2, CRITICAL_2,
    INVEST_1, INVEST_2, LOANS_1, LOANS_2, ANNUITIES_2, TRIANGLES_1, TRIG_2, CHANCE_1, CHANCE_2, NORMAL_2,
};
const LEVELS = ['Easy', 'Medium', 'Hard'];
const MIN = 6;

const SHORT = new Set([
    'BIVARIATE_1.variables', 'BIVARIATE_1.scatter', 'BIVARIATE_1.fit', 'ALGEBRA_1.simultaneous',
    'INVEST_1.simple', 'INVEST_1.compound', 'INVEST_1.compare',
    'BIVARIATE_2.pearson', 'BIVARIATE_2.regression', 'FLOW_2.maximum', 'FLOW_2.capacity', 'CRITICAL_2.project', 'CRITICAL_2.starts',
    'CRITICAL_2.critical', 'INVEST_2.shares', 'ANNUITIES_2.model', 'ANNUITIES_2.factors',
    'ANNUITIES_2.decide', 'TRIG_2.sine', 'TRIG_2.cosine', 'TRIG_2.area', 'TRIG_2.bearings',
]);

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
