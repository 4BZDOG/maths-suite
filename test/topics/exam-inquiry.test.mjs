// =============================================================
// test/topics/exam-inquiry.test.mjs — verifies the exam-style Statistics options
// 'statistical-inquiry' and 'line-of-best-fit' in generators/exam/inquiry.js.
//
// Numeric answers are recomputed from the clue text (and the scatter data for the
// association question), never trusted from the generator.
//
// Multiple choice: each scenario template is identified by its stem (the first line
// of the clue) and mapped in the tables below to its expected correct option. The
// generator's answer letter must point at exactly that option text, and every
// template must actually be produced at every difficulty.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { EXAM_OPS } from '../../generators/exam/inquiry.js';
import { mulberry32 } from '../../generators/genUtils.js';

const DIFFS = ['Easy', 'Medium', 'Hard'];
const SEEDS = 150;
const INQUIRY = EXAM_OPS.Statistics['statistical-inquiry'].fn;
const LBF = EXAM_OPS.Statistics['line-of-best-fit'].fn;

// ---- helpers --------------------------------------------------------------------
const stemOf = (clue) => clue.split('\n')[0];
function optionsOf(clue) {
    const map = new Map();
    for (const line of clue.split('\n').slice(1)) {
        const m = line.match(/^\(([A-D])\) (.*)$/);
        assert.ok(m, `option line is "(X) text": "${line}"`);
        map.set(m[1], m[2]);
    }
    return map;
}
const shapeOf = (clue) => clue.replace(/\d+(\.\d+)?/g, '#');
const corr = (pts) => {
    const n = pts.length, mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
    let sxy = 0, sxx = 0, syy = 0;
    for (const [x, y] of pts) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; }
    return sxy / Math.sqrt(sxx * syy);
};

// Multiple choice: exactly four distinct options; the answer letter's text is the
// template's expected option. Returns the template id.
function checkMC(q, table) {
    const opts = optionsOf(q.clue);
    assert.equal(opts.size, 4, `four options: "${q.clue}"`);
    assert.ok(q.answerDisplay.length <= 60, `answer display fits the page builder (60): "${q.answerDisplay}"`);
    assert.equal(new Set(opts.values()).size, 4, `options distinct: "${q.clue}"`);
    assert.equal(q.answerDisplay, `(${q.answer}) ${opts.get(q.answer)}`, `answerDisplay matches letter: "${q.clue}"`);
    const stem = stemOf(q.clue);
    const hits = table.filter(t => t.match.test(stem));
    assert.equal(hits.length, 1, `stem matches exactly one template (${hits.length}): "${stem}"`);
    const expected = hits[0].expect(stem, q);
    assert.equal(opts.get(q.answer), expected, `correct option for ${hits[0].id}: "${q.clue}"`);
    assert.ok(typeof q.worked === 'string' && q.worked.length > 0, 'worked line present');
    return hits[0].id;
}

// Numeric: no options; the clue must be one of the known numeric templates.
function checkNumeric(q, numericTable) {
    assert.ok(!/\n\([A-D]\) /.test(q.clue), 'numeric clue has no options');
    const hits = numericTable.filter(t => t.match.test(q.clue));
    assert.equal(hits.length, 1, `numeric clue matches exactly one template (${hits.length}): "${q.clue}"`);
    hits[0].check(q);
    assert.ok(typeof q.worked === 'string' && q.worked.length > 0, 'worked line present');
    return hits[0].id;
}

// Run the option over many seeds at one difficulty: every clue must check out, every
// template must appear, and the stems must use at least six distinct wordings.
function sweep(fn, diff, mcTable, numTable) {
    const ids = new Set(), shapes = new Set(), failures = [];
    for (let s = 1; s <= SEEDS; s++) {
        const q = fn(mulberry32(s * 2654435761 >>> 0), diff, { stage: 'Stage 5' });
        if (!q) { failures.push(`seed ${s}: null`); continue; }
        try {
            ids.add(/\n\([A-D]\) /.test(q.clue) ? checkMC(q, mcTable) : checkNumeric(q, numTable));
        } catch (e) { failures.push(`seed ${s}: ${e.message.split('\n')[0]}`); }
        shapes.add(shapeOf(stemOf(q.clue)));
    }
    assert.equal(failures.length, 0, `${failures.length} failure(s):\n  ${failures.slice(0, 5).join('\n  ')}`);
    const expectIds = [...mcTable, ...numTable].map(t => t.id);
    for (const id of expectIds) assert.ok(ids.has(id), `template "${id}" is produced at ${diff}`);
    assert.ok(shapes.size >= 6, `at least six stem wordings: ${shapes.size}`);
}

