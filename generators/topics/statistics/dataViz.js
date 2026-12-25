// =============================================================
// generators/topics/statistics/dataViz.js
// Data Classification and Visualisation: categorical and numerical data,
// tally charts, frequency tables, dot plots and choosing a display.
// Column, line, sector and divided bar graphs are in exam/displays.js.
// =============================================================

import { fixedHU, gcd, mcq, rc, ri, shuffled } from '../../genUtils.js';
import { pickOp } from '../../shared/opPicker.js';
import { retry, RETRY } from '../../shared/retry.js';
import { capitalise } from '../../shared/number.js';
import { degrees, fraction, number, percent, ratio, word } from '../../shared/answers.js';

const sum = (list) => list.reduce((t, v) => t + v, 0);
const least = (f) => f.indexOf(Math.min(...f)), most = (f) => f.indexOf(Math.max(...f));
const once = (f, i) => f.filter(v => v === f[i]).length === 1;

// ---- Tally charts and frequency tables ----
const SURVEYS = [
    { of: 'colours', head: 'Colour', names: ['Red', 'Blue', 'Green', 'Yellow', 'Purple', 'Orange'] },
    { of: 'sports', head: 'Sport', names: ['Football', 'Netball', 'Tennis', 'Swimming', 'Cricket', 'Hockey'] },
    { of: 'foods', head: 'Food', names: ['Pizza', 'Pasta', 'Burgers', 'Sushi', 'Salad', 'Tacos'] },
    { of: 'pets', head: 'Pet', names: ['Dog', 'Cat', 'Fish', 'Bird', 'Rabbit', 'Horse'] },
    { of: 'subjects', head: 'Subject', names: ['Maths', 'Art', 'Music', 'Science', 'English', 'PE'] },
    { of: 'fruits', head: 'Fruit', names: ['Apple', 'Banana', 'Mango', 'Grapes', 'Pear', 'Orange'] },
];
// `k` answers with frequencies from lo to hi, adding to N when it is given. i and j are two of the answers.
function survey(rng, k, lo, hi, N) {
    const S = rc(rng, SURVEYS), f = Array.from({ length: k }, () => ri(rng, lo, hi));
    if (N) f[k - 1] = N - sum(f.slice(0, -1));
    const [i, j] = shuffled(rng, f.map((_, at) => at));
    return f[k - 1] < lo || f[k - 1] > hi ? null : { ...S, names: shuffled(rng, S.names).slice(0, k), f, i, j, T: sum(f) };
}
const tallyChart = (S, hide) => ({ type: 'table', essential: true, head: [S.head, 'Tally'],
    rows: S.names.map((n, t) => [n, t === hide ? { q: true } : { tally: S.f[t] }]) });
const freqTable = (S, hide) => ({ type: 'table', essential: true, head: [S.head, 'Frequency'],
    rows: S.names.map((n, t) => [n, t === hide ? '?' : S.f[t]]) });
const added = (S) => `$${S.f.join(' + ')} = ${S.T}$`;

