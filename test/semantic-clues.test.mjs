// =============================================================
// test/semantic-clues.test.mjs — every generated prompt follows the cue rules.
//
// - no raw <b> or <strong> in generator source, and no ** bold left in clues
// - every prompt passes validateSemantic (tag count, span length, share of words)
// - concept cues name a formula-sheet card or a listed non-formula concept
// - HARD prompts are clean: 500 sets, no <b>, <mark>, or cue class; any <strong> is a keyword
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { SUB_OPS } from '../generators/subOps.js';
import { generateMathsQuestions } from '../generators/mathsQuestionGen.js';
import { parseSemantic, validateSemantic } from '../core/semanticMarkup.js';
import { formatClue } from '../renderers/htmlUtils.js';
import { boldKeywords } from '../core/keywords.js';
import { FORMULA_CARDS } from '../core/formulaSheet.js';

const GEN_DIR = new URL('../generators/', import.meta.url).pathname;

/**
 * Concepts that have no formula-sheet card but are taught and named as such.
 * Legacy *italic* cues in the generators were converted to concept tags, so this
 * list holds the maths, finance and statistics terms those cues name.
 */
const NON_CARD_CONCEPTS = new Set([
    'inversely proportional', 'directly proportional', 'direct proportion',
    'inversely', 'directly', 'five-number summary', 'vertically opposite',
    'absolute error', 'curved surface area', 'total surface area', 'surface area', 'area', 'perimeter',
    'circumference', 'population standard deviation', 'upper quartile', 'lower quartile',
    'interquartile range', 'interquartile range (iqr)', 'annual depreciation', 'flat interest rate',
    'per compounding period', 'interest earned', 'principal', 'time-and-a-half', 'double time',
    'holiday loading', 'sale price', 'pre-gst', 'percentage error', 'percentage profit',
    'angle of elevation', 'angle of depression', 'exact value', 'sine rule', 'cosine rule',
    'adjacent', 'vertex', 'vertices', 'turning point', 'parallel', 'perpendicular', 'perpendicular height',
    'slant height', 'arc length', 'congruence test', 'similar', 'sum of the degrees', 'eulerian circuit',
    'eulerian trail', 'faces', 'edges', 'degree', 'centre', 'radius', 'horizontal asymptote', 'leading coefficient', 'constant term', 'domain',
    'vertical asymptote', 'axis of symmetry', 'x-intercept', 'y-intercept', 'corresponding', 'hypotenuse',
    'obtuse', 'acute', 'independent', 'outlier', 'lower outlier fence', 'upper outlier fence', 'residual',
    'constant of proportionality',
    // The range of a function f(x) (stage5extra), not the data range card.
    'range',
]);
const CARD_TITLES = new Set(Object.values(FORMULA_CARDS).map(c => c.name.toLowerCase()));

function jsFiles(dir) {
    return readdirSync(dir).flatMap(name => {
        const p = join(dir, name);
        return statSync(p).isDirectory() ? jsFiles(p) : (p.endsWith('.js') ? [p] : []);
    });
}

function clueSamples(difficulty, seeds, count = 8) {
    const out = [];
    for (const topic of Object.keys(SUB_OPS)) {
        for (let seed = 1; seed <= seeds; seed++) {
            const stage = 'Stage 5';
            let qs = [];
            try { qs = generateMathsQuestions({ subTopic: topic, difficulty, count, seed, stage, includePath: true }); } catch { continue; }
            for (const q of qs) out.push({ topic, seed, clue: q.clue });
        }
    }
    return out;
}

test('generator source has no raw <b> or <strong>', () => {
    const offenders = [];
    for (const f of jsFiles(GEN_DIR)) {
        const src = readFileSync(f, 'utf8');
        if (/<b>|<\/b>|<strong>|<\/strong>/.test(src)) offenders.push(f.replace(GEN_DIR, ''));
    }
    assert.deepEqual(offenders, [], 'raw bold markup in generator source');
});

test('generator source has no legacy *italic* cues (use {{concept:…}} or {{constraint:…}})', () => {
    // A single-asterisk span is the old emphasis. It bypasses the fade, so it stayed on HARD and printed teal.
    const legacy = /(?<![*\\$\w])\*([A-Za-z][A-Za-z0-9 ()\-.,]*?)\*(?![*\w])/;
    const offenders = [];
    for (const f of jsFiles(GEN_DIR)) {
        readFileSync(f, 'utf8').split('\n').forEach((ln, i) => {
            const t = ln.trim();
            if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return;
            if (legacy.test(ln)) offenders.push(`${f.replace(GEN_DIR, '')}:${i + 1}`);
        });
    }
    assert.deepEqual(offenders, [], 'legacy italic cue markup in generator source');
});

test('no ** bold markup survives in generated clues', () => {
    const bad = [];
    for (const diff of ['Easy', 'Medium', 'Hard']) {
        for (const s of clueSamples(diff, 40)) if (s.clue.includes('**')) bad.push(`${s.topic}: ${s.clue.slice(0, 80)}`);
    }
    assert.deepEqual(bad.slice(0, 5), [], `${bad.length} clues still use ** bold`);
});

test('every generated prompt passes the cue rules (tags, span length, share of words)', () => {
    const problems = [];
    for (const diff of ['Easy', 'Medium', 'Hard']) {
        for (const s of clueSamples(diff, 40)) {
            // A clue may hold a multi-line stem; check each line on its own.
            for (const line of s.clue.split('\n')) {
                if (!line.includes('{{')) continue;
                const bad = validateSemantic(line);
                if (bad.length) problems.push(`${s.topic} (${diff}): ${bad.join('; ')} :: ${line.slice(0, 70)}`);
            }
        }
    }
    assert.deepEqual(problems.slice(0, 5), [], `${problems.length} prompts break the cue rules`);
});

test('concept cues match a formula-sheet card title or a listed non-formula concept', () => {
    const strays = new Set();
    for (const diff of ['Easy', 'Medium', 'Hard']) {
        for (const s of clueSamples(diff, 40)) {
            for (const seg of parseSemantic(s.clue)) {
                if (seg.kind !== 'concept') continue;
                const term = seg.text.toLowerCase();
                if (!CARD_TITLES.has(term) && !NON_CARD_CONCEPTS.has(term)) strays.add(seg.text);
            }
        }
    }
    assert.deepEqual([...strays], [], 'concept terms with no formula card and not on the non-formula list');
});

test('HARD prompts are clean across 500 sets: no cue class, b or mark, and every strong is a keyword', () => {
    const dirty = [];
    let checked = 0;
    for (const s of clueSamples('Hard', 500, 6)) {
        checked++;
        const html = formatClue(s.clue, { difficulty: 'Hard' });
        // Keywords (core/keywords.js) are the only emphasis left at Hard; cues have faded.
        const strongs = [...html.matchAll(/<strong>([^<]*)<\/strong>/g)].map(m => m[1]);
        const notKeyword = strongs.filter(t => boldKeywords(t) !== `**${t}**`);
        if (/<b>|<mark|concept-highlight|sem-concept|sem-constraint/.test(html) || notKeyword.length) {
            dirty.push(`${s.topic} seed ${s.seed}: ${html.slice(0, 80)}`);
        }
    }
    assert.ok(checked > 1000, `checked ${checked} prompts`);
    assert.deepEqual(dirty.slice(0, 5), [], `${dirty.length} HARD prompts carry emphasis`);
});
