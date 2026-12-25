// generators/exam/inquiry.js — exam-style Statistics variants (see ./index.js).
//   statistical-inquiry  Sampling and bias (MA5-DAT-P-01, Path). Easy: population, census or
//                        sample, a neutral survey question, variable type. Medium: the sampling
//                        method from a description, the source of bias, stratified sizes.
//                        Hard: the best fix for bias, whether a conclusion is justified,
//                        correlation and cause, systematic samples, three strata with rounding.
//   line-of-best-fit     Bivariate data (MA5-DAT-C-02). Easy: association and variable roles.
//                        Medium: predictions from y = mx + c, interpolation or extrapolation.
//                        Hard: a line through two points, reliability of extrapolation and the
//                        gradient in context. Uses the existing 'scatter' diagram with its line.
// Each generator builds its numbers first and derives the answer from them, so the clue,
// the diagram and the answer always agree. Multiple choice has exactly four options, one
// correct. Option text is kept short: the preview shows "(X) text" and the page builder drops
// any answer display longer than 60 characters.

import { ri, rc, mcq, fixedHU } from '../genUtils.js';
import { capitalise as cap } from '../shared/number.js';
import { firstOf } from '../shared/retry.js';
import { sector, survey } from '../shared/graphs.js';

// ── Helpers ───────────────────────────────────────────────────────────────────
const fromTry = firstOf(300);
const shuffled = (rng, arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
};
const sumOf = (a) => a.reduce((s, v) => s + v, 0);

// Multiple choice with exactly four distinct options; `correct` is the right option text.
function mc(rng, stem, correct, wrong, worked) {
    const opts = [correct, ...wrong];
    if (wrong.length !== 3 || new Set(opts).size !== 4) return null;
    return { ...mcq(rng, stem, opts), worked };
}
// Numeric answer with a worked line.
const num = (clue, answer, display, worked) => ({ clue, answer: String(answer), answerDisplay: display, worked });

// ═════════════════════════════════════════════════════════════════════════════
// statistical-inquiry
// ═════════════════════════════════════════════════════════════════════════════
const GROUPS = [
    { who: 'netball club', noun: 'members' },
    { who: 'school', noun: 'students' },
    { who: 'chess club', noun: 'members' },
    { who: 'Year 10 cohort', noun: 'students' },
    { who: 'retirement village', noun: 'residents' },
    { who: 'local bakery', noun: 'customers' },
    { who: 'suburb', noun: 'households' },
    { who: 'sports club', noun: 'players' },
    { who: 'school band', noun: 'musicians' },
    { who: 'school bus route', noun: 'students' },
];

// Neutral question first, then three leading or loaded alternatives (each option ≤ 56 characters).
const SURVEY = [
    { topic: 'homework time', good: 'How many hours of homework do you do each school night?',
        bad: ["Don't you think the homework load is far too heavy?", 'Why do teachers set so much homework?', 'Do you agree that homework is a waste of time?'] },
    { topic: 'lunch options', good: 'Which canteen lunches do you buy each week?',
        bad: ["Don't you agree the canteen food is overpriced?", 'Why is the canteen food so unhealthy?', "Wouldn't the canteen lunches be the best in town?"] },
    { topic: 'screen time', good: 'About how many hours of screen time on a school day?',
        bad: ["Don't you think screens are ruining your health?", 'Why do you waste so much time on your phone?', 'Do you agree that too much screen time is harmful?'] },
    { topic: 'sport on Friday afternoons', good: 'Which sport do you play on Friday afternoons?',
        bad: ["Don't you agree Friday sport is the best lesson?", 'Why do you hate Friday afternoon sport?', "Wouldn't you prefer to play sport than sit in class?"] },
    { topic: 'the canteen menu', good: 'Which meals would you like on the canteen menu?',
        bad: ["Don't you think the new menu is delicious?", "Isn't the canteen menu boring and unhealthy?", 'Shouldn\'t the canteen serve only healthy food?'] },
    { topic: 'bike racks', good: 'How do you usually travel to school?',
        bad: ["Don't you think the bike racks are unsafe?", 'Why do so many students ignore the bike racks?', "Wouldn't you agree the new bike racks are excellent?"] },
    { topic: 'the school uniform', good: 'How do you feel about the school uniform policy?',
        bad: ["Don't you think the uniform is uncomfortable?", "Isn't the uniform policy unfair to students?", "Wouldn't you agree the uniform is a waste of money?"] },
    { topic: 'part-time work on weekends', good: 'How many hours do you work on a typical weekend?',
        bad: ["Don't you think students work far too many hours?", 'Why do you choose to work instead of study?', "Wouldn't you agree that part-time work is exploitative?"] },
    { topic: 'exercise', good: 'How many days a week do you do 30 minutes of exercise?',
        bad: ["Don't you agree everyone should exercise every day?", 'Why are you so lazy about exercise?', "Isn't exercise the best way to stay healthy?"] },
    { topic: 'phones at school', good: 'Do you bring a mobile phone to school on most days?',
        bad: ["Don't you think phones should be banned at school?", 'Why do students need phones at school?', "Wouldn't you agree that phones are a distraction?"] },
    { topic: 'the school bus', good: 'How long does your bus trip to school usually take?',
        bad: ["Don't you agree the school buses are always late?", 'Why are the school buses so crowded?', "Wouldn't you say the bus service is the best in town?"] },
    { topic: 'excursions', good: 'How would you rate the excursion you went on this year?',
        bad: ["Wasn't the excursion amazing?", "Don't you agree the excursion was a waste of money?", 'Why did the school choose such a boring excursion?'] },
];
const TOPICS = SURVEY.map(s => s.topic);

