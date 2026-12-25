// =============================================================
// generators/topics/statistics/probability.js
// Probability: theoretical and experimental probability, complements,
// multi-step events, replacement, tree diagrams and sample-space grids,
// Venn diagrams, two-way tables and conditional probability.
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3b).
// =============================================================

import { coprimeNum, eqChain, fracStr, mcq, rc, ri, round, simplify } from '../../genUtils.js';
import { RETRY, retry } from '../../shared/retry.js';
import { pickOp } from '../../shared/opPicker.js';

// Experiments for relative frequency: what was done, the outcomes, and the heading of the results table.
const trials = (many, trialsName, of, head, labels) => ({ many, did: (n) => many.replace('several times', `$${n}$ times`), trials: trialsName, of, head, labels });
const TWO_WAY_TRIALS = [
    trials('A coin was tossed several times', 'tosses', 'of a coin', 'Result', ['Heads', 'Tails']),
    trials('A drawing pin was dropped several times', 'drops', 'of a drawing pin', 'It landed', ['Point up', 'Point down']),
    trials('A netball player shot several times', 'shots', 'at goal', 'Result', ['Goal', 'Miss']),
    trials('A spinner was spun several times', 'spins', 'of a spinner', 'Colour', ['Red', 'Blue']),
];
const TRIALS = [
    trials('A spinner was spun several times', 'spins', 'of a spinner', 'Colour', ['Red', 'Blue', 'Green']),
    trials('A four-sided die was rolled several times', 'rolls', 'of a four-sided die', 'Number', ['1', '2', '3', '4']),
    trials('A card was drawn from a set and put back several times', 'draws', 'from a set of cards', 'Card', ['A', 'B', 'C', 'D']),
    trials('A paper cup was tossed several times', 'tosses', 'of a paper cup', 'It landed', ['Up', 'Down', 'Side']),
];
// An event and its opposite, as whole sentences.
const OPPOSITES = [
    ['it rains tomorrow', 'it does {{constraint:not}} rain tomorrow'], ['a bus is on time', 'the bus is {{constraint:not}} on time'], ['a student passes a test', 'the student does {{constraint:not}} pass'],
    ['a light globe lasts a year', 'the globe does {{constraint:not}} last a year'], ['a team wins its next game', 'the team does {{constraint:not}} win'], ['a seed grows', 'the seed does {{constraint:not}} grow'],
];

export function genProbability(rng, diff, allowedOps) {
    return retry(() => genProbabilityOnce(rng, diff, allowedOps), 100);
}