const TALLY = {
    // read one row
    Easy(rng) {
        const S = survey(rng, 4, 2, 14), who = S.names[S.i], v = S.f[S.i], fives = Math.floor(v / 5), over = v % 5;
        const ask = rc(rng, [`What is the {{concept:frequency}} of ${who}?`, `Use the tally marks to find how many students chose ${who}.`,
            `Count the tally marks for ${who}. What is its {{concept:frequency}}?`, `How many students chose ${who}?`, `What number should replace the "?" beside ${who}?`]);
        return { clue: `The tally chart shows the favourite ${S.of} of a group of students. ${ask}`, ...number(v),
            worked: fives ? `Each bundle is $5$: $${fives} \\times 5${over ? ` + ${over}` : ''} = ${v}$` : `Count the marks: $${v}$.`,
            diagram: { ...tallyChart(S), head: [S.head, 'Tally', 'Frequency'],
                rows: S.names.map((n, t) => [n, { tally: S.f[t] }, t === S.i ? { q: true } : S.f[t]]) } };
    },
    // count two rows or all of them, then add or subtract
    Medium(rng) {
        const S = survey(rng, 4, 2, 15), kind = rc(rng, ['both', 'more', 'all', 'others']);
        const [hi, lo] = S.f[S.i] > S.f[S.j] ? [S.i, S.j] : [S.j, S.i], [A, B, a, b] = [S.names[hi], S.names[lo], S.f[hi], S.f[lo]];
        const diagram = tallyChart(S), rest = S.f.filter((_, t) => t !== hi);
        if (kind === 'more') {
            if (a === b) return RETRY;
            return { clue: rc(rng, [
                `Refer to the tally chart. How many more students chose ${A} than ${B}?`,
                `Refer to the tally chart. What is the difference between the frequencies of ${A} and ${B}?`,
            ]), ...number(a - b), worked: `Count the tally marks: $${a} - ${b} = ${a - b}$.`, diagram };
        }
        if (kind === 'both') return { clue: rc(rng, [
            `Refer to the tally chart. How many students chose ${A} or ${B}?`,
            `Refer to the tally chart. Find the combined frequency of ${A} and ${B}.`,
        ]), ...number(a + b), worked: `Count the tally marks: $${a} + ${b} = ${a + b}$.`, diagram };
        if (kind === 'others') return { clue: `The tally chart shows favourite ${S.of}. How many students did not choose ${A}?`,
            ...number(S.T - a), worked: `Add the other rows: $${rest.join(' + ')} = ${S.T - a}$.`, diagram };
        return { clue: rc(rng, [
            `The tally chart shows the favourite ${S.of} of a group of students. How many students were asked?`,
            `Each student chose one of these ${S.of}. Find the total number of students in the survey.`,
        ]), ...number(S.T), worked: `${added(S)}.`, diagram };
    },
    // count, find the total, then use it: a hidden row, a share or a ratio
    Hard(rng) {
        const kind = rc(rng, ['hidden', 'hidden', 'percent', 'fraction', 'ratio', 'angle']);
        const S = survey(rng, 4, 2, 18, { percent: rc(rng, [20, 25, 40, 50]), angle: rc(rng, [20, 24, 30, 36, 40, 45]) }[kind]);
        if (!S) return RETRY;
        const who = S.names[S.i], v = S.f[S.i], diagram = tallyChart(S);
        if (kind === 'hidden') return { clue: rc(rng, [
            `The tally chart shows $${S.T}$ responses in total. Find the frequency of ${who}, whose tally marks are missing.`,
            `A survey had $${S.T}$ responses in all. How many of them were for ${who}?`,
            `$${S.T}$ students each chose one of these ${S.of}. The tally marks for ${who} are missing. How many should there be?`,
        ]), ...number(v), worked: `The other rows add to $${S.f.filter((_, t) => t !== S.i).join(' + ')} = ${S.T - v}$, and $${S.T} - ${S.T - v} = ${v}$.`,
        diagram: tallyChart(S, S.i) };
        if (kind === 'percent') return { clue: rc(rng, [
            `The tally chart shows favourite ${S.of}. What percentage of the students chose ${who}?`,
            `Find the total number of tally marks, then the percentage of students who chose ${who}.`,
        ]), ...percent(v * 100 / S.T), worked: `Total: ${added(S)}. $\\frac{${v}}{${S.T}} \\times 100 = ${v * 100 / S.T}\\%$.`, diagram };
        if (kind === 'angle') return { clue: rc(rng, [
            `The data in this tally chart is to be shown on a sector graph. What angle should the ${who} sector have?`,
            `A sector graph will be drawn from this tally chart. Find the angle for ${who}.`,
        ]), ...degrees(v * 360 / S.T), worked: `Total: ${added(S)}. $\\frac{${v}}{${S.T}} \\times 360 = ${v * 360 / S.T}$°.`, diagram };
        const w = S.f[S.j], g = kind === 'ratio' ? gcd(v, w) : gcd(v, S.T);
        if (g === 1 || v === w) return RETRY;
        if (kind === 'ratio') return { clue: `The tally chart shows favourite ${S.of}. Find the ratio of students who chose ${who} to students who chose ${S.names[S.j]}. Give your answer {{constraint:in simplest form}}.`,
            ...ratio(v, w), worked: `$${v}:${w}$, and dividing both by $${g}$ gives $${v / g}:${w / g}$.`, diagram };
        return { clue: `The tally chart shows favourite ${S.of}. What fraction of the students chose ${who}? Give your answer {{constraint:in simplest form}}.`,
            ...fraction(v, S.T), worked: `Total: ${added(S)}. $\\frac{${v}}{${S.T}} = \\frac{${v / g}}{${S.T / g}}$.`, diagram };
    },
};