const VARIABLES = [
    ['the favourite sport of each Year 8 student', 'categorical'],
    ['the number of pets each student has', 'discrete numerical'],
    ['the time each student takes to run 100 m, in seconds', 'continuous numerical'],
    ['the eye colour of each student', 'categorical'],
    ['the number of books each student read this term', 'discrete numerical'],
    ['the height of each student, in centimetres', 'continuous numerical'],
    ['the suburb each student lives in', 'categorical'],
    ['the mass of each school bag, in kilograms', 'continuous numerical'],
    ['the number of siblings each student has', 'discrete numerical'],
    ['the amount of sleep each student gets, in hours', 'continuous numerical'],
    ['the way each student travels to school', 'categorical'],
    ['the number of text messages each student sent yesterday', 'discrete numerical'],
];
const VAR_TYPES = ['categorical', 'discrete numerical', 'continuous numerical', 'not a variable'];
const VAR_WHY = {
    categorical: 'its values are groups or names, not amounts',
    'discrete numerical': 'it is counted in whole numbers',
    'continuous numerical': 'it is measured and can take any value in a range',
};

const METHOD_LABEL = {
    random: 'simple random sampling',
    systematic: 'systematic sampling',
    stratified: 'stratified sampling',
    self: 'self-selected (voluntary response) sampling',
};
const METHOD_WHY = {
    random: 'every student has the same chance, and no pattern is used to choose them: simple random sampling.',
    systematic: 'every k-th member of an ordered list is chosen: systematic sampling.',
    stratified: 'the sample is split across the year groups in proportion to their size: stratified sampling.',
    self: 'the people choose to take part themselves: self-selected (voluntary response) sampling.',
};

const BIAS_POOL = [
    'the sample is too small to be useful',
    'the students were chosen at random',
    'the survey was held during a school holiday',
    'the question is worded to suggest an answer',
];
const BIAS_CASES = [
    { stems: ['A survey asks whether students want longer lunch breaks. It is only given to students at the canteen at lunchtime.',
            'Students are surveyed about school sport, but only those at the canteen at lunchtime are asked.'],
        correct: 'only students at the canteen at lunchtime are asked',
        why: 'Only the students at the canteen are asked, so the results do not represent the whole school.' },
    { stems: ['An online poll about school uniforms is posted on the school website. Only students who choose to vote are counted.',
            'Students who decide to click an online survey link on the school website are the only ones included.'],
        correct: 'only students who choose to respond are included',
        why: 'People choose whether to respond, so the sample is self-selected and biased toward those with strong views.' },
    { stems: ['The question reads: "Don\'t you agree the new library hours are far too short?"',
            'A survey asks: "Wouldn\'t you say the new canteen menu is excellent?"'],
        correct: 'the question is worded to suggest an answer',
        why: 'The wording pushes respondents toward one answer, so the responses are biased.' },
];

const BIAS_FIX = [
    { setup: 'A survey on how students travel to school was only given to students at the bike racks',
        good: 'choose students at random from the full enrolled list',
        bad: ['ask more of the students at the bike racks', 'ask the same students again next week', 'ask only the students in Year 12'] },
    { setup: 'A poll on the school sport program was only posted on the sports club page',
        good: 'invite a random sample of students from the whole roll',
        bad: ['keep the poll open longer on the sports club page', 'ask only students who already play in a sports club', 'make the poll shorter so more people finish it'] },
    { setup: 'A survey about library use was only handed out at the library desk during lunchtime',
        good: 'select students at random from every class list',
        bad: ['hand out more copies at the library desk', 'run the survey only in the afternoon', 'ask only students who borrowed a book last week'] },
    { setup: 'A canteen survey was only given to students who bought lunch on Friday',
        good: 'choose a random sample from all students in the school',
        bad: ['give the survey to the Friday lunch buyers again', 'ask the canteen staff what the students want', 'run the survey on Monday only'] },
];