function genProbabilityOnce(rng, diff, allowedOps) {
    const OPS = ['theoretical', 'experimental', 'complementary', 'multi-event', 'replacement',
                 'conditional', 'venn', 'two-way'];
    const pool = OPS.filter(k => allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = pickOp(rng, pool);

    const cap = (w) => w[0].toUpperCase() + w.slice(1);
    // simplified-fraction answer fields for a favourable / total pair (always a proper fraction)
    const pf = (fav, tot) => {
        const s = simplify(fav, tot);
        return { s, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$` };
    };

    // ---- conditional probability P(A|B) = n(A∩B)/n(B)  (MA5-PRO-P-01) ----
    // Easy: read a two-way table; Medium: counts in a group (both P(A|B) and P(B|A));
    // Hard: "given not", or conditional from probabilities.
    if (op === 'conditional') {
        if (diff === 'Easy') {
            const [A, B] = rc(rng, [['netball', 'basketball'], ['soccer', 'cricket'], ['tennis', 'swimming'], ['hockey', 'volleyball']]);
            const both = ri(rng, 4, 12), onlyA = ri(rng, 3, 12), onlyB = ri(rng, 3, 12), none = ri(rng, 3, 12);
            const T = both + onlyA + onlyB + none;
            const aGivenB = rng() < 0.5;            // P(A|B) or P(B|A)
            const [given, find] = aGivenB ? [B, A] : [A, B];
            const nGiven = aGivenB ? both + onlyB : both + onlyA;
            const p = pf(both, nGiven);
            const lead = rc(rng, [
                `In a year group of $${T}$ students, the two-way table shows how many play ${A} and ${B}.`,
                `The two-way table shows how many of the $${T}$ students in a year group play ${A} and ${B}.`,
                `A year group of $${T}$ students was asked which sports they play. The two-way table shows how many play ${A} and ${B}.`,
            ]);
            return { clue: `${lead} Given that a student plays ${given}, find the probability that they also play ${find}.`,
                answer: p.answer, answerDisplay: p.answerDisplay,
                worked: `Only the ${nGiven} students who play ${given} count: $P = \\frac{${both}}{${nGiven}} = \\frac{${p.s.n}}{${p.s.d}}$`,
                diagram: { type: 'table', essential: true, head: ['', cap(B), `Not ${B}`, 'Total'],
                    rows: [[cap(A), both, onlyA, both + onlyA], [`Not ${A}`, onlyB, none, onlyB + none], ['Total', both + onlyB, onlyA + none, T]] } };
        }
        const [subjA, subjB] = rc(rng, [['History', 'Geography'], ['Music', 'Art'], ['French', 'Spanish'], ['Science', 'Drama']]);
        let total, both, nA, nB;
        do {
            total = rc(rng, [80, 100, 120, 150]);
            both = ri(rng, 10, 25);
            nA = both + ri(rng, 10, 30); nB = both + ri(rng, 10, 30);
        } while (nA + nB - both >= total);
        const venn = { type: 'venn', labels: [subjA, subjB], total, sets: { a: nA, b: nB }, regions: { a: '?', ab: both, b: '?', out: '?' } };
        const intro = `In a group of $${total}$ students, $${nA}$ study ${subjA}, $${nB}$ study ${subjB}, and $${both}$ study both.`;
        if (diff === 'Medium') {
            const aGivenB = rng() < 0.5;
            const [given, find, nGiven] = aGivenB ? [subjB, subjA, nB] : [subjA, subjB, nA];
            const p = pf(both, nGiven);
            return { clue: `${intro} Given that a student studies ${given}, find the probability that they also study ${find}.`,
                answer: p.answer, answerDisplay: p.answerDisplay,
                worked: `$P = \\frac{n(\\text{both})}{n(${given})} = \\frac{${both}}{${nGiven}} = \\frac{${p.s.n}}{${p.s.d}}$`, diagram: venn };
        }
        const hardKind = rng();
        if (hardKind >= 0.8) return _condTreeReverse(rng);
        if (hardKind >= 0.65) return _condAndRule(rng);
        if (hardKind >= 0.5) return _condMissingCount(rng);
        if (hardKind < 0.25) {
            // given NOT: P(A | B′) = n(A only) / n(not B)
            const aGivenNotB = rng() < 0.5;
            const [given, find, nGiven, nFind] = aGivenNotB ? [subjB, subjA, nB, nA] : [subjA, subjB, nA, nB];
            const fav = nFind - both, tot = total - nGiven;
            const p = pf(fav, tot);
            return { clue: `${intro} Given that a student does {{constraint:not}} study ${given}, find the probability that they study ${find}.`,
                answer: p.answer, answerDisplay: p.answerDisplay,
                worked: `Not ${given}: $${total} - ${nGiven} = ${tot}$; ${find} only: $${nFind} - ${both} = ${fav}$; $P = \\frac{${fav}}{${tot}} = \\frac{${p.s.n}}{${p.s.d}}$`, diagram: venn };
        }
        // from probabilities (hundredths): P(A), P(B), P(A∩B)
        let a, b, ab, tries = 0;
        do {
            a = 5 * ri(rng, 4, 18); b = 5 * ri(rng, 4, 18); ab = 5 * ri(rng, 1, Math.min(a, b) / 5 - 1); tries++;
        } while (tries < 200 && (a + b - ab > 100 || ab >= Math.min(a, b)));
        if (tries >= 200) { a = 60; b = 50; ab = 30; }
        const dec = (v) => String(v / 100);
        const bGivenA = rng() < 0.5;
        const [num, den] = [ab, bGivenA ? a : b];
        const p = pf(num, den);
        return { clue: `Events $A$ and $B$ have $P(A) = ${dec(a)}$, $P(B) = ${dec(b)}$ and $P(A \\cap B) = ${dec(ab)}$. Given that ${bGivenA ? '$A$' : '$B$'} has occurred, find the probability that ${bGivenA ? '$B$' : '$A$'} also occurs.`,
            answer: p.answer, answerDisplay: p.answerDisplay,
            worked: `$P(${bGivenA ? 'B|A' : 'A|B'}) = \\frac{P(A \\cap B)}{P(${bGivenA ? 'A' : 'B'})} = \\frac{${dec(ab)}}{${dec(den)}} = \\frac{${p.s.n}}{${p.s.d}}$` };
    }

    // ---- Venn diagrams: Easy read a region; Medium union / complement / "but not";
    // Hard conditional probability read from the diagram ----
    if (op === 'venn') {
        let total, both, nA, nB;
        do {
            total = rc(rng, [50, 80, 100, 120]);
            both = ri(rng, 8, 20);
            nA = both + ri(rng, 10, 25); nB = both + ri(rng, 10, 25);
        } while (nA + nB - both >= total);
        const union = nA + nB - both;
        const onlyA = nA - both, onlyB = nB - both, out = total - union;
        const [labelA, labelB] = rc(rng, [['football', 'basketball'], ['tennis', 'cricket'], ['coffee', 'tea'], ['maths', 'science'], ['cats', 'dogs'], ['swimming', 'cycling'], ['drawing', 'painting']]);
        const full = { type: 'venn', essential: true, labels: [cap(labelA), cap(labelB)], total, regions: { a: onlyA, ab: both, b: onlyB, out } };
        const partial = { type: 'venn', labels: [cap(labelA), cap(labelB)], total, sets: { a: nA, b: nB }, regions: { a: '?', ab: both, b: '?', out: '?' } };
        const survey = `The Venn diagram shows the results of a survey of $${total}$ people.`;
        if (diff === 'Easy') {
            const easyKind = rng();
            if (easyKind >= 0.7) return _vennMissing(rng, labelA, labelB, total, full);
            if (easyKind >= 0.4) return _vennCount(rng, labelA, labelB, total, full);
            // read the count straight off the diagram
            const asks = [
                { d: `likes ${labelA} {{constraint:only}}`, v: onlyA }, { d: `likes ${labelB} {{constraint:only}}`, v: onlyB },
                { d: `likes {{constraint:both}}`, v: both }, { d: `likes {{constraint:neither}}`, v: out },
                { d: `likes ${labelA} (in total)`, v: nA },
            ];
            const pick = rc(rng, asks);
            const p = pf(pick.v, total);
            return { clue: `${survey} Find the probability that a person chosen at random ${pick.d}.`,
                answer: p.answer, answerDisplay: p.answerDisplay,
                worked: `$P = \\frac{${pick.v}}{${total}} = \\frac{${p.s.n}}{${p.s.d}}$`, diagram: full };
        }
        if (diff === 'Medium') {
            const asks = [
                { d: `likes ${labelA} {{constraint:or}} ${labelB}`, v: union, w: `$n(A \\cup B) = ${nA} + ${nB} - ${both} = ${union}$` },
                { d: `likes {{constraint:neither}} ${labelA} {{constraint:nor}} ${labelB}`, v: out, w: `$n(A \\cup B) = ${union}$, so neither $= ${total} - ${union} = ${out}$` },
                { d: `does {{constraint:not}} like ${labelA}`, v: total - nA, w: `$n(A') = ${total} - ${nA} = ${total - nA}$` },
                { d: `likes ${labelB} but {{constraint:not}} ${labelA}`, v: onlyB, w: `$n(B \\cap A') = ${nB} - ${both} = ${onlyB}$` },
            ];
            const pick = rc(rng, asks);
            const p = pf(pick.v, total);
            const work = `${pick.w}; $P = \\frac{${pick.v}}{${total}} = \\frac{${p.s.n}}{${p.s.d}}$`;
            if (rng() < 0.5) {
                return { clue: `${survey} Find the probability that a person chosen at random ${pick.d}.`,
                    answer: p.answer, answerDisplay: p.answerDisplay, worked: work, diagram: full };
            }
            return { clue: `In a survey of $${total}$ people, $${nA}$ like ${labelA}, $${nB}$ like ${labelB}, and $${both}$ like both. Find the probability that a person chosen at random ${pick.d}.`,
                answer: p.answer, answerDisplay: p.answerDisplay, worked: work, diagram: partial };
        }
        // Hard: conditional probability from the Venn diagram
        const kind = ri(rng, 0, 2);
        let clue, fav, tot, why;
        if (kind === 0) {
            clue = `Given that a person likes ${labelA}, find the probability that they also like ${labelB}.`;
            fav = both; tot = nA; why = `The ${nA} people who like ${labelA} form the new sample space.`;
        } else if (kind === 1) {
            clue = `Given that a person likes ${labelB}, find the probability that they also like ${labelA}.`;
            fav = both; tot = nB; why = `The ${nB} people who like ${labelB} form the new sample space.`;
        } else {
            clue = `Given that a person does {{constraint:not}} like ${labelB}, find the probability that they like ${labelA}.`;
            fav = onlyA; tot = onlyA + out; why = `Outside ${cap(labelB)}: $${onlyA} + ${out} = ${tot}$ people.`;
        }
        const p = pf(fav, tot);
        return { clue: `${survey} ${clue}`,
            answer: p.answer, answerDisplay: p.answerDisplay,
            worked: `${why} $P = \\frac{${fav}}{${tot}} = \\frac{${p.s.n}}{${p.s.d}}$`, diagram: full };
    }

    // ---- two-way tables: Easy a single cell; Medium "or" / complement; Hard "given that" ----
    if (op === 'two-way') {
        const bt = ri(rng, 8, 18), bn = ri(rng, 5, 15);   // boys tennis / not
        const gt = ri(rng, 6, 16), gn = ri(rng, 5, 15);   // girls tennis / not
        const total = bt + bn + gt + gn;
        const table = { type: 'table', essential: true, head: ['', 'Plays tennis', 'Does not', 'Total'],
            rows: [['Boys', bt, bn, bt + bn], ['Girls', gt, gn, gt + gn], ['Total', bt + gt, bn + gn, total]] };
        // The total sits in the clue so each question's text is unique (the
        // table alone carries the numbers); several leads vary the context.
        const lead = rc(rng, [
            `The two-way table shows how many of the $${total}$ students at a sports camp play tennis.`,
            `$${total}$ students at a camp were asked whether they play tennis. The two-way table shows the results.`,
            `A group of $${total}$ students was surveyed about tennis, and the results are in the two-way table.`,
            `The two-way table records $${total}$ students from two classes and whether each one plays tennis.`,
        ]);
        if (diff === 'Easy') {
            const cells = [
                { d: `a boy who plays tennis`, v: bt },
                { d: `a girl who plays tennis`, v: gt },
                { d: `a boy who does not play tennis`, v: bn },
                { d: `a student who plays tennis`, v: bt + gt },
            ];
            const pick = rc(rng, cells);
            const p = pf(pick.v, total);
            return { clue: `${lead} A student is chosen at random. Find the probability of choosing ${pick.d}.`,
                answer: p.answer, answerDisplay: p.answerDisplay,
                worked: `Total $= ${total}$; $${eqChain('P', `\\frac{${pick.v}}{${total}}`, `\\frac{${p.s.n}}{${p.s.d}}`)}$`, diagram: table };
        }
        if (diff === 'Medium') {
            const cells = [
                { d: `a student who is a boy or plays tennis`, v: bt + bn + gt, w: `Boys $${bt + bn}$ + girls who play $${gt}$` },
                { d: `a student who is a girl or does not play tennis`, v: gt + gn + bn, w: `Girls $${gt + gn}$ + boys who do not play $${bn}$` },
                { d: `a student who does {{constraint:not}} play tennis`, v: bn + gn, w: `$${bn} + ${gn}$` },
                { d: `a girl`, v: gt + gn, w: `$${gt} + ${gn}$` },
            ];
            const pick = rc(rng, cells);
            const p = pf(pick.v, total);
            return { clue: `${lead} A student is chosen at random. Find the probability of choosing ${pick.d}.`,
                answer: p.answer, answerDisplay: p.answerDisplay,
                worked: `${pick.w} $= ${pick.v}$ out of $${total}$: $P = \\frac{${p.s.n}}{${p.s.d}}$`, diagram: table };
        }
        const cond = [
            { c: 'Given that a student plays tennis, find the probability that the student is a girl.', fav: gt, tot: bt + gt },
            { c: 'Given that a student is a girl, find the probability that the student plays tennis.', fav: gt, tot: gt + gn },
            { c: 'Given that a student is a boy, find the probability that the student does not play tennis.', fav: bn, tot: bt + bn },
            { c: 'Given that a student does not play tennis, find the probability that the student is a boy.', fav: bn, tot: bn + gn },
        ];
        const pick = rc(rng, cond);
        const p = pf(pick.fav, pick.tot);
        return { clue: `${lead} ${pick.c}`,
            answer: p.answer, answerDisplay: p.answerDisplay,
            worked: `Restrict to the given group of $${pick.tot}$ students: $${eqChain('P', `\\frac{${pick.fav}}{${pick.tot}}`, `\\frac{${p.s.n}}{${p.s.d}}`)}$`, diagram: table };
    }

    // ---- experimental / relative frequency (MA4-PRO-C-01) ----
    if (op === 'experimental') {
        const EX = rc(rng, diff === 'Easy' ? TWO_WAY_TRIALS : TRIALS), labels = EX.labels;
        // A round number of trials, split so that every outcome happens a fair share of the time.
        const total = rc(rng, diff === 'Easy' ? [20, 24, 25, 30, 36, 40, 45, 50] : [50, 60, 75, 80, 90, 100, 120, 125, 150, 180, 200]);
        const least = Math.ceil(total / (labels.length * 2)), freqs = labels.slice(1).map(() => ri(rng, least, Math.floor(1.4 * total / labels.length)));
        freqs.push(total - freqs.reduce((a, b) => a + b, 0));
        if (freqs[freqs.length - 1] < least) return RETRY;
        const i = ri(rng, 0, labels.length - 1);
        const fav = freqs[i];
        const table = { type: 'table', essential: true, head: [EX.head, ...labels], rows: [['Frequency', ...freqs]] };
        if (diff === 'Hard') {
            // Hard: reverse (find the number of trials from a given relative frequency) or
            // multi-step (update the relative frequency after more trials). Neither is the
            // Medium table or expected-count wording.
            if (rng() < 0.5) {
                let q = ri(rng, 2, 9), p = ri(rng, 1, q - 1), guard = 0;
                while (simplify(p, q).d !== q && guard++ < 50) { q = ri(rng, 2, 9); p = ri(rng, 1, q - 1); }
                const k = ri(rng, 3, 15);
                const trials = q * k, count = p * k;
                const phR = rc(rng, [
                    `${EX.many}. The outcome "${labels[i]}" occurred $${count}$ times, and its relative frequency was $\\frac{${p}}{${q}}$. How many ${EX.trials} were there altogether?`,
                    `${EX.many}. "${labels[i]}" came up $${count}$ times. If its relative frequency was $\\frac{${p}}{${q}}$, find the total number of ${EX.trials}.`,
                    `${EX.many}. A relative frequency of $\\frac{${p}}{${q}}$ was recorded for "${labels[i]}", which occurred $${count}$ times. Find the number of ${EX.trials}.`,
                ]);
                return {
                    clue: phR,
                    answer: String(trials),
                    answerDisplay: `$${trials}$`,
                    // Divide by the fraction with \div, not a nested \frac: the PDF text
                    // converter flattens a nested fraction to "28/(45)".
                    worked: `Total $= ${count} \\div \\frac{${p}}{${q}} = ${count} \\times \\frac{${q}}{${p}} = ${trials}$ ${EX.trials}`,
                };
            }
            const N = ri(rng, 2, 6) * 10, M = Math.round(N * fav / total) + ri(rng, -4, 4);
            if (M < 2 || M > N - 2) return RETRY;
            const T2 = total + N, F2 = fav + M;
            const sH = simplify(F2, T2);
            const phU = rc(rng, [
                `${EX.did(total)}, and "${labels[i]}" occurred $${fav}$ times. In $${N}$ more ${EX.trials} it occurred $${M}$ more times. Find the overall relative frequency of "${labels[i]}" as a fraction in simplest form.`,
                `After $${total}$ ${EX.trials} ${EX.of}, "${labels[i]}" had appeared $${fav}$ times. A further $${N}$ ${EX.trials} gave "${labels[i]}" another $${M}$ times. Give the new relative frequency as a fraction in simplest form.`,
                `"${labels[i]}" was the result of $${fav}$ out of $${total}$ ${EX.trials} ${EX.of}. Then $${N}$ more ${EX.trials} are done and "${labels[i]}" appears $${M}$ times. Write the overall relative frequency as a simplified fraction.`,
            ]);
            return {
                clue: phU,
                answer: fracStr(sH.n, sH.d),
                answerDisplay: `$\\frac{${sH.n}}{${sH.d}}$`,
                worked: `New total $= ${total} + ${N} = ${T2}$; new frequency $= ${fav} + ${M} = ${F2}$; $\\frac{${F2}}{${T2}} = \\frac{${sH.n}}{${sH.d}}$`,
            };
        }
        if (diff !== 'Easy' && rng() < 0.5) {
            // expected count in N further trials using the relative frequency
            const N = ri(rng, 2, 6) * 100;
            const expected = Math.round((fav / total) * N);
            return {
                clue: rc(rng, [
                    `${EX.did(total)}. The table shows the results. Based on this, how many times would you expect "${labels[i]}" in the next $${N}$ ${EX.trials}? Give your answer to the nearest whole number.`,
                    `The table shows the results of $${total}$ ${EX.trials} ${EX.of}. Predict the number of times "${labels[i]}" will occur in the next $${N}$ ${EX.trials}, to the nearest whole number.`,
                ]),
                answer: String(expected),
                answerDisplay: `$${expected}$`,
                worked: `Relative frequency $= \\frac{${fav}}{${total}}$, so expected $= \\frac{${fav}}{${total}} \\times ${N} \\approx ${expected}$`,
                diagram: table,
            };
        }
        const s = simplify(fav, total);
        return {
            clue: rc(rng, [
                `${EX.did(total)}. The table shows the results. Find the {{concept:relative frequency}} (experimental probability) of "${labels[i]}".`,
                `The table shows the results of $${total}$ ${EX.trials} ${EX.of}. What is the {{concept:relative frequency}} of "${labels[i]}"?`,
            ]),
            answer: fracStr(s.n, s.d),
            answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
            worked: `Relative frequency $${eqChain('= \\frac{\\text{frequency}}{\\text{total}}', `\\frac{${fav}}{${total}}`, `\\frac{${s.n}}{${s.d}}`)}$`,
            diagram: table,
        };
    }

    if (op === 'theoretical') {
        if (diff === 'Easy') {
            const variant = ri(rng, 0, 2);
            if (variant === 0) {
                const fav = ri(rng, 1, 5), other = ri(rng, 2, 8);
                const total = fav + other;
                const colour = rc(rng, ['red', 'blue', 'green', 'yellow', 'purple']);
                const other_colour = rc(rng, ['blue', 'green', 'orange', 'white'].filter(c => c !== colour));
                const s = simplify(fav, total);
                const ph = rc(rng, [
                    `A bag contains $${fav}$ ${colour} and $${other}$ ${other_colour} marbles. Find the probability of picking a ${colour} marble.`,
                    fav === 1
                        ? `There is $1$ ${colour} marble and there are $${other}$ ${other_colour} marbles in a bag. Find the probability of selecting a ${colour} marble.`
                        : `There are $${fav}$ ${colour} and $${other}$ ${other_colour} marbles in a bag. Find the probability of selecting a ${colour} marble.`,
                ]);
                return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                    worked: `$${fav}$ of the $${total}$ marbles ${fav === 1 ? 'is' : 'are'} ${colour}: $${eqChain('P', `\\frac{${fav}}{${total}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
            }
            if (variant === 1) {
                const sides = rc(rng, [6, 8, 10]);
                const target = rc(rng, ['even', 'odd', 'greater than 3', 'less than 4']);
                let fav;
                if (target === 'even') fav = Math.floor(sides / 2);
                else if (target === 'odd') fav = Math.ceil(sides / 2);
                else if (target === 'greater than 3') fav = sides - 3;
                else fav = 3;
                const s = simplify(fav, sides);
                const spin = rng() < 0.5;
                const ph = spin
                    ? `A spinner has $${sides}$ equal sections numbered 1 to $${sides}$. Find P(${target}).`
                    : `A fair $${sides}$-sided die is rolled. Find P(${target}).`;
                return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                    worked: `$${fav}$ of the $${sides}$ equally likely numbers ${fav === 1 ? 'is' : 'are'} ${target}: $${eqChain('P', `\\frac{${fav}}{${sides}}`, `\\frac{${s.n}}{${s.d}}`)}$`,
                    diagram: spin ? { type: 'spinner', sectors: Array.from({ length: sides }, (_, i) => ({ label: i + 1 })) } : undefined };
            }
            // Coin / simple spinner
            const sections = rc(rng, [4, 5, 6, 8]);
            const chosen = ri(rng, 1, sections - 1);
            const s = simplify(chosen, sections);
            const shadedVersion = rng() < 0.5;
            const ph = shadedVersion
                ? `A spinner has $${sections}$ equal sections, $${chosen}$ of which ${chosen === 1 ? 'is' : 'are'} shaded. Find the probability of landing on a shaded section.`
                : `A wheel is divided into $${sections}$ equal parts. $${chosen}$ ${chosen === 1 ? 'is' : 'are'} coloured red. What is the probability of spinning red?`;
            return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                worked: `$${chosen}$ of the $${sections}$ equal ${shadedVersion ? 'sections' : 'parts'} ${chosen === 1 ? 'is' : 'are'} ${shadedVersion ? 'shaded' : 'red'}: $${eqChain('P', `\\frac{${chosen}}{${sections}}`, `\\frac{${s.n}}{${s.d}}`)}$`,
                diagram: { type: 'spinner', sectors: Array.from({ length: sections }, (_, i) => ({ label: '', color: i < chosen ? (shadedVersion ? 'grey' : 'red') : 'white' })) } };
        }
        if (diff === 'Medium') {
            const variant = ri(rng, 0, 2);
            if (variant <= 1) {
                const sides = rc(rng, [6, 8, 10, 12, 20]);
                const target = rc(rng, ['even', 'odd', 'greater than 4', 'a prime', 'less than 5', 'a multiple of 3', 'a multiple of 5', 'a perfect square']);
                let fav;
                const nums = Array.from({ length: sides }, (_, i) => i + 1);
                if (target === 'even') fav = nums.filter(n => n % 2 === 0).length;
                else if (target === 'odd') fav = nums.filter(n => n % 2 === 1).length;
                else if (target === 'greater than 4') fav = sides - 4;
                else if (target === 'a prime') fav = nums.filter(n => [2, 3, 5, 7, 11, 13, 17, 19].includes(n)).length;
                else if (target === 'less than 5') fav = 4;
                else if (target === 'a multiple of 3') fav = nums.filter(n => n % 3 === 0).length;
                else if (target === 'a multiple of 5') fav = nums.filter(n => n % 5 === 0).length;
                else fav = nums.filter(n => [1, 4, 9, 16].includes(n)).length;
                if (fav <= 0 || fav >= sides) return RETRY;
                const s = simplify(fav, sides);
                const phs = [
                    `A fair $${sides}$-sided die is rolled. Find P(${target}).`,
                    `Roll a fair $${sides}$-sided die numbered 1 to $${sides}$. What is P(${target})?`,
                    `A spinner has $${sides}$ equal sections numbered 1 to $${sides}$. Find P(${target}).`,
                ];
                const phIdx = ri(rng, 0, phs.length - 1);
                return { clue: phs[phIdx], answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                    worked: `$${eqChain('P', `\\frac{${fav}}{${sides}}`, `\\frac{${s.n}}{${s.d}}`)}$`,
                    diagram: phIdx === 2 && sides <= 12 ? { type: 'spinner', sectors: Array.from({ length: sides }, (_, i) => ({ label: i + 1 })) } : undefined };
            }
            // 3-colour bag
            const c1 = ri(rng, 2, 7), c2 = ri(rng, 2, 7), c3 = ri(rng, 1, 6);
            const total = c1 + c2 + c3;
            const colours = ['red', 'blue', 'green', 'yellow', 'white', 'black'];
            const col = rc(rng, colours);
            const others = colours.filter(c => c !== col);
            const col2 = rc(rng, others);
            const col3 = rc(rng, others.filter(c => c !== col2));
            const target = rc(rng, [col, `not ${col2}`, `${col} or ${col3}`]);
            let fav;
            if (target === col) fav = c1;
            else if (target === `not ${col2}`) fav = total - c2;
            else fav = c1 + c3;
            const s = simplify(fav, total);
            const ph = rc(rng, [
                `A bag has $${c1}$ ${col}, $${c2}$ ${col2} and $${c3}$ ${col3} marbles. Find P(${target}).`,
                `There are $${c1}$ ${col}, $${c2}$ ${col2} and $${c3}$ ${col3} balls in a bag. What is P(${target})?`,
            ]);
            return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                worked: `$${eqChain('P', `\\frac{${fav}}{${total}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
        }
        // Hard
        const form = ri(rng, 0, 3);
        if (form === 0) {
            // Two steps (Stage 4): some cards are removed first, so the deck total changes before
            // the probability is found. Every removed card is from a suit other than hearts.
            const suitOut = rc(rng, ['spades', 'diamonds', 'clubs']);
            const nOut = ri(rng, 2, 9);
            const left = 52 - nOut;
            const sC = simplify(13, left);
            const outWords = ['Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'][nOut - 2];
            const phC = rc(rng, [
                `${outWords} ${suitOut} are removed from a standard 52-card deck. One card is then drawn at random. Find P(a heart).`,
                `A standard 52-card deck has ${nOut} ${suitOut} taken out. A card is drawn at random from what remains. What is P(a heart)?`,
                `${outWords} ${suitOut} are taken out of a standard 52-card deck, then one card is picked at random. Find the probability it is a heart, as a simplified fraction.`,
                `From a standard 52-card deck, ${nOut} ${suitOut} are removed. Find P(a heart) for a card drawn at random from the remaining cards.`,
            ]);
            return { clue: phC, answer: fracStr(sC.n, sC.d), answerDisplay: `$\\frac{${sC.n}}{${sC.d}}$`,
                worked: `Cards left: $52 - ${nOut} = ${left}$; hearts still in the deck: $13$; $P(\\text{heart}) = \\frac{13}{${left}} = \\frac{${sC.n}}{${sC.d}}$` };
        }
        if (form === 1) {
            const c1 = ri(rng, 2, 8), c2 = ri(rng, 2, 8), c3 = ri(rng, 2, 6), c4 = ri(rng, 1, 5);
            const total = c1 + c2 + c3 + c4;
            const colours = ['red', 'blue', 'green', 'yellow', 'white', 'black'];
            const col = rc(rng, colours), col2 = rc(rng, colours.filter(c => c !== col));
            const col3 = rc(rng, colours.filter(c => c !== col && c !== col2));
            const col4 = rc(rng, colours.filter(c => c !== col && c !== col2 && c !== col3));
            // Some marbles leave the bag first, so both the total and the favourable count can change.
            const target = rc(rng, [`not ${col}`, `${col2} or ${col3}`]), out = ri(rng, 1, c2 - 1), left = total - out;
            const fav = target === `not ${col}` ? left - c1 : c2 - out + c3;
            const s = simplify(fav, left);
            const took = rc(rng, [
                `${out === 1 ? `One ${col2} marble is` : `$${out}$ ${col2} marbles are`} taken out and not replaced. Find P(${target}) for the next marble.`,
                `After ${out === 1 ? `one ${col2} marble is` : `$${out}$ ${col2} marbles are`} lost, one marble is chosen at random. Find P(${target}).`,
            ]);
            return { clue: `A bag has $${c1}$ ${col}, $${c2}$ ${col2}, $${c3}$ ${col3} and $${c4}$ ${col4} marbles. ${took}`, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                worked: `Marbles left: $${total} - ${out} = ${left}$. $${eqChain('P', `\\frac{${target === `not ${col}` ? `${left} - ${c1}` : `${c2 - out} + ${c3}`}}{${left}}`, `\\frac{${fav}}{${left}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
        }
        if (form === 2) {
            const sides = rc(rng, [8, 10, 12, 20]);
            const cond = rc(rng, ['even and greater than 6', 'odd and less than 8', 'a prime greater than 5',
                'a multiple of 4 or a multiple of 3', 'odd or greater than 10', 'even and a multiple of 3']);
            let fav;
            const nums = Array.from({ length: sides }, (_, i) => i + 1);
            if (cond === 'even and greater than 6') fav = nums.filter(n => n % 2 === 0 && n > 6).length;
            else if (cond === 'odd and less than 8') fav = nums.filter(n => n % 2 === 1 && n < 8).length;
            else if (cond === 'a prime greater than 5') fav = nums.filter(n => [7, 11, 13, 17, 19].includes(n)).length;
            else if (cond === 'a multiple of 4 or a multiple of 3') fav = nums.filter(n => n % 4 === 0 || n % 3 === 0).length;
            else if (cond === 'odd or greater than 10') fav = nums.filter(n => n % 2 === 1 || n > 10).length;
            else fav = nums.filter(n => n % 2 === 0 && n % 3 === 0).length;
            if (fav <= 0 || fav >= sides) return RETRY;
            const s = simplify(fav, sides);
            const ph = rc(rng, [
                `A fair $${sides}$-sided die is rolled. Find P(${cond}).`,
                `A spinner has $${sides}$ equal sections numbered 1 to $${sides}$. Find P(${cond}).`,
            ]);
            return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                worked: `$${eqChain('P', `\\frac{${fav}}{${sides}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
        }
        // form 3: the probability is given, and a count is missing
        const q = ri(rng, 3, 9), p = coprimeNum(rng, q), k = ri(rng, 2, 6), red = p * k, rest = (q - p) * k;
        const [cA, cB] = rc(rng, [['red', 'blue'], ['green', 'yellow'], ['white', 'black'], ['purple', 'orange']]), all = rng() < 0.5;
        const given = rc(rng, [
            `A bag holds only ${cA} and ${cB} marbles. $${red}$ of them are ${cA}, and P(${cA}) $= \\frac{${p}}{${q}}$.`,
            `P(${cA}) $= \\frac{${p}}{${q}}$ for a bag of ${cA} and ${cB} marbles, and there are $${red}$ ${cA} marbles in it.`,
        ]);
        return { clue: `${given} ${all ? 'How many marbles are in the bag?' : `How many ${cB} marbles are there?`}`, answer: String(all ? red + rest : rest), answerDisplay: `$${all ? red + rest : rest}$`,
            worked: `$${red} \\div \\frac{${p}}{${q}} = ${red} \\times \\frac{${q}}{${p}} = ${red + rest}$ marbles in the bag${all ? '' : `, so $${red + rest} - ${red} = ${rest}$ are ${cB}`}` };
    }

    if (op === 'complementary') {
        if (diff === 'Easy') {
            const denoms = [3, 4, 5, 6, 8, 10];
            const d = rc(rng, denoms);
            const n = ri(rng, 1, d - 1);
            const s = simplify(n, d);
            const compS = simplify(d - n, d);
            const events = ['winning', 'rain', 'rolling a 6', 'picking red'];
            const event = rc(rng, events);
            const ph = rc(rng, [
                `The probability of ${event} is $\\frac{${s.n}}{${s.d}}$. Find the probability of NOT ${event}.`,
                `If the probability of ${event} is $\\frac{${s.n}}{${s.d}}$, what is the probability that it does not happen?`,
            ]);
            return { clue: ph, answer: fracStr(compS.n, compS.d), answerDisplay: `$\\frac{${compS.n}}{${compS.d}}$`,
                worked: `$P(\\text{not}) = 1 - \\frac{${s.n}}{${s.d}} = \\frac{${compS.n}}{${compS.d}}$` };
        }
        if (diff === 'Medium') {
            const variant = ri(rng, 0, 2);
            if (variant === 0) {
                // Percentage form
                const pct = ri(rng, 5, 19) * 5;
                const compPct = 100 - pct;
                const [event, not] = rc(rng, OPPOSITES);
                const ph = rc(rng, [
                    `The probability that ${event} is $${pct}$%. Find the probability that ${not}.`,
                    `There is a $${pct}$% chance that ${event}. What is the chance that ${not}?`,
                ]);
                return { clue: ph, answer: `${compPct}%`, answerDisplay: `$${compPct}$%`,
                    worked: `$P(\\text{not}) = 100\\% - ${pct}\\% = ${compPct}\\%$` };
            }
            if (variant === 1) {
                // Decimal form
                const dec = ri(rng, 1, 9) / 10;
                const compDec = round(1 - dec, 1);
                const [event, not] = rc(rng, OPPOSITES);
                const ph = rc(rng, [
                    `The probability that ${event} is $${dec}$. What is the probability that ${not}?`,
                    `$${dec}$ is the probability that ${event}. Write the probability that ${not}, as a {{constraint:decimal}}.`,
                ]);
                return { clue: ph, answer: String(compDec), answerDisplay: `$${compDec}$`,
                    worked: `$P(\\text{not}) = 1 - ${dec} = ${compDec}$` };
            }
            // Fraction form with word problem
            const d = rc(rng, [5, 6, 8, 10, 12]);
            const n = ri(rng, 1, d - 1);
            const s = simplify(n, d);
            const compS = simplify(d - n, d);
            const ph = rc(rng, [
                `A bag has $${d}$ marbles, and $${n}$ of them ${n === 1 ? 'is' : 'are'} red. A marble is drawn at random. Find the probability it is {{constraint:not}} red.`,
                `$${n}$ out of $${d}$ students passed a driving test. Find the probability that one of them chosen at random did {{constraint:not}} pass.`,
            ]);
            return { clue: ph, answer: fracStr(compS.n, compS.d), answerDisplay: `$\\frac{${compS.n}}{${compS.d}}$`,
                worked: `$P(\\text{not}) = 1 - \\frac{${s.n}}{${s.d}} = \\frac{${compS.n}}{${compS.d}}$` };
        }
        // Hard (Stage 4): two steps. Other-coloured marbles are added, so both the total and
        // the "not red" count change before the fraction is simplified. The single-step
        // version was too easy for Hard. The 3-toss "at least one" item is Stage 5 and now
        // lives in the multi-event op.
        const red = ri(rng, 3, 12), other = ri(rng, 3, 12), added = ri(rng, 2, 10);
        const tot = red + other + added, notRed = other + added;
        const sH = simplify(notRed, tot);
        const phH = rc(rng, [
            `A bag holds $${red}$ red marbles and $${other}$ marbles of other colours. Then $${added}$ more marbles of other colours are added. One marble is drawn at random. Find the probability that it is {{constraint:not}} red.`,
            `A box has $${red}$ red counters and $${other}$ counters that are not red. A further $${added}$ non-red counters are put in. Find P(not red) for one counter chosen at random.`,
            `A jar contains $${red}$ red sweets and $${other}$ sweets of other flavours. $${added}$ more sweets of other flavours are added, and one sweet is picked at random. What is the probability it is {{constraint:not}} red?`,
            `There are $${red}$ red cards and $${other}$ blue cards in a pack. Then $${added}$ more blue cards are added. A card is chosen at random. Find P(not red), as a simplified fraction.`,
            `A bag contains $${red}$ red balls and $${other}$ white balls. $${added}$ more white balls are put in the bag. Find the probability that a ball chosen at random is not red.`,
            `Ali has $${red}$ red pens and $${other}$ black pens. He buys $${added}$ more black pens and picks one without looking. Find P(the pen is not red), in simplest form.`,
            `Sana has $${red}$ red beads and $${other}$ beads that are not red. She adds $${added}$ more beads that are {{constraint:not}} red, then picks one bead at random. What is the probability that it is {{constraint:not}} red?`,
            `A cupboard has $${red}$ red mugs and $${other}$ mugs in other colours. $${added}$ more mugs in other colours are placed inside. One mug is chosen at random. Find the probability that it is {{constraint:not}} red.`,
            `A bucket contains $${red}$ red tennis balls and $${other}$ yellow tennis balls. A further $${added}$ yellow tennis balls are added. Find P(a ball chosen at random is {{constraint:not}} red), in simplest form.`,
            `In a class, $${red}$ students have red bags and $${other}$ students have bags of another colour. $${added}$ more students with other coloured bags join the class. Find the probability that a student chosen at random does {{constraint:not}} have a red bag.`,
            `A drawer holds $${red}$ red socks and $${other}$ grey socks. $${added}$ more grey socks are put in. Find the probability that a sock picked at random is {{constraint:not}} red.`,
            `A game has $${red}$ red chips and $${other}$ green chips. $${added}$ more green chips are added, and one chip is taken at random. What is P(the chip is {{constraint:not}} red)? Give your answer as a simplified fraction.`,
        ]);
        return { clue: phH, answer: fracStr(sH.n, sH.d), answerDisplay: `$\\frac{${sH.n}}{${sH.d}}$`,
            worked: `Total $= ${red} + ${other} + ${added} = ${tot}$; not red $= ${other} + ${added} = ${notRed}$; $P(\\text{not red}) = \\frac{${notRed}}{${tot}} = \\frac{${sH.n}}{${sH.d}}$` };
    }

    // ---- with / without replacement (MA5-PRO-C-01): one bag, two draws ----
    if (op === 'replacement') {
        const [c1, c2] = rc(rng, [['red', 'blue'], ['green', 'yellow'], ['white', 'black'], ['orange', 'purple']]);
        const other = rc(rng, ['green', 'pink', 'grey', 'brown'].filter(c => c !== c1 && c !== c2));
        const T = ri(rng, 8, 14);
        const r = ri(rng, 2, T - 2);              // c1 counters (at least 2 so "both c1" is possible)
        const b = ri(rng, 1, T - r - 1);          // c2 counters
        const o = T - r - b;                      // other counters (at least 1)
        const bag = `A bag contains $${T}$ counters: $${r}$ ${c1}, $${b}$ ${c2} and $${o}$ ${other}`;
        const rep = rng() < 0.5;

        if (diff === 'Easy') {
            // With replacement: the second draw has the same probabilities as the first.
            const both = rng() < 0.5;
            const fav = both ? r * r : r * b, tot = T * T;
            const s = simplify(fav, tot);
            const ask = both ? `P(both ${c1})` : `P(${c1} then ${c2})`;
            const lead = rc(rng, [
                `${bag}. A counter is taken at random, its colour is noted and it is put back. A second counter is then taken at random.`,
                `${bag}. One counter is drawn, its colour recorded and then replaced. A second counter is drawn in the same way.`,
            ]);
            const second = both ? r : b;
            return { clue: `${lead} Find ${ask}.`,
                answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                worked: `$${eqChain('P', `\\frac{${r}}{${T}} \\times \\frac{${second}}{${T}}`, `\\frac{${fav}}{${tot}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
        }

        if (diff === 'Medium') {
            // Without replacement: the bag has one fewer counter for the second draw.
            const both = rng() < 0.5;
            const fav = both ? r * (r - 1) : r * b, tot = T * (T - 1);
            const s = simplify(fav, tot);
            const ask = both ? `P(both ${c1})` : `P(${c1} then ${c2})`;
            const second = both ? r - 1 : b;
            return { clue: `${bag}. Two counters are drawn at random, one after the other, {{constraint:without replacement}}: the first counter is not put back. Find ${ask}.`,
                answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                worked: `$${eqChain('P', `\\frac{${r}}{${T}} \\times \\frac{${second}}{${T - 1}}`, `\\frac{${fav}}{${tot}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
        }

        // Hard
        const drawNote = rep ? 'The first counter is put back before the second is drawn.'
                             : 'The first counter is not put back before the second is drawn.';
        const kind = ri(rng, 0, 2);
        if (kind === 0) {
            // One of each colour, in either order.
            const T2 = rep ? T : T - 1;
            const fav = 2 * r * b, tot = T * T2;
            const s = simplify(fav, tot);
            return { clue: `${bag}. Two counters are drawn one after the other. ${drawNote} Find the probability of getting one ${c1} and one ${c2}, in either order.`,
                answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                worked: `Two orders, ${c1} then ${c2} or ${c2} then ${c1}: $${eqChain('P', `2 \\times \\frac{${r}}{${T}} \\times \\frac{${b}}{${T2}}`, `\\frac{${fav}}{${tot}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
        }
        if (kind === 1) {
            // At least one c1, by the complement (no c1 on either draw).
            const nn = rep ? (T - r) * (T - r) : (T - r) * (T - r - 1);
            const tot = rep ? T * T : T * (T - 1);
            const fav = tot - nn;
            const s = simplify(fav, tot);
            return { clue: `${bag}. Two counters are drawn one after the other. ${drawNote} Find P(at least one ${c1}).`,
                answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                worked: `Complement: $${eqChain('P', `1 - \\frac{${nn}}{${tot}}`, `\\frac{${fav}}{${tot}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
        }
        // Independent or dependent, with a reason.
        const correct = rep
            ? 'Independent, because the first counter is put back, so the second draw has the same chances'
            : 'Dependent, because removing the first counter changes the chances for the second draw';
        const wrong = rep
            ? ['Dependent, because the first draw changes the number of counters left in the bag',
               'Dependent, because the second draw depends on the colour of the first',
               'Dependent, because the bag does not hold the same number of each colour']
            : ['Independent, because the first counter is put back before the second draw',
               'Independent, because the two draws come from the same bag',
               'Independent, because each counter is equally likely to be drawn'];
        const m = mcq(rng, `${bag}. Two counters are drawn one after the other. ${drawNote} Let event A be "the first counter is ${c1}" and event B be "the second counter is ${c1}". Are A and B independent or dependent?`,
            [correct, ...wrong]);
        return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay,
            worked: rep
                ? 'The first counter goes back, so the bag is unchanged for the second draw and the events are independent.'
                : 'The bag changes after the first draw, so the chance for the second draw depends on the first: the events are dependent.' };
    }

    // op === 'multi-event'
    if (diff === 'Easy') {
        const variant = ri(rng, 0, 1);
        if (variant === 0) {
            const d = rc(rng, [6, 8, 10, 12]);
            const a = ri(rng, 1, 4), b = ri(rng, 1, d - a - 1);
            if (b <= 0) return RETRY;
            const s = simplify(a + b, d);
            const col1 = rc(rng, ['red', 'blue', 'green']), col2 = rc(rng, ['yellow', 'white', 'purple'].filter(c => c !== col1));
            const col3 = rc(rng, ['black', 'orange', 'pink']);
            const ph = rc(rng, [
                `A bag has $${a}$ ${col1}, $${b}$ ${col2} and $${d - a - b}$ ${col3} marbles. Find P(${col1} {{constraint:or}} ${col2}).`,
                `A bag has $${a}$ ${col1}, $${b}$ ${col2} and $${d - a - b}$ ${col3} marbles. One marble is drawn. What is P(${col1} or ${col2})?`,
            ]);
            return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                worked: `$${eqChain('P', `\\frac{${a} + ${b}}{${d}}`, `\\frac{${a + b}}{${d}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
        }
        // Two coin flips
        const ph = rc(rng, [
            `A fair coin is tossed twice. Find the probability of getting two heads.`,
            `Two fair coins are tossed. What is the probability of getting a head on {{constraint:both}}?`,
        ]);
        return { clue: ph, answer: fracStr(1, 4), answerDisplay: `$\\frac{1}{4}$`,
            worked: `$P = \\frac{1}{2} \\times \\frac{1}{2} = \\frac{1}{4}$`,
            diagram: { type: 'tree', first: [{ l: 'H', p: '1/2' }, { l: 'T', p: '1/2' }],
                second: [[{ l: 'H', p: '1/2' }, { l: 'T', p: '1/2' }], [{ l: 'H', p: '1/2' }, { l: 'T', p: '1/2' }]] } };
    }
    if (diff === 'Medium') {
        const variant = ri(rng, 0, 1);
        if (variant === 0) {
            const d1 = rc(rng, [4, 5, 6, 8]), d2 = rc(rng, [4, 5, 6, 8]);
            const n1 = coprimeNum(rng, d1), n2 = coprimeNum(rng, d2);
            const numProd = n1 * n2, denProd = d1 * d2;
            const s = simplify(numProd, denProd);
            const col1 = rc(rng, ['red', 'blue', 'green']), col2 = rc(rng, ['yellow', 'white', 'purple']);
            const ph = rc(rng, [
                `A bag has $${n1}$ ${col1} out of $${d1}$ marbles and another bag has $${n2}$ ${col2} out of $${d2}$ marbles. Find P(${col1} {{constraint:and}} ${col2}).`,
                `P(${col1}) $= \\frac{${n1}}{${d1}}$ and P(${col2}) $= \\frac{${n2}}{${d2}}$. These are {{concept:independent}}. Find P(${col1} and ${col2}).`,
            ]);
            return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                worked: `$${eqChain('P', `\\frac{${n1}}{${d1}} \\times \\frac{${n2}}{${d2}}`, `\\frac{${numProd}}{${denProd}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
        }
        // Die + coin
        const sides = rc(rng, [6, 8]);
        const target = ri(rng, 1, sides);
        const s = simplify(1, sides * 2);
        const ph = rc(rng, [
            `A fair $${sides}$-sided die is rolled and a coin is tossed. Find P(rolling a $${target}$ {{constraint:and}} getting heads).`,
            `A fair coin and a $${sides}$-sided die are used. What is P(heads and a $${target}$)?`,
        ]);
        return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
            worked: `$${eqChain('P', `\\frac{1}{${sides}} \\times \\frac{1}{2}`, `\\frac{1}{${sides * 2}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
    }
    // Hard
    const form = ri(rng, 0, 3);
    if (form === 0) {
        const d1 = rc(rng, [6, 8, 10, 12]), d2 = rc(rng, [6, 8, 10, 12]);
        const n1 = coprimeNum(rng, d1), n2 = coprimeNum(rng, d2);
        const numProd = n1 * n2, denProd = d1 * d2;
        const s = simplify(numProd, denProd);
        const col1 = rc(rng, ['red', 'blue', 'white']), col2 = rc(rng, ['green', 'yellow', 'black']);
        // Reverse: the product is given and one probability is missing (Medium multiplies).
        const b = simplify(n2, d2);
        const ph = rc(rng, [
            `P(${col1}) $= \\frac{${n1}}{${d1}}$ and P(${col1} and ${col2}) $= \\frac{${s.n}}{${s.d}}$. The events are {{concept:independent}}. Find P(${col2}).`,
            `Two spinners are spun. The first lands on ${col1} with probability $\\frac{${n1}}{${d1}}$. The probability of ${col1} on the first and ${col2} on the second is $\\frac{${s.n}}{${s.d}}$. Find the probability that the second spinner lands on ${col2}.`,
        ]);
        return { clue: ph, answer: fracStr(b.n, b.d), answerDisplay: `$\\frac{${b.n}}{${b.d}}$`,
            worked: `$P(\\text{${col2}}) = \\frac{${s.n}}{${s.d}} \\div \\frac{${n1}}{${d1}} = \\frac{${s.n * d1}}{${s.d * n1}} = \\frac{${b.n}}{${b.d}}$` };
    }
    if (form === 3) {
        // Stage 5 (MA5-PRO-C-01): independent trials, so P(at least one) = 1 - P(none)^n.
        // Moved here from the Stage 4 complementary op, where it was tagged MA4.
        const n = rc(rng, [2, 3]);
        const d = rc(rng, [4, 5, 6]);
        const pFail = d - coprimeNum(rng, d);
        const sFail = simplify(pFail, d);
        const D = sFail.d ** n, none = sFail.n ** n, some = simplify(D - none, D);
        const failFrac = `\\frac{${sFail.n}}{${sFail.d}}`;
        const ph3 = rc(rng, [
            `A biased coin has P(heads) $= \\frac{${d - pFail}}{${d}}$. It is tossed $${n}$ times. Find P({{constraint:at least one}} head) as a fraction.`,
            `The probability of success is $\\frac{${d - pFail}}{${d}}$ per trial. In $${n}$ independent trials, find P(at least one success) as a fraction.`,
        ]);
        return { clue: ph3, answer: fracStr(some.n, some.d), answerDisplay: `$\\frac{${some.n}}{${some.d}}$`,
            worked: `$P(\\text{at least 1}) = 1 - (${failFrac})^{${n}} = 1 - \\frac{${none}}{${D}} = \\frac{${some.n}}{${some.d}}$` };
    }
    if (form === 1) {
        // Without replacement
        const total = rc(rng, [8, 10, 12, 15]);
        const fav = ri(rng, 3, total - 2);
        const n1 = fav, d1 = total, n2 = fav - 1, d2 = total - 1;
        const numProd = n1 * n2, denProd = d1 * d2;
        const s = simplify(numProd, denProd);
        const colour = rc(rng, ['red', 'blue', 'green', 'yellow']);
        const ph = rc(rng, [
            `A bag has $${fav}$ ${colour} marbles out of $${total}$. Two are drawn {{constraint:without replacement}}. Find P(both ${colour}).`,
            `$${fav}$ of $${total}$ marbles are ${colour}. If two are drawn without replacement, find P(both ${colour}).`,
        ]);
        const c0 = colour[0].toUpperCase();
        const nn = total - fav;
        return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
            worked: `$${eqChain('P', `\\frac{${n1}}{${d1}} \\times \\frac{${n2}}{${d2}}`, `\\frac{${numProd}}{${denProd}}`, `\\frac{${s.n}}{${s.d}}`)}$`,
            diagram: { type: 'tree', first: [{ l: c0, p: `${fav}/${total}` }, { l: 'N', p: `${nn}/${total}` }],
                second: [[{ l: c0, p: `${fav - 1}/${total - 1}` }, { l: 'N', p: `${nn}/${total - 1}` }],
                         [{ l: c0, p: `${fav}/${total - 1}` }, { l: 'N', p: `${nn - 1}/${total - 1}` }]] } };
    }
    // Three independent events
    const d1 = rc(rng, [4, 5, 6]), d2 = rc(rng, [4, 5, 6]), d3 = rc(rng, [2, 3, 4]);
    const n1 = coprimeNum(rng, d1), n2 = coprimeNum(rng, d2), n3 = coprimeNum(rng, d3);
    const numProd = n1 * n2 * n3, denProd = d1 * d2 * d3;
    const s = simplify(numProd, denProd);
    const ph = rc(rng, [
        `Three {{concept:independent}} events have probabilities $\\frac{${n1}}{${d1}}$, $\\frac{${n2}}{${d2}}$ and $\\frac{${n3}}{${d3}}$. Find P(all three occur).`,
        `P(A) $= \\frac{${n1}}{${d1}}$, P(B) $= \\frac{${n2}}{${d2}}$ and P(C) $= \\frac{${n3}}{${d3}}$. Events are {{concept:independent}}. Find P(A and B and C).`,
    ]);
    return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
        worked: `$${eqChain('P', `\\frac{${n1}}{${d1}} \\times \\frac{${n2}}{${d2}} \\times \\frac{${n3}}{${d3}}`, `\\frac{${numProd}}{${denProd}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
}

// ---- Hard conditional probability: further kinds ------------------------------

// a proper fraction p/q in lowest terms, with q from qMin to qMax
function _condFrac(rng, qMin = 3, qMax = 8) {
    const q = ri(rng, qMin, qMax);
    return { p: coprimeNum(rng, q), q };
}
const _tex = (f) => `\\frac{${f.p}}{${f.q}}`;

// Reverse: the conditional probability is given and a count is missing.
function _condMissingCount(rng) {
    const f = _condFrac(rng);
    const k = ri(rng, 3, 8);
    const nGiven = f.q * k, both = f.p * k;
    const T = nGiven + ri(rng, 12, 40);
    const ctx = rc(rng, [
        { who: 'members', where: `In a club of $${T}$ members`, given: 'play netball', one: 'a member plays netball', also: 'also play basketball', bothQ: 'play both netball and basketball', givenQ: 'play netball' },
        { who: 'students', where: `At a school camp of $${T}$ students`, given: 'chose kayaking', one: 'a student chose kayaking', also: 'also chose archery', bothQ: 'chose both kayaking and archery', givenQ: 'chose kayaking' },
        { who: 'people', where: `Of the $${T}$ people at a cinema`, given: 'bought popcorn', one: 'a person bought popcorn', also: 'also bought a drink', bothQ: 'bought both popcorn and a drink', givenQ: 'bought popcorn' },
        { who: 'students', where: `In a year group of $${T}$ students`, given: 'learn a musical instrument', one: 'a student learns an instrument', also: 'also sing in the choir', bothQ: 'learn an instrument and sing in the choir', givenQ: 'learn a musical instrument' },
    ]);
    const cond = `Given that ${ctx.one}, the probability that they ${ctx.also} is $${_tex(f)}$.`;
    if (rng() < 0.5) {
        return { clue: `${ctx.where}, $${nGiven}$ ${ctx.given}. ${cond} How many ${ctx.who} ${ctx.bothQ}?`,
            answer: String(both), answerDisplay: `$${both}$`,
            worked: `$${_tex(f)} \\times ${nGiven} = ${both}$` };
    }
    return { clue: `${ctx.where}, $${both}$ ${ctx.bothQ}. ${cond} How many ${ctx.who} ${ctx.givenQ}?`,
        answer: String(nGiven), answerDisplay: `$${nGiven}$`,
        worked: `$${both} \\div ${_tex(f)} = ${both} \\times \\frac{${f.q}}{${f.p}} = ${nGiven}$` };
}

// Two steps: P(A and B) = P(A) × P(B | A).
function _condAndRule(rng) {
    const f1 = _condFrac(rng), f2 = _condFrac(rng);
    const s = simplify(f1.p * f2.p, f1.q * f2.q);
    const a = `$${_tex(f1)}$`, b = `$${_tex(f2)}$`;
    const clue = rc(rng, [
        `The probability that it rains on a school day is ${a}. Given that it rains, the probability that the school bus is late is ${b}. Find the probability that on a school day it rains {{constraint:and}} the bus is late.`,
        `A factory makes ${a} of its parts on machine A. Given that a part is made on machine A, the probability that it is faulty is ${b}. Find the probability that a part chosen at random was made on machine A {{constraint:and}} is faulty.`,
        `The probability that a student catches the bus to school is ${a}. Given that a student catches the bus, the probability that they live more than $5$ km away is ${b}. Find the probability that a student chosen at random catches the bus {{constraint:and}} lives more than $5$ km away.`,
        `For events $A$ and $B$, $P(A) = ${_tex(f1)}$ and the probability of $B$, given that $A$ has occurred, is ${b}. Find $P(A \\cap B)$.`,
    ]);
    return { clue, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
        worked: `$P(A \\cap B) = P(A) \\times P(B|A) = ${_tex(f1)} \\times ${_tex(f2)} = \\frac{${s.n}}{${s.d}}$` };
}

// Reverse direction: the group is split one way, then asked about the other way.
function _condTreeReverse(rng) {
    const f1 = _condFrac(rng, 2, 5), f2 = _condFrac(rng, 2, 5);
    const nA = f1.q * ri(rng, 4, 12), nN = f2.q * ri(rng, 4, 12);
    const T = nA + nN;
    const xA = nA * f1.p / f1.q, xN = nN * f2.p / f2.q;
    const s = simplify(xA, xA + xN);
    const a = `$${_tex(f1)}$`, b = `$${_tex(f2)}$`;
    const clue = rc(rng, [
        `Of $${T}$ Year 9 students, $${nA}$ own a phone. ${a} of the phone owners and ${b} of the other students use the school's study app. Given that a student uses the study app, find the probability that they own a phone.`,
        `A factory makes $${T}$ parts an hour: machine A makes $${nA}$ and machine B makes the rest. ${a} of machine A's parts and ${b} of machine B's parts need checking again. Given that a part needs checking again, find the probability that it was made by machine A.`,
        `In a group of $${T}$ hikers, $${nA}$ took the ridge track and the rest took the valley track. ${a} of those on the ridge track and ${b} of those on the valley track saw a lyrebird. Given that a hiker saw a lyrebird, find the probability that they took the ridge track.`,
    ]);
    return { clue, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
        worked: `First group: $${_tex(f1)} \\times ${nA} = ${xA}$; the rest: $${_tex(f2)} \\times ${nN} = ${xN}$; $P = \\frac{${xA}}{${xA} + ${xN}} = \\frac{${s.n}}{${s.d}}$` };
}

// ---- Easy Venn diagrams: further kinds ----------------------------------------

// Read a count (not a probability) straight off the diagram.
function _vennCount(rng, labelA, labelB, total, full) {
    const { a, ab, b, out } = full.regions;
    const pick = rc(rng, [
        { d: `like ${labelA} {{constraint:only}}`, v: a, w: `the ${labelA} circle outside the overlap` },
        { d: `like ${labelB} {{constraint:only}}`, v: b, w: `the ${labelB} circle outside the overlap` },
        { d: `like {{constraint:both}}`, v: ab, w: 'the overlap' },
        { d: `like {{constraint:neither}}`, v: out, w: 'outside both circles' },
        { d: `like ${labelA} (in total)`, v: a + ab, w: `both parts of the ${labelA} circle: $${a} + ${ab}$` },
        { d: `like ${labelB} (in total)`, v: b + ab, w: `both parts of the ${labelB} circle: $${b} + ${ab}$` },
    ]);
    const clue = rc(rng, [
        `The Venn diagram shows the results of a survey of $${total}$ people. How many people ${pick.d}?`,
        `$${total}$ people were asked whether they like ${labelA} and ${labelB}. Use the Venn diagram to find how many people ${pick.d}.`,
        `The Venn diagram sorts $${total}$ people by whether they like ${labelA} and ${labelB}. How many of them ${pick.d}?`,
    ]);
    return { clue, answer: String(pick.v), answerDisplay: `$${pick.v}$`,
        worked: `Read ${pick.w}: $${pick.v}$ people`, diagram: full };
}

// One region is missing: the four regions add to the total.
function _vennMissing(rng, labelA, labelB, total, full) {
    const key = rc(rng, ['a', 'ab', 'b', 'out']);
    const missing = full.regions[key];
    const regions = { ...full.regions, [key]: '?' };
    const others = ['a', 'ab', 'b', 'out'].filter(k => k !== key).map(k => full.regions[k]);
    const diagram = { ...full, regions };
    const lead = rc(rng, [
        `The Venn diagram shows the results of a survey of $${total}$ people about ${labelA} and ${labelB}, but one number is missing.`,
        `$${total}$ people were asked whether they like ${labelA} and ${labelB}. One region of the Venn diagram is marked with a question mark.`,
    ]);
    const work = `$${total} - ${others.join(' - ')} = ${missing}$`;
    if (rng() < 0.6) {
        const ask = rc(rng, ['Find the missing number.', 'How many people belong in the region marked with a question mark?']);
        return { clue: `${lead} ${ask}`, answer: String(missing), answerDisplay: `$${missing}$`,
            worked: `The four regions add to $${total}$: ${work}`, diagram };
    }
    const s = simplify(missing, total);
    return { clue: `${lead} Find the probability that a person chosen at random is in the region marked with a question mark.`,
        answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
        worked: `Missing region: ${work}; $P = \\frac{${missing}}{${total}} = \\frac{${s.n}}{${s.d}}$`, diagram };
}