// Scores in games: value × frequency.
const SCORES = [
    { each: 'goals', one: 'game', head: ['Goals', 'Games'], shows: 'the goals a team scored in each game' },
    { each: 'books', one: 'student', head: ['Books', 'Students'], shows: 'the books read by each student in a month' },
    { each: 'pets', one: 'student', head: ['Pets', 'Students'], shows: 'the pets owned by each student' },
    { each: 'faults', one: 'machine', head: ['Faults', 'Machines'], shows: 'the faults found in each machine' },
];
const FREQUENCY = {
    // read the table: the total, the most or the least popular
    Easy(rng) {
        const S = survey(rng, 4, 1, 12), kind = rc(rng, ['total', 'total', 'mode', 'least']), diagram = freqTable(S);
        const shows = `The frequency table shows the favourite ${S.of} of a group of students.`;
        if (kind === 'total') return { clue: `${shows} ${rc(rng, [
            'How many data values are there in total in the frequency table?',
            'Find the {{constraint:total}} number of responses in the frequency table.',
            'How many students were asked altogether?',
            'Add up the frequencies to find the {{constraint:total}} number of responses.',
        ])}`, ...number(S.T), worked: added(S), diagram };
        const at = kind === 'mode' ? most(S.f) : least(S.f);
        if (!once(S.f, at)) return RETRY;
        return { clue: `${shows} ${kind === 'mode' ? rc(rng, ['Which answer is the {{concept:mode}}?', 'Which was the most popular?']) : 'Which was the least popular?'}`,
            ...word(S.names[at]), worked: `${S.names[at]} has the ${kind === 'mode' ? 'highest' : 'lowest'} frequency, $${S.f[at]}$.`, diagram };
    },
    // one calculation from the table
    Medium(rng) {
        const S = survey(rng, 5, 1, 14), kind = rc(rng, ['gap', 'hidden', 'others', 'fraction']), diagram = freqTable(S), v = S.f[S.i], who = S.names[S.i];
        const rest = S.f.filter((_, t) => t !== S.i);
        if (kind === 'gap') {
            const [a, b] = [most(S.f), least(S.f)];
            if (!once(S.f, a) || !once(S.f, b)) return RETRY;
            return { clue: rc(rng, [
                `The frequency table shows favourite ${S.of}. How many more students chose the most popular answer than the least popular?`,
                `Find the difference between the highest and lowest frequencies in this table of favourite ${S.of}.`,
            ]), ...number(S.f[a] - S.f[b]), worked: `Most: $${S.f[a]}$ (${S.names[a]}); least: $${S.f[b]}$ (${S.names[b]}). $${S.f[a]} - ${S.f[b]} = ${S.f[a] - S.f[b]}$`, diagram };
        }
        if (kind === 'hidden') return { clue: rc(rng, [
            `The frequency table shows the favourite ${S.of} of $${S.T}$ students. What is the frequency of ${who}?`,
            `$${S.T}$ students were asked for their favourite. Find the frequency marked "?" in the table.`,
        ]), ...number(v), worked: `$${rest.join(' + ')} = ${S.T - v}$, and $${S.T} - ${S.T - v} = ${v}$`, diagram: freqTable(S, S.i) };
        if (kind === 'others') return { clue: `The frequency table shows favourite ${S.of}. How many students chose something other than ${who}?`,
            ...number(S.T - v), worked: `$${rest.join(' + ')} = ${S.T - v}$`, diagram };
        const g = gcd(v, S.T);
        if (S.T / g > 30) return RETRY;
        return { clue: rc(rng, [
            `The frequency table shows favourite ${S.of}. What fraction of the students chose ${who}? Give your answer {{constraint:in simplest form}}.`,
            `Use the table to write the number who chose ${who} as a fraction of all the students, {{constraint:in simplest form}}.`,
        ]), ...fraction(v, S.T), worked: `Total: ${added(S)}. ${g === 1 ? `The fraction is $\\frac{${v}}{${S.T}}$, already in simplest form.` : `$\\frac{${v}}{${S.T}} = \\frac{${v / g}}{${S.T / g}}$`}`, diagram };
    },
    // a share of the total, or value × frequency
    Hard(rng) {
        const kind = rc(rng, ['share', 'percent', 'angle', 'scores', 'mean']);
        if (kind === 'share') {
            // A frequency is blank and only its share of the responses is given, so the total comes
            // from the other rows first. (With the total given it is a one-step Medium question.)
            const S = survey(rng, 5, 2, 14), pc = rc(rng, [20, 25, 40]), rest = S.f.filter((_, t) => t !== S.i), known = sum(rest), all = known * 100 / (100 - pc);
            if (!Number.isInteger(all)) return RETRY;
            const who = S.names[S.i];
            return { clue: rc(rng, [
                `The frequency table shows favourite ${S.of}, but the frequency for ${who} is missing. ${who} made up $${pc}\\%$ of all responses. Find the missing frequency.`,
                `$${pc}\\%$ of the students in this survey chose ${who}. Find the missing frequency.`,
            ]), ...number(all - known), worked: `The other answers make $${known}$, which is $${100 - pc}\\%$ of the total, so the total is $${known} \\div ${(100 - pc) / 100} = ${all}$ and the missing frequency is $${all} - ${known} = ${all - known}$`,
            diagram: freqTable(S, S.i) };
        }
        if (kind === 'scores' || kind === 'mean') {
            const S = rc(rng, SCORES), f = Array.from({ length: 4 }, () => ri(rng, 1, 9)), from = ri(rng, 0, 1), xs = f.map((_, t) => t + from), n = sum(f), T = sum(f.map((v, t) => v * xs[t]));
            const terms = f.map((v, t) => `${xs[t]} \\times ${v}`).join(' + '), diagram = { type: 'table', essential: true, head: S.head, rows: xs.map((x, t) => [x, f[t]]) };
            if (kind === 'scores') return { clue: rc(rng, [
                `The frequency table shows ${S.shows}. How many ${S.each} is that altogether?`,
                `Use the frequency table to find the total number of ${S.each} for all $${n}$ ${S.one}s.`,
            ]), ...number(T), worked: `Multiply each number of ${S.each} by its frequency: $${terms} = ${T}$`, diagram };
            const mean = T * 10 / n;
            if (!Number.isInteger(mean)) return RETRY;
            return { clue: rc(rng, [
                `The frequency table shows ${S.shows}. Find the {{concept:mean}} number of ${S.each} per ${S.one}.`,
                `Find the total number of ${S.each}, then the {{concept:mean}} per ${S.one}.`,
            ]), ...number(mean / 10), worked: `Total: $${terms} = ${T}$. There are $${n}$ ${S.one}s, so the mean is $${T} \\div ${n} = ${mean / 10}$`, diagram };
        }
        const S = survey(rng, 5, 2, 18, kind === 'percent' ? rc(rng, [25, 40, 50]) : rc(rng, [30, 36, 40, 45, 60]));
        if (!S) return RETRY;
        const v = S.f[S.i], who = S.names[S.i], diagram = freqTable(S);
        if (kind === 'percent') return { clue: rc(rng, [
            `The frequency table shows favourite ${S.of}. What percentage of the students chose ${who}?`,
            `Find the total frequency, then the percentage of students who chose ${who}.`,
        ]), ...percent(v * 100 / S.T), worked: `Total: ${added(S)}. $\\frac{${v}}{${S.T}} \\times 100 = ${v * 100 / S.T}\\%$`, diagram };
        return { clue: rc(rng, [
            `The data in this frequency table is to be shown on a sector graph. What angle should the ${who} sector have?`,
            `A sector graph will be drawn from this table of favourite ${S.of}. Find the angle for ${who}.`,
        ]), ...degrees(v * 360 / S.T), worked: `Total: ${added(S)}. $\\frac{${v}}{${S.T}} \\times 360 = ${v * 360 / S.T}$°`, diagram };
    },
};