const CORR_CASES = [
    { stem: 'A study finds that students who own more pairs of shoes score higher on the maths test. The school concludes that buying shoes raises maths scores.',
        good: 'a third variable, such as year level, may cause both' },
    { stem: 'Ice-cream sales and sunburn cases both rise in summer. A council concludes that eating ice cream causes sunburn.',
        good: 'a third variable, such as hot weather, may cause both' },
    { stem: 'Towns with more libraries have higher average incomes. The mayor concludes that building libraries raises incomes.',
        good: 'a third variable, such as city size, may cause both' },
];
const CORR_BAD = [
    'a random sample means the results are biased',
    'a bar chart should have been used instead',
    'a strong association always proves cause and effect',
];

// Medium: stratified sample for two year groups, with whole-number shares.
// Year groups in one school are of a similar size: at least 40 students, and none twice as large as another.
const likelyYears = (sizes) => Math.min(...sizes) >= 40 && Math.max(...sizes) <= 300 && Math.max(...sizes) <= 2 * Math.min(...sizes);
function stratifiedMedium(rng) {
    const g = rc(rng, [10, 20, 25, 50, 100]);
    const p = ri(rng, 2, 9), q = ri(rng, 2, 9);
    if (p === q) return null;
    const t = ri(rng, 2, 8);                     // t < g, so the sample is smaller than the school
    const a = p * g, b = q * g, N = (p + q) * g, n = (p + q) * t;
    if (!likelyYears([a, b])) return null;
    const yr = rng() < 0.5 ? 7 : 8;
    const share = yr === 7 ? p * t : q * t;
    const size = yr === 7 ? a : b;
    return num(`A school has $${a}$ Year 7 and $${b}$ Year 8 students. A stratified sample of $${n}$ students is taken in proportion to each year group. How many Year ${yr} students are in the sample?`,
        share, `$${share}$ students`,
        `There are $${N}$ students in total, so the Year ${yr} sample is $\\frac{${size}}{${N}} \\times ${n} = ${share}$ students.`);
}

// Medium: the same from a sector graph of the year groups, with the shares as percentages.
function stratifiedSectors(rng) {
    const S = survey(rng, { k: rc(rng, [3, 4]) }), n = rc(rng, [20, 40, 60, 80, 120, 200]);
    if (!S || Math.min(...S.pc) < 15) return null;
    const names = S.pc.map((_, i) => `Year ${7 + i}`), i = ri(rng, 0, S.k - 1), share = S.pc[i] * n / 100;
    if (!Number.isInteger(share)) return null;
    return { ...num(`The sector graph shows the year groups in a school. A stratified sample of $${n}$ students is taken in proportion to each year group. How many ${names[i]} students are in it?`,
        share, `$${share}$ students`, `${names[i]} is $${S.pc[i]}\\%$ of the school, so it is $${S.pc[i]}\\%$ of the sample: $\\frac{${S.pc[i]}}{100} \\times ${n} = ${share}$ students.`), diagram: sector({ ...S, names }, (j) => `${S.pc[j]}%`) };
}

// Easy: population of an inquiry.
function populationEasy(rng) {
    const g = rc(rng, GROUPS), topic = rc(rng, TOPICS);
    const N = ri(rng, 4, 12) * 25, n = ri(rng, 3, 9) * 5;
    if (n >= N) return null;
    const lead = rng() < 0.5
        ? `The ${g.who} has $${N}$ ${g.noun}. A random group of $${n}$ is asked about ${topic}.`
        : `The ${g.who} has $${N}$ ${g.noun}. $${n}$ of them, chosen at random, are asked about ${topic}.`;
    const ask = rng() < 0.5 ? 'What is the population for this inquiry?' : 'Which group is the population for this inquiry?';
    return mc(rng, `${lead} ${ask}`, `all ${N} ${g.noun}`,
        [`only the ${n} ${g.noun} who were asked`, `the ${n} answers collected`, 'the average result of the inquiry'],
        `The population is the whole group of $${N}$ ${g.noun}; the $${n}$ asked are only a sample.`);
}