// ═════════════════════════════════════════════════════════════════════════════
// statistical-inquiry: multiple-choice templates and their correct options
// ═════════════════════════════════════════════════════════════════════════════
const SURVEY_GOOD = {
    'homework time': 'How many hours of homework do you do each school night?',
    'lunch options': 'Which canteen lunches do you buy each week?',
    'screen time': 'About how many hours of screen time on a school day?',
    'sport on Friday afternoons': 'Which sport do you play on Friday afternoons?',
    'the canteen menu': 'Which meals would you like on the canteen menu?',
    'bike racks': 'How do you usually travel to school?',
    'the school uniform': 'How do you feel about the school uniform policy?',
    'part-time work on weekends': 'How many hours do you work on a typical weekend?',
    exercise: 'How many days a week do you do 30 minutes of exercise?',
    'phones at school': 'Do you bring a mobile phone to school on most days?',
    'the school bus': 'How long does your bus trip to school usually take?',
    excursions: 'How would you rate the excursion you went on this year?',
};
const VARIABLE_TYPE = {
    'the favourite sport of each Year 8 student': 'categorical',
    'the number of pets each student has': 'discrete numerical',
    'the time each student takes to run 100 m, in seconds': 'continuous numerical',
    'the eye colour of each student': 'categorical',
    'the number of books each student read this term': 'discrete numerical',
    'the height of each student, in centimetres': 'continuous numerical',
    'the suburb each student lives in': 'categorical',
    'the mass of each school bag, in kilograms': 'continuous numerical',
    'the number of siblings each student has': 'discrete numerical',
    'the amount of sleep each student gets, in hours': 'continuous numerical',
    'the way each student travels to school': 'categorical',
    'the number of text messages each student sent yesterday': 'discrete numerical',
};
// Sampling method, by the wording of the description (first matching rule).
const METHOD_RULES = [
    [/cards are mixed|computer picks/, 'simple random sampling'],
    [/every \$\d+\$th/, 'systematic sampling'],
    [/proportion/, 'stratified sampling'],
    [/posted on the school website|sign their name/, 'self-selected (voluntary response) sampling'],
];
const BIAS_RULES = [
    [/canteen at lunchtime/, 'only students at the canteen at lunchtime are asked'],
    [/online poll|click an online/, 'only students who choose to respond are included'],
    [/Don't you agree|Wouldn't you say/, 'the question is worded to suggest an answer'],
];
const BIAS_FIX_GOOD = [
    [/bike racks/, 'choose students at random from the full enrolled list'],
    [/sport program/, 'invite a random sample of students from the whole roll'],
    [/library desk/, 'select students at random from every class list'],
    [/bought lunch on Friday/, 'choose a random sample from all students in the school'],
];
const CORR_GOOD = [
    [/pairs of shoes/, 'a third variable, such as year level, may cause both'],
    [/Ice-cream/, 'a third variable, such as hot weather, may cause both'],
    [/more libraries/, 'a third variable, such as city size, may cause both'],
];
// Exactly one rule may match; returns its expected text.
function ruleOf(rules, text) {
    const hit = rules.filter(([re]) => re.test(text));
    assert.equal(hit.length, 1, `exactly one wording rule matches: "${text}"`);
    return hit[0][1];
}