// ---- Dot plots: the student reads the mode, range, total or counts from the drawing (essential) ----
function dotPlot(rng, diff) {
    // A dot plot is drawn (essential); the student reads mode/range/total/counts from it.
    const n = diff === 'Easy' ? 6 : diff === 'Medium' ? 9 : 12;
    const lo = ri(rng, 0, 3), hi = lo + ri(rng, 3, 6);
    const data = Array.from({ length: n }, () => ri(rng, lo, hi)).sort((a, b) => a - b);
    // guarantee both extremes appear so range is well defined
    data[0] = lo; data[data.length - 1] = hi;
    // Medium: plant a clear mode now and then, so "What is the mode?" has a unique answer
    if (diff === 'Medium' && rng() < 0.4) {
        const M = ri(rng, lo + 1, hi - 1);
        data[1] = M; data[2] = M; data[3] = M;
        data.sort((a, b) => a - b);
    }
    const counts = {};
    for (const v of data) counts[v] = (counts[v] || 0) + 1;
    const [what, axis] = rc(rng, [
        ['the number of siblings each student has', 'Number of siblings'],
        ['the goals scored by a team in each match', 'Goals scored'],
        ['the books read by each student this month', 'Books read'],
        ['the pets owned by each student', 'Pets owned'],
    ]);
    const plot = { type: 'dot-plot', essential: true, counts, lo: Math.max(0, lo - 1), hi: hi + 1, title: axis };
    const intro = `The dot plot shows ${what}.`;
    const maxC = Math.max(...Object.values(counts));
    const modes = Object.keys(counts).filter(k => counts[k] === maxC).map(Number);
    // Easy reads one thing off the plot, Medium uses the standard mode/range/count-above,
    // Hard adds a step (a mean, a sum of value × frequency, or a comparison of two counts).
    const kinds = diff === 'Easy' ? ['total', 'count', 'max']
        : diff === 'Medium' ? ['mode', 'range', 'more', 'diff'] : ['mean', 'sum'];
    let want = rc(rng, kinds);
    if (want === 'mode' && modes.length !== 1) want = 'range';
    if (want === 'total') {
        return { clue: `${intro} How many data values are shown in total?`,
            answer: String(n), answerDisplay: `$${n}$`, worked: `Count the dots: $${n}$.`, diagram: plot };
    }
    if (want === 'range') {
        return { clue: `${intro} What is the range?`,
            answer: String(hi - lo), answerDisplay: `$${hi - lo}$`,
            worked: lo === 0 ? `The lowest value is $0$ and the highest is $${hi}$, so the range is $${hi}$.` : `$${hi} - ${lo} = ${hi - lo}$`, diagram: plot };
    }
    if (want === 'count') {
        const vs = Object.keys(counts).map(Number);
        const v = rc(rng, vs);
        return { clue: `${intro} How many data values are equal to $${v}$?`,
            answer: String(counts[v]), answerDisplay: `$${counts[v]}$`,
            worked: `Count the dots above $${v}$: $${counts[v]}$.`, diagram: plot };
    }
    if (want === 'max') {
        return { clue: `${intro} What is the {{constraint:largest}} value shown?`,
            answer: String(hi), answerDisplay: `$${hi}$`,
            worked: `The rightmost dot is at $${hi}$, the largest value.`, diagram: plot };
    }
    if (want === 'more') {
        const v = ri(rng, lo, hi - 1);
        const k = data.filter(x => x > v).length;
        return { clue: `${intro} How many data values are {{constraint:greater than}} $${v}$?`,
            answer: String(k), answerDisplay: `$${k}$`,
            worked: `Count the dots to the right of $${v}$: $${k}$.`, diagram: plot };
    }
    if (want === 'mode') {
        return { clue: `${intro} What is the mode?`,
            answer: String(modes[0]), answerDisplay: `$${modes[0]}$`,
            worked: `The most frequent value is $${modes[0]}$ (appears $${maxC}$ times).`, diagram: plot };
    }
    if (want === 'mean') {
        const sum = data.reduce((s, x) => s + x, 0);
        const mean1 = fixedHU((Math.round((sum / n) * 10) / 10), 1);
        const meanAsk = rc(rng, [
            'What is the {{concept:mean}} of the data values? Give your answer to 1 decimal place.',
            'Find the {{concept:mean}} of the data values, correct to 1 decimal place.',
            'Calculate the {{concept:mean}} of all the data values shown. Give your answer to 1 decimal place.',
            'Work out the {{concept:mean}} of the values in the dot plot, to 1 decimal place.',
            'What is the {{concept:mean}} (average) of the data values? Round your answer to 1 decimal place.',
            'Using every dot, find the {{concept:mean}}, correct to 1 decimal place.',
        ]);
        return { clue: `${intro} ${meanAsk}`,
            answer: mean1, answerDisplay: `$${mean1}$`,
            worked: `The values add to $${sum}$, and $${sum} \\div ${n} \\approx ${mean1}$.`, diagram: plot };
    }
    if (want === 'sum') {
        const sum = data.reduce((s, x) => s + x, 0);
        const sumAsk = rc(rng, [
            'What is the {{constraint:sum}} of all the data values?',
            'Add up every data value shown. What is the {{constraint:sum}}?',
            'Find the {{constraint:sum}} of all the values in the dot plot, counting repeats.',
            'All the data values add up to a total. What is the {{constraint:sum}}?',
            'Calculate the {{constraint:sum}} of every dot on the plot, where each dot is one data value.',
            'Find the {{constraint:sum}} of the data values, including every repeated value.',
        ]);
        return { clue: `${intro} ${sumAsk}`,
            answer: String(sum), answerDisplay: `$${sum}$`,
            worked: `Add every value, counting repeats: $${sum}$.`, diagram: plot };
    }
    // diff: how many more dots sit at one value than at another
    const vals = [];
    for (let v = lo; v <= hi; v++) vals.push(v);
    let pa = null, pb = null;
    for (let t = 0; t < 20 && pa === null; t++) {
        const x = rc(rng, vals), y = rc(rng, vals);
        if ((counts[x] || 0) > (counts[y] || 0)) { pa = x; pb = y; }
    }
    if (pa === null) {
        const sum = data.reduce((s, x) => s + x, 0);
        return { clue: `${intro} What is the {{constraint:sum}} of all the data values?`,
            answer: String(sum), answerDisplay: `$${sum}$`,
            worked: `Add every value, counting repeats: $${sum}$.`, diagram: plot };
    }
    const gap = (counts[pa] || 0) - (counts[pb] || 0);
    return { clue: `${intro} How many more data values have the value $${pa}$ than have the value $${pb}$?`,
        answer: String(gap), answerDisplay: `$${gap}$`,
        worked: `Dots at $${pa}$: $${counts[pa] || 0}$; dots at $${pb}$: $${counts[pb] || 0}$; difference $= ${gap}$.`, diagram: plot };
}