// Easy: census or sample.
const COLLECTION = ['a census', 'a sample', 'an experiment', 'a population'];
function censusEasy(rng) {
    const g = rc(rng, GROUPS), topic = rc(rng, TOPICS);
    const N = ri(rng, 5, 12) * 20, n = ri(rng, 3, 8) * 5;
    const all = rng() < 0.5;
    if (!all && n >= N) return null;
    const stem = all
        ? `Every one of the $${N}$ ${g.noun} in the ${g.who} is asked about ${topic}. What type of data collection is this?`
        : `$${n}$ of the $${N}$ ${g.noun} in the ${g.who} are asked about ${topic}, chosen at random. What type of data collection is this?`;
    const correct = all ? 'a census' : 'a sample';
    return mc(rng, stem, correct, COLLECTION.filter(o => o !== correct),
        all ? 'Every member of the group is asked, so this is a census.'
            : `Only $${n}$ of the $${N}$ are asked, so this is a sample.`);
}

// Easy: the neutral survey question.
function surveyEasy(rng) {
    const s = rc(rng, SURVEY);
    return mc(rng, `A student wants to find out about ${s.topic}. Which question is the best to ask in a survey?`,
        s.good, s.bad,
        'The neutral question does not suggest an answer; the others lead the respondent.');
}

// Easy: categorical, discrete or continuous.
function variableEasy(rng) {
    const [desc, type] = rc(rng, VARIABLES);
    return mc(rng, `An inquiry records ${desc}. Which type of variable is this?`, type,
        VAR_TYPES.filter(t => t !== type),
        `${cap(type)}: ${VAR_WHY[type]}.`);
}

// Medium: sampling method from a description.
const METHOD_DESC = {
    random: (N, n) => [
        `Names of all $${N}$ students are written on cards, the cards are mixed in a box, and $${n}$ cards are drawn out without looking.`,
        `A computer picks $${n}$ students from the list of all $${N}$ students, and every student has the same chance of being picked.`,
    ],
    systematic: (N, n, k) => [
        `All $${N}$ students are listed alphabetically and every $${k}$th student on the list is chosen.`,
        `A teacher chooses every $${k}$th person who walks through the school gate.`,
    ],
    stratified: (N, n) => [
        `The $${N}$ students are split into year groups, and a random sample of $${n}$ is taken so that each year group is in proportion to its size.`,
        'Random students are chosen from each year group, with the number from each year proportional to how many students are in it.',
    ],
    self: () => [
        'An online survey link is posted on the school website, and anyone who wants to can click it and reply.',
        'Students who want to share an opinion sign their name on a sheet at the library.',
    ],
};
function methodMedium(rng) {
    const N = ri(rng, 4, 12) * 50, n = ri(rng, 3, 8) * 5, k = ri(rng, 3, 12);
    if (n >= N) return null;
    const method = rc(rng, Object.keys(METHOD_DESC));
    const desc = rc(rng, METHOD_DESC[method](N, n, k));
    const label = METHOD_LABEL[method];
    return mc(rng, `${desc} Which sampling method is used?`, label,
        Object.values(METHOD_LABEL).filter(l => l !== label), cap(METHOD_WHY[method]));
}

// Medium: the source of bias.
function biasMedium(rng) {
    const c = rc(rng, BIAS_CASES);
    const stem = rc(rng, c.stems);
    const wrong = shuffled(rng, BIAS_POOL.filter(x => x !== c.correct)).slice(0, 3);
    return mc(rng, `${stem} What is the main source of bias?`, c.correct, wrong, c.why);
}

// Hard: the change that best reduces bias.
function biasFixHard(rng) {
    const c = rc(rng, BIAS_FIX);
    return mc(rng, `${c.setup}. Which change would best reduce bias?`, c.good, c.bad,
        'Random selection from the whole group removes the bias from who gets chosen.');
}

// Hard: is the conclusion justified by the sample?
function conclusionHard(rng) {
    const n = ri(rng, 8, 15), k = ri(rng, Math.floor(n / 2) + 1, n);
    const year12 = rng() < 0.5;
    const scope = year12 ? `A survey of $${n}$ Year 12 students` : `A survey of $${n}$ students`;
    const correct = year12
        ? 'the sample is only Year 12, so it is not representative'
        : `the sample of ${n} is too small for the whole school`;
    return mc(rng, `${scope} found that $${k}$ of them prefer the new canteen menu. The principal concludes that most students in the school prefer it. Which is the best reason the conclusion is not justified?`,
        correct,
        ['a survey can never show what students think', 'the results should have been shown as a pie chart', 'the survey should have been printed in colour'],
        year12
            ? 'Every person surveyed is in Year 12, so the sample cannot show what the whole school thinks.'
            : `A sample of $${n}$ is too small to be a reliable guide to the whole school.`);
}