const INQUIRY_MC = {
    Easy: [
        { id: 'population', match: /population for this inquiry\?$/,
            expect: (s) => { const m = s.match(/has \$(\d+)\$ (\w+)\./); return `all ${m[1]} ${m[2]}`; } },
        { id: 'census', match: /What type of data collection is this\?$/,
            expect: (s) => (/^Every one of/.test(s) ? 'a census' : 'a sample') },
        { id: 'survey-question', match: /Which question is the best to ask in a survey\?$/,
            expect: (s) => {
                const topic = s.match(/about (.+?)\. Which/)[1];
                assert.ok(SURVEY_GOOD[topic], `known survey topic "${topic}"`);
                return SURVEY_GOOD[topic];
            } },
        { id: 'variable-type', match: /Which type of variable is this\?$/,
            expect: (s) => {
                const desc = s.match(/records (.+?)\. Which/)[1];
                assert.ok(VARIABLE_TYPE[desc], `known variable "${desc}"`);
                return VARIABLE_TYPE[desc];
            } },
    ],
    Medium: [
        { id: 'sampling-method', match: /Which sampling method is used\?$/,
            expect: (s) => ruleOf(METHOD_RULES, s) },
        { id: 'source-of-bias', match: /What is the main source of bias\?$/,
            expect: (s) => ruleOf(BIAS_RULES, s) },
    ],
    Hard: [
        { id: 'bias-fix', match: /Which change would best reduce bias\?$/,
            expect: (s) => ruleOf(BIAS_FIX_GOOD, s) },
        { id: 'conclusion-reason', match: /Which is the best reason the conclusion is not justified\?$/,
            expect: (s) => (/Year 12/.test(s)
                ? 'the sample is only Year 12, so it is not representative'
                : `the sample of ${s.match(/A survey of \$(\d+)\$ students/)[1]} is too small for the whole school`) },
        { id: 'correlation-criticism', match: /Which is the best criticism of this conclusion\?$/,
            expect: (s) => ruleOf(CORR_GOOD, s) },
    ],
};

// Numeric statistical-inquiry templates: recompute from the clue.
const INQUIRY_NUM = {
    Medium: [
        { id: 'stratified-sector-graph', match: /^The sector graph shows the year groups/,
            check: (q) => {
                const n = Number(q.clue.match(/sample of \$(\d+)\$/)[1]), yr = q.clue.match(/How many (Year \d+) students/)[1];
                assert.equal(q.diagram.parts.reduce((t, p) => t + p.share, 0), 100, 'the percentages add to 100');
                q.diagram.parts.forEach(p => assert.equal(p.s, `${p.share}%`, 'every part is labelled with its share'));
                assert.equal(Number(q.answer), q.diagram.parts.find(p => p.name === yr).share * n / 100);
            } },
        { id: 'stratified-two-strata', match: /in proportion to each year group\. How many Year \d students are in the sample\?$/,
            check: (q) => {
                const m = q.clue.match(/has \$(\d+)\$ Year 7 and \$(\d+)\$ Year 8 students\. A stratified sample of \$(\d+)\$ students/);
                const yr = Number(q.clue.match(/How many Year (\d) students/)[1]);
                const [a, b, n] = [Number(m[1]), Number(m[2]), Number(m[3])];
                const exact = (yr === 7 ? a : b) * n / (a + b);
                assert.ok(Number.isInteger(exact), `stratified share is whole: ${exact}`);
                assert.equal(q.answer, String(exact));
                assert.equal(q.answerDisplay, `$${exact}$ students`);
            } },
    ],
    Hard: [
        { id: 'systematic-sample', match: /systematic sample starts at student/,
            check: (q) => {
                const m = q.clue.match(/numbered \$1\$ to \$(\d+)\$[\s\S]*?starts at student \$(\d+)\$ and takes every \$(\d+)\$th/);
                const [N, s, k] = [Number(m[1]), Number(m[2]), Number(m[3])];
                assert.ok(s >= 1 && s <= k && s <= N, 'start lies in the first interval');
                const count = Math.floor((N - s) / k) + 1;
                const last = s + (count - 1) * k;
                if (/last student chosen/.test(q.clue)) assert.equal(q.answer, String(last));
                else { assert.match(q.clue, /How many students are in the sample\?$/); assert.equal(q.answer, String(count)); }
                assert.ok(last <= N, 'last chosen student is on the list');
            } },
        { id: 'stratified-table', match: /^The table shows the students in a school/,
            check: (q) => {
                const sizes = q.diagram.rows[0].slice(1), n = Number(q.clue.match(/sample of \$(\d+)\$/)[1]), yr = Number(q.clue.match(/How many Year (\d)/)[1]);
                const exact = sizes[yr - 7] * n / sizes.reduce((a, b) => a + b, 0);
                assert.equal(q.answer, String(Math.round(exact)));
                assert.deepEqual(q.diagram.head, ['Year', 7, 8, 9]);
            } },
        { id: 'stratified-three-strata', match: /rounded to the nearest whole number/,
            check: (q) => {
                const m = q.clue.match(/has \$(\d+)\$ Year 7, \$(\d+)\$ Year 8 and \$(\d+)\$ Year 9 students/);
                const sizes = [Number(m[1]), Number(m[2]), Number(m[3])];
                const n = Number(q.clue.match(/(?:sample of|total of) \$(\d+)\$/)[1]);
                const N = sizes[0] + sizes[1] + sizes[2];
                const shares = sizes.map(x => x * n / N);
                shares.forEach(s => assert.ok(Math.abs(s - Math.floor(s) - 0.5) > 1e-9, `no exact half to round: ${s}`));
                const rounded = shares.map(s => Math.round(s));
                assert.equal(rounded.reduce((a, b) => a + b, 0), n, 'rounded shares add to the sample size');
                const yr = Number(q.clue.match(/How many Year (\d) students/)[1]);
                assert.equal(q.answer, String(rounded[yr - 7]));
            } },
    ],
};