// ---- Types of data ----
// [what is recorded, its type, why]. Hard also uses labels that are written with digits.
const NAMED = [
    ['a person’s eye colour', 'eye colours are names, not amounts'],
    ['the brand of a car', 'car brands are names, not amounts'],
    ['a student’s favourite sport', 'sports are names, not amounts'],
    ['the type of pet a family owns', 'pet types are names, not amounts'],
    ['the language a family speaks at home', 'languages are names, not amounts'],
    ['the way a student travels to school', 'ways of travelling are names'],
    ['the month a person was born in', 'months are names, not amounts'],
];
const LABELS = [
    ['the postcode someone lives in', 'a postcode is a label for a place', 'postcodes'],
    ['the jersey number of a soccer player', 'a jersey number is a label for a player', 'jersey numbers'],
    ['a person’s phone number', 'a phone number is a label for a phone', 'phone numbers'],
    ['the route number of a bus', 'a route number is a label for a route', 'bus route numbers'],
];
const COUNTED = [
    ['the number of siblings a student has', 'siblings are counted in whole numbers'],
    ['the number of goals scored in a match', 'goals are counted in whole numbers'],
    ['the number of books read in a term', 'books are counted in whole numbers'],
    ['the number of pets a family owns', 'pets are counted in whole numbers'],
    ['the number of messages sent in a day', 'messages are counted in whole numbers'],
    ['the number of students in a class', 'students are counted in whole numbers'],
    ['the number of cars in a car park', 'cars are counted in whole numbers'],
];
const MEASURED = [
    ['the mass of a parcel', 'mass is measured and can take any value'],
    ['the time taken to finish a puzzle', 'time is measured and can take any value'],
    ['the height of a plant', 'height is measured and can take any value'],
    ['the temperature of a room', 'temperature is measured on a smooth scale'],
    ['the length of a leaf', 'length is measured and can take any value'],
    ['the distance a student jumps', 'distance is measured and can take any value'],
    ['the amount of water in a tank', 'volume is measured and can take any value'],
];
const oneOf = (rng, lists) => { const k = ri(rng, 0, lists.length - 1), [item, why] = rc(rng, lists[k]); return { item, why, k }; };
const choice = (rng, stem, options, worked) => { const m = mcq(rng, stem, options); return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay, noWorking: true, worked }; };
// The classification and a short model reason (at most 60 characters).
const reason = (clue, kind, why) => ({ clue, ...word(`${capitalise(kind)}: ${why}.`), worked: `This data is ${kind}, because ${why}.` });