// Hard: correlation is not cause.
function correlationHard(rng) {
    const c = rc(rng, CORR_CASES);
    return mc(rng, `${c.stem} Which is the best criticism of this conclusion?`, c.good, CORR_BAD,
        'A link between two variables does not show that one causes the other, because a third variable may drive both.');
}

// Hard: systematic sample (last student chosen, or number in the sample).
const SYSTEMATIC_LEAD = [
    (N, s, k) => `A list of $${N}$ students is numbered $1$ to $${N}$. A systematic sample starts at student $${s}$ and takes every $${k}$th student after that.`,
    (N, s, k) => `Students are numbered $1$ to $${N}$ in order. A systematic sample starts at student $${s}$ and takes every $${k}$th student after that.`,
];
function systematicHard(rng) {
    const k = ri(rng, 5, 15), s = ri(rng, 1, k), N = ri(rng, 6, 25) * 10;
    if (N < s + 3 * k) return null;
    const count = Math.floor((N - s) / k) + 1;
    const last = s + (count - 1) * k;
    const lead = rc(rng, SYSTEMATIC_LEAD)(N, s, k);
    if (rng() < 0.5) {
        return num(`${lead} What is the last student chosen?`, last, `$${last}$`,
            `The chosen students are $${s}$, $${s + k}$, $${s + 2 * k}$, ...; the last one is $${s} + ${count - 1} \\times ${k} = ${last}$.`);
    }
    return num(`${lead} How many students are in the sample?`, count, `$${count}$ students`,
        `The last student chosen is $${last}$, which is $${count - 1}$ steps of $${k}$ after $${s}$, so there are $${count}$ students in the sample.`);
}

// Hard: three strata, each share rounded to the nearest whole number.
const STRATA_STEM = [
    (a, b, c, n, yr) => `A school has $${a}$ Year 7, $${b}$ Year 8 and $${c}$ Year 9 students. A stratified sample of $${n}$ students is taken in proportion to each year group, with each number rounded to the nearest whole number. How many Year ${yr} students are in the sample?`,
    (a, b, c, n, yr) => `A school has $${a}$ Year 7, $${b}$ Year 8 and $${c}$ Year 9 students. Each year group is sampled in proportion from a total of $${n}$, rounded to the nearest whole number. How many Year ${yr} students are in the sample?`,
];
function strataHard(rng) {
    const sizes = [0, 0, 0].map(() => ri(rng, 40, 240)), [a, b, c] = sizes;
    if (!likelyYears(sizes)) return null;
    const N = a + b + c, n = ri(rng, 2, 8) * 10;
    const shares = sizes.map(x => (x * n) / N);
    // Reject exact halves (rounding would be ambiguous) and shares that do not add to n.
    if (shares.some(s => Math.abs(s - Math.floor(s) - 0.5) < 1e-9)) return null;
    const rounded = shares.map(s => Math.round(s));
    if (sumOf(rounded) !== n) return null;
    const idx = ri(rng, 0, 2), yr = 7 + idx, table = rng() < 0.5;
    const clue = table ? `The table shows the students in a school. A stratified sample of $${n}$ is taken in proportion to each year group. How many Year ${yr} students are in it, to the nearest whole number?` : rc(rng, STRATA_STEM)(a, b, c, n, yr);
    return { ...num(clue, rounded[idx], `$${rounded[idx]}$ students`,
        `The total is $${N}$. Year ${yr}: $\\frac{${sizes[idx]}}{${N}} \\times ${n} \\approx ${fixedHU(shares[idx], 2)}$, which rounds to $${rounded[idx]}$.`),
        ...(table ? { diagram: { type: 'table', essential: true, head: ['Year', 7, 8, 9], rows: [['Students', a, b, c]] } } : {}) };
}

const INQUIRY_BUILDERS = {
    Easy: [populationEasy, censusEasy, surveyEasy, variableEasy],
    Medium: [methodMedium, biasMedium, stratifiedMedium, stratifiedSectors],
    Hard: [biasFixHard, conclusionHard, correlationHard, systematicHard, strataHard],
};

function statisticalInquiry(rng, diff) {
    const list = INQUIRY_BUILDERS[diff];
    if (!list) return null;
    return fromTry(() => rc(rng, list)(rng), 100);
}