for (const diff of DIFFS) {
    test(`statistical-inquiry (${diff}): every answer recomputes from the clue`, () => {
        sweep(INQUIRY, diff, INQUIRY_MC[diff] || [], INQUIRY_NUM[diff] || []);
    });
}

// ═════════════════════════════════════════════════════════════════════════════
// line-of-best-fit
// ═════════════════════════════════════════════════════════════════════════════
// Gradient context: the singular x-unit and the short y-unit used in the correct option.
const XP_TO_GRAD = {
    'hours of study': { xs: 'hour of study', yu: 'marks' },
    'weeks of growth': { xs: 'week of growth', yu: 'cm' },
    'years of age': { xs: 'year of age', yu: 'cm' },
};
const LBF_MC = {
    Easy: [
        { id: 'association', match: /Which best describes the association\?$/,
            // Strength bands from the plotted points: |r| < 0.3 none, 0.3 to 0.75 weak,
            // 0.9 and above strong. A value in the gap (0.75 to 0.9) would be ambiguous.
            expect: (s, q) => {
                const r = corr(q.diagram.pts), a = Math.abs(r);
                assert.ok(a < 0.75 || a >= 0.9, `|r| = ${a.toFixed(3)} is not in the ambiguous gap`);
                if (a < 0.3) return 'no association';
                return `${a >= 0.9 ? 'strong' : 'weak'} ${r > 0 ? 'positive' : 'negative'} association`;
            } },
        { id: 'independent-variable', match: /Which is the independent variable\?$/,
            expect: (s) => s.match(/compares (.+?) with /)[1] },
        { id: 'dependent-variable', match: /Which is the dependent variable\?$/,
            expect: (s) => s.match(/ with (.+?)\. Which/)[1] },
    ],
    Medium: [
        { id: 'interpolation-or-extrapolation', match: /(type of prediction is this|interpolation or an extrapolation)\?$/,
            expect: (s) => {
                const [lo, hi] = s.match(/between \$(\d+)\$ and \$(\d+)\$/).slice(1).map(Number);
                const x = Number(s.match(/at \$x = (\d+)\$/)[1]);
                return x >= lo && x <= hi ? 'interpolation' : 'extrapolation';
            } },
    ],
    Hard: [
        { id: 'extrapolation-reliability', match: /(unreliable|caution)\?$/,
            expect: (s) => {
                const hi = Number(s.match(/between \$\d+\$ and \$(\d+)\$/)[1]);
                const xp = Number(s.match(/at \$x = (\d+)\$/)[1]);
                assert.ok(xp > hi, 'predicted x lies beyond the data');
                return `x = ${xp} is outside the data, so the trend may not hold`;
            } },
        { id: 'gradient-in-context', match: /[Ww]hat does the gradient (tell us|mean)\?$/,
            expect: (s) => {
                const m = s.match(/y = ([\d.]+)x/)[1];
                const xp = s.match(/where \$x\$ is ([^,]+?) and/)[1];
                assert.ok(XP_TO_GRAD[xp], `known x context "${xp}"`);
                return `each extra ${XP_TO_GRAD[xp].xs} adds about ${m} ${XP_TO_GRAD[xp].yu}`;
            } },
    ],
};
const LBF_NUM = {
    Medium: [
        { id: 'predict-from-line', match: /\$y\$ when \$x = \d+\$\.$/,
            check: (q) => {
                const [m, c] = q.clue.match(/y = (\d+)x \+ (\d+)\$/).slice(1).map(Number);
                const [lo, hi] = q.clue.match(/between \$(\d+)\$ and \$(\d+)\$/).slice(1).map(Number);
                const x = Number(q.clue.match(/when \$x = (\d+)\$/)[1]);
                assert.ok(x >= lo && x <= hi, 'prediction is inside the data range');
                assert.equal(q.answer, String(m * x + c));
                assert.equal(q.answerDisplay, `$${m * x + c}$`);
            } },
    ],
    Hard: [
        { id: 'line-through-two-points', match: /\$\(\d+, \d+\)\$ and \$\(\d+, \d+\)\$/,
            check: (q) => {
                const [x1, y1, x2, y2] = q.clue.match(/\$\((\d+), (\d+)\)\$ and \$\((\d+), (\d+)\)\$/).slice(1).map(Number);
                const xp = Number(q.clue.match(/when \$x = (\d+)\$/)[1]);
                assert.notEqual(x1, x2, 'two distinct x-values');
                const m = (y2 - y1) / (x2 - x1);
                assert.ok(Number.isInteger(m), `gradient is whole: ${m}`);
                const c = y1 - m * x1;
                assert.equal(q.answer, String(m * xp + c));
            } },
    ],
};