const DATA_TYPE = {
    // categorical or numerical
    Easy(rng) {
        const { item, why, k } = oneOf(rng, [[...NAMED, ...LABELS], [...COUNTED, ...MEASURED]]), kind = ['categorical', 'numerical'][k];
        if (rng() < 0.5) return choice(rng, rc(rng, [`Which type of data is ${item}?`, `A class survey records ${item}. Which type of data is this?`, `Choose the correct type of data for ${item}.`]),
            [kind, ['numerical', 'categorical'][k]].map(capitalise), `This data is ${kind}, because ${why}.`);
        return reason(rc(rng, [`Is ${item} categorical or numerical data? Give a reason.`, `Classify ${item} as categorical or numerical data, and give a reason.`,
            `A survey records ${item}. Is this data categorical or numerical? Give a reason.`]), kind, why);
    },
    // numerical data only: counted or measured
    Medium(rng) {
        const { item, why, k } = oneOf(rng, [COUNTED, MEASURED]), kind = ['discrete', 'continuous'][k], other = ['continuous', 'discrete'][k];
        if (rng() < 0.5) return choice(rng, rc(rng, [`A researcher records ${item}. Is this data discrete or continuous?`, `Which type of numerical data is ${item}?`, `Decide whether ${item} is counted or measured. Which type of data is it?`]),
            [kind, other].map(capitalise), `This data is ${kind}, because ${why}.`);
        return reason(rc(rng, [`Numerical data can be discrete or continuous. Which type is ${item}? Give a reason.`, `Classify ${item} as discrete or continuous data, and give a reason.`,
            `A researcher records ${item}. State whether the data is discrete or continuous, and give a reason.`]), kind, why);
    },
    // two decisions: is it an amount at all, then is it counted or measured
    Hard(rng) {
        const kinds = ['categorical', 'discrete', 'continuous'], form = rc(rng, ['reason', 'reason', 'type', 'item', 'wrong', 'two']);
        const pools = [[...NAMED.slice(0, 3), ...LABELS, ...LABELS], COUNTED, MEASURED], { item, why, k } = oneOf(rng, pools), kind = kinds[k];
        if (form === 'reason') return reason(rc(rng, [`Is ${item} categorical, discrete or continuous data? Give a reason.`,
            `Classify ${item} as categorical, discrete or continuous data, and give a reason.`, `State whether ${item} is categorical, discrete or continuous data. Give a reason.`]), kind, why);
        if (form === 'type') return choice(rng, `A school keeps a record of ${item}. Is this categorical, discrete or continuous data?`,
            [kind, ...kinds.filter(t => t !== kind)].map(capitalise), `This data is ${kind}, because ${why}.`);
        if (form === 'item') {
            const from = (t, n) => shuffled(rng, pools[t].slice(0, 7)).slice(0, n).map(x => capitalise(x[0])), rest = [0, 1, 2].filter(t => t !== k);
            return choice(rng, `Which of these is an example of ${k ? `${kind} numerical` : kind} data?`, [capitalise(item), ...from(rest[0], 2), ...from(rest[1], 1)], `${capitalise(item)} is ${kind}: ${why}.`);
        }
        if (form === 'wrong') {
            const [, says, plural] = rc(rng, LABELS), who = rc(rng, ['Mia', 'Tom', 'Ava', 'Sam', 'Zara', 'Leo']);
            return { clue: rc(rng, [`${who} says that ${plural} are numerical data because they are written with digits. Is ${who} correct? Give a reason.`,
                `${who} plans to find the mean of some ${plural}. Explain why this makes no sense.`]), ...word(`Categorical: ${says}.`),
            worked: `The digits are not an amount: ${says}. So the data is categorical.` };
        }
        const [a, wa] = rc(rng, COUNTED), [b, wb] = rc(rng, MEASURED), flip = rng() < 0.5, [x, y] = flip ? [b, a] : [a, b];
        return { clue: `A survey records ${x} and ${y}. Which of these is discrete data and which is continuous?`,
            ...word(`The ${flip ? 'second' : 'first'} is discrete and the ${flip ? 'first' : 'second'} is continuous.`), worked: `${capitalise(wa)}, so that data is discrete. ${capitalise(wb)}, so that data is continuous.` };
    },
};