// ═════════════════════════════════════════════════════════════════════════════
// line-of-best-fit
// ═════════════════════════════════════════════════════════════════════════════
const LABELS = [
    'strong positive association', 'weak positive association',
    'strong negative association', 'weak negative association', 'no association',
];
const ASSOC_WHY = {
    'strong positive association': 'The points lie very close to a straight line that slopes up.',
    'weak positive association': 'The points slope up but are spread widely.',
    'strong negative association': 'The points lie very close to a straight line that slopes down.',
    'weak negative association': 'The points slope down but are spread widely.',
    'no association': 'The points show no clear upward or downward pattern.',
};
// Pairs written as (explanatory, response): x is the independent variable.
const ROLE_PAIRS = [
    ['hours of study', 'test score'],
    ['daily steps', 'resting heart rate'],
    ['age in months', 'height in cm'],
    ['temperature in degrees', 'ice creams sold'],
    ['training sessions per week', '100 m sprint time'],
    ['ticket price', 'tickets sold'],
    ['hours of sunshine', 'litres of water used'],
    ['hours on a phone each night', 'hours of sleep'],
];

// Pearson correlation coefficient of [x, y] pairs.
function corrOf(pts) {
    const n = pts.length, mx = sumOf(pts.map(p => p[0])) / n, my = sumOf(pts.map(p => p[1])) / n;
    let sxy = 0, sxx = 0, syy = 0;
    for (const [x, y] of pts) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; }
    return sxy / Math.sqrt(sxx * syy);
}

// Easy: describe the association shown by a scatter plot.
function assocEasy(rng) {
    const label = rc(rng, LABELS);
    const [px, py] = rc(rng, ROLE_PAIRS);
    const j = (A) => ri(rng, -A, A);
    const pts = [1, 2, 3, 4, 5, 6, 7, 8].map((x) => {
        switch (label) {
            case 'strong positive association': return [x, 3 * x + 6 + j(1)];
            case 'strong negative association': return [x, 40 - 3 * x + j(1)];
            case 'weak positive association': return [x, 2 * x + 8 + j(5)];
            case 'weak negative association': return [x, 30 - 2 * x + j(5)];
            default: return [x, ri(rng, 1, 12)];
        }
    });
    const r = corrOf(pts);
    const strengthOk = label === 'no association' ? Math.abs(r) < 0.3
        : label.startsWith('strong') ? Math.abs(r) >= 0.9
            : Math.abs(r) >= 0.3 && Math.abs(r) < 0.75;
    const signOk = label.includes('positive') ? r > 0 : label.includes('negative') ? r < 0 : true;
    if (!strengthOk || !signOk) return null;
    const q = mc(rng, `The scatter plot pairs ${px} (horizontal) with ${py} (vertical). Which best describes the association?`,
        label, shuffled(rng, LABELS.filter(l => l !== label)).slice(0, 3), ASSOC_WHY[label]);
    if (!q) return null;
    const yMax = Math.ceil((Math.max(...pts.map(p => p[1])) * 1.1) / 5) * 5;
    return { ...q, diagram: { type: 'scatter', essential: true, pts, xMax: 9, yMax, xTitle: px, yTitle: py } };
}

// Easy: which variable is independent or dependent.
function roleEasy(rng) {
    const [px, py] = rc(rng, ROLE_PAIRS);
    const dep = rng() < 0.5;
    const correct = dep ? py : px, other = dep ? px : py;
    return mc(rng, `A scatter plot compares ${px} with ${py}. Which is the ${dep ? 'dependent' : 'independent'} variable?`,
        correct, [other, 'the number of people in the study', 'the year level of the people'],
        dep ? `${cap(py)} is the response, so it goes on the vertical axis.`
            : `${cap(px)} is the variable that is changed, so it goes on the horizontal axis.`);
}

// Scatter points around y = mx + c (kept non-negative for the axes).
function linePts(rng, m, c, xs, A) {
    return xs.map(x => [x, Math.max(0, Number(fixedHU((m * x + c + ri(rng, -A, A)), 1)))]);
}
function lineDiagram(pts, m, c, xMax, xTitle, yTitle) {
    const yMax = Math.ceil((m * xMax + c) / 5) * 5;
    return { type: 'scatter', pts, line: { m, c }, xMax, yMax, xTitle, yTitle };
}
// The x-values 'lo' to 'hi' used to draw the data.
function xRange(lo, hi) {
    const step = Math.max(1, Math.round((hi - lo) / 6)), xs = [];
    for (let v = lo; v <= hi; v += step) xs.push(v);
    return xs;
}