for (const diff of DIFFS) {
    test(`line-of-best-fit (${diff}): every answer recomputes from the clue and the data`, () => {
        sweep(LBF, diff, LBF_MC[diff] || [], LBF_NUM[diff] || []);
    });
}

test('line-of-best-fit: association diagrams are essential, in range and show the stated direction', () => {
    for (let s = 1; s <= SEEDS; s++) {
        const q = LBF(mulberry32(s * 2654435761 >>> 0), 'Easy', { stage: 'Stage 5' });
        if (!/Which best describes the association/.test(q.clue)) continue;
        assert.equal(q.diagram.type, 'scatter');
        assert.equal(q.diagram.essential, true, 'association needs the plot');
        for (const [x, y] of q.diagram.pts) {
            assert.ok(x >= 0 && x <= q.diagram.xMax, `x in range: ${x}`);
            assert.ok(y >= 0 && y <= q.diagram.yMax, `y in range: ${y}`);
        }
    }
});

test('line-of-best-fit: clue stems stay within 200 characters', () => {
    const long = [];
    for (const diff of DIFFS) {
        for (let s = 1; s <= SEEDS; s++) {
            const q = LBF(mulberry32(s * 2654435761 >>> 0), diff, { stage: 'Stage 5' });
            if (stemOf(q.clue).length > 200) long.push(stemOf(q.clue));
        }
    }
    assert.equal(long.length, 0, `long stems: ${long.slice(0, 2).join(' | ')}`);
});

// ═════════════════════════════════════════════════════════════════════════════
// Dispatch: the options run through generateMathsQuestions and fill a page.
// ═════════════════════════════════════════════════════════════════════════════
for (const [key, label] of [['statistical-inquiry', 'Path'], ['line-of-best-fit', 'Core']]) {
    for (const diff of DIFFS) {
        test(`Statistics ${key} (${diff}, ${label}): a full page is produced with worked lines`, () => {
            const realError = console.error;
            console.error = () => {};
            try {
                for (const seed of [11, 4242, 987654]) {
                    const qs = generateMathsQuestions({ subTopic: 'Statistics', subOpsFilter: { Statistics: [key] },
                        difficulty: diff, count: 12, seed, stage: 'Stage 5', includePath: true });
                    assert.ok(qs.length >= 10, `${key} ${diff} seed ${seed}: ${qs.length} of 12`);
                    for (const q of qs) assert.ok(q.worked, `worked line on ${key}`);
                }
            } finally {
                console.error = realError;
            }
        });
    }
}

test('statistical-inquiry: year groups in one school are of a similar size', () => {
    let checked = 0;
    for (const diff of ['Medium', 'Hard']) for (let seed = 1; seed <= 600; seed++) {
        const q = INQUIRY(mulberry32(seed), diff, { stage: 'Stage 5' });
        if (!/in proportion|for each year group/.test(q?.clue) || /Which/.test(q.clue)) continue;
        const sizes = q.diagram?.parts?.map(p => p.share) ?? q.diagram?.rows?.[0].slice(1) ?? [...q.clue.matchAll(/\$(\d+)\$ (?:in )?(?:are in )?Year \d/g)].map(m => Number(m[1]));
        assert.ok(sizes.length >= 2, `cannot read the year groups: ${q.clue}`);
        assert.ok(Math.max(...sizes) <= 5 * Math.min(...sizes), `${sizes}: ${q.clue}`);
        if (!q.diagram?.parts) assert.ok(Math.min(...sizes) >= 40 && Math.max(...sizes) <= 2 * Math.min(...sizes), `${sizes}: ${q.clue}`);
        checked++;
    }
    assert.ok(checked > 150, `only ${checked} checked`);
});