// ---- Choosing a display ----
const [COLUMN, SECTOR, LINE, DOT, HIST, STEM, BAR] = ['column graph', 'sector (pie) graph', 'line graph', 'dot plot', 'histogram', 'stem-and-leaf plot', 'divided bar graph'];
const suits = (rng, stem, type, others, worked) => choice(rng, stem, [type, ...others.filter(t => t !== type)].map(capitalise), worked);
const DAY = ['6 am', '9 am', 'Noon', '3 pm', '6 pm'];
// A small graph to recognise, or one that does not suit its data.
function graphOf(rng, type) {
    const S = survey(rng, 4, 2, 9), points = S.names.map((x, t) => ({ x, v: S.f[t] }));
    return {
        [COLUMN]: () => ({ type: 'data-graph', kind: 'column', step: 2, top: 10, yTitle: 'Students', points }),
        [LINE]: () => ({ type: 'data-graph', kind: 'line', step: 5, top: 25, yTitle: '°C', points: [8, 14, 21, 23, 17].map((v, t) => ({ x: DAY[t], v: v + ri(rng, -2, 2) })) }),
        [SECTOR]: () => ({ type: 'sector-graph', parts: points.map(p => ({ name: p.x, share: p.v })) }),
        [BAR]: () => ({ type: 'divided-bar', parts: ['Rent', 'Food', 'Travel', 'Savings'].map((name, t) => ({ name, share: [35, 25, 20, 20][t] + (t % 2 ? -1 : 1) * ri(rng, 0, 3) })), total: '100%' }),
        [DOT]: () => { const counts = {}; for (let v = 1; v <= 6; v++) counts[v] = ri(rng, v % 3 ? 1 : 2, 4); return { type: 'dot-plot', counts, lo: 0, hi: 7, title: 'Goals scored' }; },
        [STEM]: () => ({ type: 'stem-leaf', key: '2 | 1 = 21', rows: [1, 2, 3, 4].map(stem => ({ stem, leaves: Array.from({ length: ri(rng, 2, 4) }, () => ri(rng, 0, 9)).sort((a, b) => a - b) })) }),
    }[type]();
}
// Each has a drawing that does not suit its data, the display that would, and why.
const UNSUITED = [
    (rng) => {
        const S = survey(rng, 5, 2, 9), travel = rng() < 0.3, names = travel ? shuffled(rng, ['Bus', 'Car', 'Walk', 'Bike', 'Train']) : S.names;
        return { is: LINE, of: travel ? 'how students travel to school' : `favourite ${S.of}`, better: COLUMN, why: 'the line joins groups that have no order',
            diagram: { type: 'data-graph', kind: 'line', step: 2, top: 10, yTitle: 'Students', points: names.map((x, t) => ({ x, v: S.f[t] })) } };
    },
    (rng) => ({ is: SECTOR, of: 'the temperature through one day', better: LINE, why: 'temperatures are not parts of a whole',
        diagram: { type: 'sector-graph', parts: DAY.map((name, t) => { const v = [8, 14, 21, 23, 17][t] + ri(rng, -2, 2); return { name, share: v, s: `${v}°` }; }) } }),
    (rng) => { const names = shuffled(rng, ['Ava', 'Ben', 'Kai', 'Mia', 'Zoe']).slice(0, 4); return { is: SECTOR, of: 'the heights of four friends', better: COLUMN, why: 'heights are not parts of a whole',
        diagram: { type: 'sector-graph', parts: names.map(name => { const v = ri(rng, 140, 175); return { name, share: v, s: `${v}` }; }) } }; },
];