// Contexts where a gradient of 2 to 5 and an intercept of 10 to 20 give everyday values.
const PREDICT_CTX = [
    { xName: 'hours of training per week', yName: 'push-ups in one minute', axes: ['Hours of training per week', 'Push-ups in one minute'] },
    { xName: 'weeks of training', yName: 'distance run in km', axes: ['Weeks of training', 'Distance run (km)'] },
    { xName: 'age of a tree in years', yName: 'trunk width in cm', axes: ['Age (years)', 'Trunk width (cm)'] },
    { xName: 'mass of a parcel in kg', yName: 'postage cost in dollars', axes: ['Mass (kg)', 'Postage ($)'] },
];
const PREDICT_STEM = [
    (m, c, lo, hi, x, ctx) => `A line of best fit is $y = ${m}x + ${c}$, where $x$ is ${ctx.xName} and $y$ is ${ctx.yName}. Data came from $x$ between $${lo}$ and $${hi}$. Predict $y$ when $x = ${x}$.`,
    (m, c, lo, hi, x, ctx) => `The line of best fit is $y = ${m}x + ${c}$ for $x$ between $${lo}$ and $${hi}$, where $x$ is ${ctx.xName} and $y$ is ${ctx.yName}. Use it to find $y$ when $x = ${x}$.`,
];

// Medium: predict y from y = mx + c, for x inside the data.
function predictMedium(rng) {
    const m = ri(rng, 2, 5), c = ri(rng, 10, 20);
    const lo = ri(rng, 1, 4), hi = lo + ri(rng, 6, 9);
    const x = ri(rng, lo + 1, hi - 1), y = m * x + c;
    const ctx = rc(rng, PREDICT_CTX);
    return { clue: rc(rng, PREDICT_STEM)(m, c, lo, hi, x, ctx),
        answer: String(y), answerDisplay: `$${y}$`,
        worked: `$y = ${m}(${x}) + ${c} = ${y}$`,
        diagram: lineDiagram(linePts(rng, m, c, xRange(lo, hi), 2), m, c, hi + 2, ...ctx.axes) };
}

// Medium: is a prediction an interpolation or an extrapolation?
const INTERP_STEM = [
    (m, c, lo, hi, x) => `The line of best fit $y = ${m}x + ${c}$ was found from data with $x$ between $${lo}$ and $${hi}$. A prediction is made at $x = ${x}$. Which type of prediction is this?`,
    (m, c, lo, hi, x) => `Using $y = ${m}x + ${c}$, fitted to data with $x$ between $${lo}$ and $${hi}$, $y$ is predicted at $x = ${x}$. Is this an interpolation or an extrapolation?`,
];
function interpolationMedium(rng) {
    const m = ri(rng, 2, 5), c = ri(rng, 10, 20);
    const lo = ri(rng, 2, 5), hi = lo + ri(rng, 6, 9);
    const inside = rng() < 0.5;
    const x = inside ? ri(rng, lo, hi) : (rng() < 0.5 ? hi + ri(rng, 2, 6) : lo - ri(rng, 1, lo - 1));
    const isInside = x >= lo && x <= hi;
    const correct = isInside ? 'interpolation' : 'extrapolation';
    const other = isInside ? 'extrapolation' : 'interpolation';
    return mc(rng, rc(rng, INTERP_STEM)(m, c, lo, hi, x),
        correct, [other, 'a residual', 'a correlation coefficient'],
        isInside ? `$${x}$ lies between $${lo}$ and $${hi}$, so the prediction is an interpolation.`
            : `$${x}$ lies outside the range $${lo}$ to $${hi}$, so the prediction is an extrapolation.`);
}

// Hard: the line through two given points on the fitted line, then predict.
const TWO_POINT_STEM = [
    (p) => `Two points on the line of best fit are $(${p.x1}, ${p.y1})$ and $(${p.x2}, ${p.y2})$. Find the predicted value of $y$ when $x = ${p.xp}$.`,
    (p) => `The line of best fit passes through $(${p.x1}, ${p.y1})$ and $(${p.x2}, ${p.y2})$. Use it to find $y$ when $x = ${p.xp}$.`,
    (p) => `Points $(${p.x1}, ${p.y1})$ and $(${p.x2}, ${p.y2})$ lie on the line of best fit. Predict $y$ when $x = ${p.xp}$.`,
];
function twoPointsHard(rng) {
    const m = ri(rng, 2, 6), c = ri(rng, 0, 20);
    const x1 = ri(rng, 1, 8), x2 = x1 + ri(rng, 2, 6);
    const xp = ri(rng, 0, 20);
    if (xp === x1 || xp === x2) return null;
    const p = { x1, y1: m * x1 + c, x2, y2: m * x2 + c, xp };
    const ans = m * xp + c;
    return num(rc(rng, TWO_POINT_STEM)(p), ans, `$${ans}$`,
        `The gradient is $\\frac{${p.y2} - ${p.y1}}{${x2} - ${x1}} = ${m}$, so $c = ${p.y1} - ${m}(${x1}) = ${c}$ and $y = ${m}(${xp})${c ? ` + ${c}` : ''} = ${ans}$.`);
}

// Hard: why an extrapolation is unreliable.
const EXTRAP_STEM = [
    (m, c, lo, hi, xp) => `A line of best fit $y = ${m}x + ${c}$ was found from data with $x$ between $${lo}$ and $${hi}$. Why is predicting $y$ at $x = ${xp}$ unreliable?`,
    (m, c, lo, hi, xp) => `Data with $x$ between $${lo}$ and $${hi}$ give the line of best fit $y = ${m}x + ${c}$. Why is the prediction of $y$ at $x = ${xp}$ unreliable?`,
    (m, c, lo, hi, xp) => `The line of best fit $y = ${m}x + ${c}$ uses data for $x$ between $${lo}$ and $${hi}$. Why should the prediction of $y$ at $x = ${xp}$ be treated with caution?`,
];
const EXTRAP_WRONG = [
    'a line of best fit can never be used to predict y',
    'the gradient must be a whole number',
    'the y-intercept is always wrong',
];
function extrapolationHard(rng) {
    const m = rc(rng, [1.5, 2.5, 3, 4, 4.5]), c = ri(rng, 2, 12);
    const lo = ri(rng, 1, 4), hi = lo + ri(rng, 6, 9), xp = hi + ri(rng, 10, 30);
    const q = mc(rng, rc(rng, EXTRAP_STEM)(m, c, lo, hi, xp),
        `x = ${xp} is outside the data, so the trend may not hold`, EXTRAP_WRONG,
        `$x = ${xp}$ is beyond the largest $x$-value in the data ($${hi}$), so this is an extrapolation.`);
    if (!q) return null;
    return { ...q, diagram: lineDiagram(linePts(rng, m, c, xRange(lo, hi), 1), m, c, xp + 2, 'x', 'y') };
}

// Hard: the gradient in context.
const GRAD_CTX = [
    { xp: 'hours of study', xs: 'hour of study', yp: 'marks', yu: 'marks', ms: [2.5, 3.5, 4.5],
        wrong: (m, c) => [`each student starts with ${m} marks`, `every student who studies scores exactly ${c} marks`, `each extra mark adds ${m} extra hours of study`] },
    { xp: 'weeks of growth', xs: 'week of growth', yp: 'centimetres of height', yu: 'cm', ms: [1.5, 2.5, 3.5],
        wrong: (m, c) => [`each plant starts at ${m} cm`, `every plant grows exactly ${c} cm`, `each extra cm adds ${m} extra weeks`] },
    { xp: 'years of age', xs: 'year of age', yp: 'centimetres of height', yu: 'cm', ms: [5.5, 6, 6.5], cs: [70, 80],
        wrong: (m, c) => [`each child starts with ${m} cm`, `every child grows exactly ${c} cm`, `each extra cm adds ${m} extra years`] },
];
const GRAD_STEM = [
    (ctx, m, c) => `The line of best fit is $y = ${m}x + ${c}$, where $x$ is ${ctx.xp} and $y$ is ${ctx.yp}. What does the gradient tell us?`,
    (ctx, m, c) => `For the line of best fit $y = ${m}x + ${c}$, where $x$ is ${ctx.xp} and $y$ is ${ctx.yp}, what does the gradient mean?`,
];
function gradientHard(rng) {
    const ctx = rc(rng, GRAD_CTX), m = rc(rng, ctx.ms), c = ri(rng, ...(ctx.cs ?? [10, 40]));
    const correct = `each extra ${ctx.xs} adds about ${m} ${ctx.yu}`;
    return mc(rng, rc(rng, GRAD_STEM)(ctx, m, c), correct, ctx.wrong(m, c),
        `The gradient $${m}$ is the change in $y$ for each extra unit of $x$: each extra ${ctx.xs} adds about ${m} ${ctx.yu}.`);
}

const LINE_BUILDERS = {
    Easy: [assocEasy, roleEasy],
    Medium: [predictMedium, interpolationMedium],
    Hard: [twoPointsHard, extrapolationHard, gradientHard],
};

function lineOfBestFit(rng, diff) {
    const list = LINE_BUILDERS[diff];
    if (!list) return null;
    return fromTry(() => rc(rng, list)(rng), 100);
}

export const EXAM_OPS = {
    Statistics: {
        'statistical-inquiry': { exclusive: true, fn: statisticalInquiry },
        'line-of-best-fit': { exclusive: true, fn: lineOfBestFit },
    },
};