const GRAPH_CHOICE = {
    // recognise a graph, or match a familiar purpose to one of three
    Easy(rng) {
        if (rng() < 0.35) {
            const type = rc(rng, [COLUMN, LINE, SECTOR, BAR, DOT, STEM]), others = shuffled(rng, [COLUMN, LINE, SECTOR, BAR, DOT, STEM].filter(t => t !== type)).slice(0, 3);
            return { ...suits(rng, rc(rng, ['What type of graph is this?', 'Name the type of display shown.', 'Which name matches this display?']), type, others, `This display is a ${type}.`),
                diagram: { ...graphOf(rng, type), essential: true } };
        }
        const [purpose, type] = rc(rng, [
            ['how many students chose each favourite colour, so the colours can be compared', COLUMN],
            ['how many students own each kind of pet, so the pets can be compared', COLUMN],
            ['how the temperature changes over a day', LINE],
            ['a plant’s height, measured each week', LINE],
            ['what part of the whole school is in each house team', SECTOR],
            ['what part of the whole budget is spent in each category', SECTOR],
        ]);
        return suits(rng, `${rc(rng, ['Which graph best displays', 'Which type of graph would be most suitable to show', 'What type of graph best shows'])} ${purpose}?`, type, [COLUMN, SECTOR, LINE], `A ${type} is the most suitable display here.`);
    },
    // reason from what the graph must show
    Medium(rng) {
        const time = 'shows change over time', parts = 'shows each part as a share of the whole', spread = 'shows every value and how the data is spread', compare = 'compares separate categories';
        const [purpose, type, why] = rc(rng, [
            ['how a plant’s height grows over several weeks', LINE, time],
            ['how the temperature changes through a day', LINE, time],
            ['the number of visitors to a museum each month for a year', LINE, time],
            ['the balance of a savings account at the end of each month', LINE, time],
            ['the marks each student scored in a test, so the spread of the scores is visible', DOT, spread],
            ['the heights of 20 students, measured to the nearest centimetre, so every value is visible', DOT, spread],
            ['the number of minutes each student spent on homework, so every value is visible', DOT, spread],
            ['the share of a family’s budget spent on food, rent and transport', SECTOR, parts],
            ['what share of a class walks, rides or catches the bus to school', SECTOR, parts],
            ['how a day’s 24 hours are split between sleep, school and other activities', SECTOR, parts],
            ['how many students chose each sport, so the sports can be compared', COLUMN, compare],
            ['how many goals each team scored in a season, so the teams can be compared', COLUMN, compare],
            ['the number of votes each candidate received, so the candidates can be compared', COLUMN, compare],
        ]);
        return suits(rng, rc(rng, [`Which graph is the best choice to show ${purpose}?`, `A teacher wants a graph to show ${purpose}. Which graph should be used?`,
            `Which graph would most clearly show ${purpose}?`, `Choose the most suitable graph to show ${purpose}.`]), type, [COLUMN, SECTOR, LINE, DOT], `A ${type} ${why}.`);
    },
    // decide what kind of data it is first, or say why a drawn graph does not suit its data
    Hard(rng) {
        if (rng() < 0.45) {
            const U = rc(rng, [UNSUITED[0], ...UNSUITED])(rng), who = rc(rng, ['Mia', 'Tom', 'Ava', 'Sam', 'Zara', 'Leo']);
            return { clue: rc(rng, [`${who} drew this ${U.is} to show ${U.of}. Name a more suitable graph and give a reason.`,
                `This graph shows ${U.of}. Explain why a ${U.is} does not suit the data, and name a better one.`,
                `Which type of graph should ${who} have used to show ${U.of}? Give a reason.`]), ...word(`${capitalise(U.better)}: ${U.why}.`),
            worked: `A ${U.is} does not suit this data, because ${U.why}. A ${U.better} would be better.`, diagram: { ...U.diagram, essential: true } };
        }
        const [desc, type, wrong, why] = rc(rng, [
            ['the masses of $40$ parcels, measured to one decimal place and grouped into intervals of 5 kg', HIST, [COLUMN, SECTOR, LINE], 'the masses are continuous and grouped into intervals, so the bars touch in a histogram'],
            ['the number of siblings each of $30$ students has, where every count is a whole number from 0 to 6', COLUMN, [HIST, LINE, SECTOR], 'the counts are ungrouped whole numbers, so separate bars with gaps make a column graph'],
            ['the share of $200$ votes that each candidate received, so each candidate’s part of the whole is visible', SECTOR, [COLUMN, LINE, HIST], 'each candidate is a part of one whole, so a sector graph is the best choice'],
            ['the temperature, recorded every hour from 6 am to 6 pm, so the trend through the day can be followed', LINE, [COLUMN, HIST, SECTOR], 'the temperature is measured over time, so a line graph shows the change'],
            ['the times, in seconds, of $12$ runners, where every individual time should still be visible', DOT, [HIST, SECTOR, LINE], 'a dot plot keeps every individual value visible for a small set of data'],
            ['the number of books sold in each of five genres, so the genres can be compared', COLUMN, [HIST, LINE, SECTOR], 'the genres are separate categories, so a column graph compares them'],
        ]);
        return suits(rng, rc(rng, [`Which graph is the most suitable to display ${desc}?`, `A teacher records ${desc}. Which graph should be used?`,
            `Choose the best graph to display ${desc}.`, `Which graph would most clearly show ${desc}?`]), type, wrong, `${capitalise(why)}.`);
    },
};

const OPS = {
    'frequency-total': (rng, diff) => FREQUENCY[diff](rng), tally: (rng, diff) => TALLY[diff](rng), 'dot-plot-read': dotPlot,
    'graph-choice': (rng, diff) => GRAPH_CHOICE[diff](rng), 'data-type': (rng, diff) => DATA_TYPE[diff](rng),
};
export function genDataViz(rng, diff, allowedOps) {
    const pool = Object.keys(OPS).filter(k => allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = pickOp(rng, pool);
    return retry(() => OPS[op](rng, diff), 60);
}
