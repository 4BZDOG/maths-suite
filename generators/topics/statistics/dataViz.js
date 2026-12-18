// =============================================================
// generators/topics/statistics/dataViz.js
// Data Classification and Visualisation: categorical and numerical data,
// tally charts, frequency tables, dot plots and choosing a display.
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3b).
// =============================================================

import { fixedHU, gcd, mcq, rc, ri } from '../../genUtils.js';
import { pickOp } from '../../shared/opPicker.js';

// ---- Data classification & visualisation ----
export function genDataViz(rng, diff, allowedOps) {
    const OPS = ['frequency-total', 'tally', 'dot-plot-read', 'graph-choice', 'data-type'];
    const pool = OPS.filter(k => allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = pickOp(rng, pool);

    if (op === 'frequency-total') {
        const n = diff === 'Easy' ? 4 : diff === 'Medium' ? 5 : 6;
        const freqs = Array.from({ length: n }, () => ri(rng, 1, 12));
        const total = freqs.reduce((a, b) => a + b, 0);
        const r = rng();
        // The frequency table is drawn (essential: the data lives in it).
        const CAT_SETS = [
            ['Football', 'Netball', 'Tennis', 'Swimming', 'Cricket', 'Hockey'],
            ['Red', 'Blue', 'Green', 'Yellow', 'Purple', 'Orange'],
            ['Pizza', 'Pasta', 'Burgers', 'Sushi', 'Salad', 'Tacos'],
            ['Bus', 'Train', 'Car', 'Walk', 'Bike', 'Tram'],
        ];
        // Each category set carries its own survey context, so the clue text
        // varies with the data (a number-free clue is otherwise a duplicate).
        const FREQ_CTX = [
            'a class survey of favourite sports',
            'a class survey of favourite colours',
            'a class survey of favourite foods',
            'a survey of how students travel to school',
        ];
        const catSet = rc(rng, CAT_SETS);
        const ctx = FREQ_CTX[CAT_SETS.indexOf(catSet)];
        const cats = catSet.slice(0, n);
        const header = rc(rng, [['Category', 'Frequency'], ['Favourite', 'Frequency'], ['Item', 'Number of students']]);
        const freqTable = { type: 'table', essential: true, head: header, rows: cats.map((c, i) => [c, freqs[i]]) };
        if (diff === 'Hard' && r < 0.33) {
            // Hard: the gap between the most and least popular categories (two reads, one subtraction).
            const maxF = Math.max(...freqs), minF = Math.min(...freqs);
            if (freqs.filter(f => f === maxF).length === 1 && freqs.filter(f => f === minF).length === 1) {
                const cMax = cats[freqs.indexOf(maxF)], cMin = cats[freqs.indexOf(minF)];
                return { clue: `The frequency table shows ${ctx}. How many more responses does the most popular category have than the least popular category?`,
                    answer: String(maxF - minF), answerDisplay: `$${maxF - minF}$`,
                    worked: `Most: $${maxF}$ (${cMax}); least: $${minF}$ (${cMin}). Difference $= ${maxF} - ${minF} = ${maxF - minF}$`, diagram: freqTable };
            }
        }
        if (diff === 'Hard' && r >= 0.66) {
            // Hard: one frequency is blank, and only its share of all responses is given, so the
            // student finds the total from the other categories first. (Total minus the rest, with
            // the total given, is a one-step Medium question.)
            const mi = ri(rng, 0, n - 1);
            // Pick the share first, then nudge one other frequency up until the total works out whole.
            const pc = rc(rng, [20, 25, 40]);
            const den = (100 - pc) / gcd(pc, 100 - pc);
            const j = (mi + 1) % n;
            let known = freqs.reduce((a, b, i) => (i === mi ? a : a + b), 0);
            while (known % den !== 0) { freqs[j] += 1; known += 1; }
            {
                const miss = (known * pc) / (100 - pc), tot = known + miss;
                return { clue: `The frequency table shows ${ctx}, but the frequency for ${cats[mi]} is missing. ${cats[mi]} made up $${pc}\\%$ of all responses. Find the missing frequency.`,
                    answer: String(miss), answerDisplay: `$${miss}$`,
                    worked: `The other categories make $${known}$, which is $${100 - pc}\\%$ of the total, so the total is $${known} \\div ${(100 - pc) / 100} = ${tot}$ and the missing frequency is $${tot} - ${known} = ${miss}$`,
                    diagram: { type: 'table', essential: true, head: header, rows: cats.map((c, i) => [c, i === mi ? '?' : freqs[i]]) } };
            }
        }
        if (diff !== 'Easy' && r < 0.33) {
            // which category has the highest frequency (the mode)?
            const maxF = Math.max(...freqs);
            // ensure a unique maximum so the answer is well defined
            if (freqs.filter(f => f === maxF).length === 1) {
                const cat = cats[freqs.indexOf(maxF)];
                const ask = rc(rng, ['Which category is the mode?', 'Use the frequency table to find the {{concept:mode}} (the most popular category).', 'Find the {{concept:mode}}, the category with the highest frequency.']);
                return { clue: `The frequency table shows ${ctx}. ${ask}`,
                    answer: cat, answerDisplay: cat,
                    worked: `The mode is the category with the highest frequency ($${maxF}$) → ${cat}.`, diagram: freqTable };
            }
        }
        if (diff === 'Hard' && r < 0.66) {
            // what fraction of the data is in the first category?
            const g = gcd(freqs[0], total);
            const intro = rc(rng, [`The frequency table shows ${ctx}.`, 'Refer to the frequency table.', `The table below summarises ${ctx}.`]);
            return { clue: `${intro} What fraction of the data is in the ${cats[0]} category? Give your answer in simplest form.`,
                answer: `${freqs[0] / g}/${total / g}`, answerDisplay: `$\\frac{${freqs[0] / g}}{${total / g}}$`,
                worked: `$\\frac{${freqs[0]}}{${total}} = \\frac{${freqs[0] / g}}{${total / g}}$`, diagram: freqTable };
        }
        const totalAsk = rc(rng, [
            'How many data values are there in total in the frequency table?',
            'Use the frequency table to find the {{constraint:total}} number of responses.',
            'Find the {{constraint:total}} number of responses in the frequency table.',
            'Add up the frequencies to find the {{constraint:total}} number of responses.',
        ]);
        return { clue: `The frequency table shows ${ctx}. ${totalAsk}`,
            answer: String(total), answerDisplay: `$${total}$`,
            worked: `$${freqs.join(' + ')} = ${total}$`, diagram: freqTable };
    }

    if (op === 'tally') {
        if (diff === 'Hard') {
            // Reverse, two steps: one category's tally is hidden and only the total is given.
            // Add the known tallies, then take them from the total.
            const pets = rc(rng, [['Dog', 'Cat', 'Fish', 'Bird'], ['Red', 'Blue', 'Green', 'Yellow'], ['Walk', 'Bus', 'Car', 'Bike']]);
            const vals = pets.map(() => ri(rng, 3, 15));
            const which = ri(rng, 0, 3);
            const total = vals.reduce((a, b) => a + b, 0);
            const missingF = vals[which], knownSum = total - missingF;
            const who = pets[which];
            const diagram = { type: 'table', essential: true, head: ['Category', 'Tally'],
                rows: pets.map((nm, t) => [nm, t === which ? { q: true } : { tally: vals[t] }]) };
            const askH = rc(rng, [
                `The tally chart shows $${total}$ responses in total. Find the frequency of *${who}*, whose tally marks are missing.`,
                `A survey had $${total}$ responses in all. Use the tally chart to find how many responses were for *${who}*.`,
            ]);
            return { clue: `Refer to the tally chart. ${askH}`, answer: String(missingF), answerDisplay: `$${missingF}$`,
                worked: `Known tallies: $${knownSum}$; $${total} - ${knownSum} = ${missingF}$`, diagram };
        }
        if (diff === 'Medium') {
            // Two categories counted from their tally marks, then combined
            // (a difference or a total): one more step than reading one row.
            const pets = rc(rng, [['Dog', 'Cat', 'Fish', 'Bird'], ['Red', 'Blue', 'Green', 'Yellow'], ['Walk', 'Bus', 'Car', 'Bike']]);
            let vals, i, j;
            do {
                vals = pets.map(() => ri(rng, 2, 15));
                i = ri(rng, 0, 3); j = ri(rng, 0, 3);
            } while (i === j || vals[i] === vals[j]);
            if (vals[i] < vals[j]) [i, j] = [j, i];
            const A = pets[i], B = pets[j], va = vals[i], vb = vals[j];
            const diagram = { type: 'table', essential: true, head: ['Category', 'Tally'],
                rows: pets.map((nm, t) => [nm, { tally: vals[t] }]) };
            if (rng() < 0.5) {
                const ask = rc(rng, [
                    `Refer to the tally chart. What is the total number of responses for ${A} and ${B} together?`,
                    `Refer to the tally chart. Find the combined frequency of ${A} and ${B}.`,
                ]);
                return { clue: ask, answer: String(va + vb), answerDisplay: `$${va + vb}$`,
                    worked: `Count the tally marks: $${va} + ${vb} = ${va + vb}$.`, diagram };
            }
            const ask = rc(rng, [
                `Refer to the tally chart. How many more responses were recorded for ${A} than for ${B}?`,
                `Refer to the tally chart. What is the difference between the frequencies of ${A} and ${B}?`,
            ]);
            return { clue: ask, answer: String(va - vb), answerDisplay: `$${va - vb}$`,
                worked: `Count the tally marks: $${va} - ${vb} = ${va - vb}$.`, diagram };
        }
        const f = diff === 'Easy' ? ri(rng, 2, 9) : ri(rng, 3, 18), groups = Math.floor(f / 5), rem = f % 5;
        const pets = rc(rng, [['Dog', 'Cat', 'Fish', 'Bird'], ['Red', 'Blue', 'Green', 'Yellow'], ['Walk', 'Bus', 'Car', 'Bike']]);
        const others = pets.slice(1).map(() => ri(rng, 2, 14));
        const which = ri(rng, 0, 3);
        const tallies = pets.map((_, i) => (i === which ? f : others[i > which ? i - 1 : i]));
        const who = pets[which];
        const readAsk = diff === 'Easy'
            ? rc(rng, [`What is the {{concept:frequency}} of ${who}?`, `Use the tally marks to find how many responses were recorded for ${who}.`,
                `Count the tally marks for ${who}. What is its {{concept:frequency}}?`, `How many responses are recorded for ${who}?`])
            : `What is the {{concept:frequency}} of ${who}?`;
        return { clue: `The tally chart shows a class survey. ${readAsk}`,
            answer: String(f), answerDisplay: `$${f}$`,
            worked: `$5 \\times ${groups}${rem ? ` + ${rem}` : ''} = ${f}$`,
            diagram: { type: 'table', essential: true, head: ['Category', 'Tally', 'Frequency'],
                rows: pets.map((nm, i) => [nm, { tally: tallies[i] }, i === which ? { q: true } : tallies[i]]) } };
    }

    if (op === 'dot-plot-read') {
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

    const graphLabel = t => t[0].toUpperCase() + t.slice(1);
    if (op === 'graph-choice' && diff === 'Easy') {
        // one direct step: a familiar purpose matched to its graph (three types)
        const c = rc(rng, [
            ['how many students chose each favourite colour, so the colours can be compared', 'column graph'],
            ['how many students own each kind of pet, so the pets can be compared', 'column graph'],
            ['how temperature changes over a day', 'line graph'],
            ['a plant’s height measured each week', 'line graph'],
            ['what part of the whole school is in each house team', 'sector (pie) graph'],
            ['what part of the whole budget is spent in each category', 'sector (pie) graph'],
        ]);
        const ask = rc(rng, ['Which graph best displays', 'Which type of graph would be most suitable to show', 'What type of graph best shows']);
        // A choice between three graph types, so nothing to work out.
        const m = mcq(rng, `${ask} ${c[0]}?`, [c[1], ...['column graph', 'sector (pie) graph', 'line graph'].filter(t => t !== c[1])].map(graphLabel));
        return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay, noWorking: true,
            worked: `A ${c[1]} is the most appropriate display here.` };
    }
    if (op === 'graph-choice' && diff === 'Hard') {
        // two steps: first decide what kind of data it is (grouped or ungrouped, categorical,
        // a share of a whole, or a change over time), then choose the display that suits it
        const [desc, type, wrong, why] = rc(rng, [
            ['the masses of $40$ parcels, measured to one decimal place and grouped into intervals of 5 kg',
                'histogram', ['column graph', 'sector (pie) graph', 'line graph'],
                'the masses are continuous and grouped into intervals, so the bars touch in a histogram'],
            ['the number of siblings each of $30$ students has, where every count is a whole number from 0 to 6',
                'column graph', ['histogram', 'line graph', 'sector (pie) graph'],
                'the counts are ungrouped whole numbers, so separate bars with gaps make a column graph'],
            ['the share of $200$ votes that each candidate received, so each candidate’s part of the whole is visible',
                'sector (pie) graph', ['column graph', 'line graph', 'histogram'],
                'each candidate is a part of one whole, so a sector graph is the best choice'],
            ['the temperature, recorded every hour from 6 am to 6 pm, so the trend through the day can be followed',
                'line graph', ['column graph', 'histogram', 'sector (pie) graph'],
                'the temperature is measured over time, so a line graph shows the change'],
            ['the times, in seconds, of $12$ runners, where every individual time should still be visible',
                'dot plot', ['histogram', 'sector (pie) graph', 'line graph'],
                'a dot plot keeps every individual value visible for a small set of data'],
            ['the number of books sold in each of five genres, so the genres can be compared',
                'column graph', ['histogram', 'line graph', 'sector (pie) graph'],
                'the genres are separate categories, so a column graph compares them'],
        ]);
        const stemH = rc(rng, [
            `Which graph is the most suitable to display ${desc}?`,
            `A teacher records ${desc}. Which graph should be used?`,
            `Choose the best graph to display ${desc}.`,
            `Which graph would most clearly show ${desc}?`,
        ]);
        const mH = mcq(rng, stemH, [type, ...wrong]);
        return { clue: mH.clue, answer: mH.answer, answerDisplay: mH.answerDisplay, noWorking: true,
            worked: `${why.charAt(0).toUpperCase()}${why.slice(1)}. A ${type} is the best choice.` };
    }
    if (op === 'graph-choice' && diff === 'Medium' && rng() < 0.5) {
        // worded purpose, no graph named: the student reasons from what the graph must show
        const [purpose, type, why] = rc(rng, [
            ['how a plant’s height grows over several weeks', 'line graph', 'a line graph shows change over time'],
            ['the marks each student scored in a test, so the spread of the scores is visible', 'dot plot', 'a dot plot shows every value and the spread of the data'],
            ['what fraction of a family’s budget goes to food, rent and transport', 'sector (pie) graph', 'a sector graph shows each part as a share of the whole'],
            ['how many students chose each sport, so the sports can be compared', 'column graph', 'a column graph compares separate categories'],
            ['how the temperature changes through a day', 'line graph', 'a line graph shows change over time'],
            ['what share of a class walks, rides or catches the bus to school', 'sector (pie) graph', 'a sector graph shows each part as a share of the whole'],
            ['the heights of 20 students, measured to the nearest centimetre, so every value is visible', 'dot plot', 'a dot plot shows every value and the spread of the data'],
            ['how many goals each team scored in a season, so the teams can be compared', 'column graph', 'a column graph compares separate categories'],
        ]);
        const stem = rc(rng, [
            `Which graph is the best choice to show ${purpose}?`,
            `A teacher wants a graph to show ${purpose}. Which graph should be used?`,
            `Which graph would most clearly show ${purpose}?`,
            `Choose the most suitable graph to show ${purpose}.`,
        ]);
        const TYPES = ['column graph', 'sector (pie) graph', 'line graph', 'dot plot'];
        const m = mcq(rng, stem, [type, ...TYPES.filter(t => t !== type)]);
        return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay, noWorking: true,
            worked: `${why}, so a ${type} is the best choice.` };
    }
    if (op === 'graph-choice') {
        const c = rc(rng, [
            ['how many students chose each favourite colour, so the colours can be compared', 'column graph'],
            ['how many students own each kind of pet, so the pets can be compared', 'column graph'],
            ['what part of the whole budget is spent in each category', 'sector (pie) graph'],
            ['what part of the whole school is in each house team', 'sector (pie) graph'],
            ['how temperature changes over a day', 'line graph'],
            ['a plant’s height measured each week', 'line graph'],
            ['the spread of a set of test scores', 'dot plot'],
            ['the times for a class to run 100 m', 'dot plot'],
            ['the number of votes each candidate received in a school election, so the candidates can be compared', 'column graph'],
            ['the number of students who walk, ride or catch the bus to school, so the ways of travelling can be compared', 'column graph'],
            ['the share of a family’s weekly budget spent on food, rent and transport', 'sector (pie) graph'],
            ['how a day’s 24 hours are split between sleep, school and other activities', 'sector (pie) graph'],
            ['the number of visitors to a museum each month for a year', 'line graph'],
            ['the balance of a savings account at the end of each month', 'line graph'],
            ['the heights of 20 students measured to the nearest centimetre', 'dot plot'],
            ['the minutes each student spent on homework last night', 'dot plot'],
        ]);
        const ask = rc(rng, ['Which graph best displays', 'Which type of graph would be most suitable to show', 'Which graph would be the best choice to display']);
        // A choice between the four graph types, so nothing to work out.
        const m = mcq(rng, `${ask} ${c[0]}?`, [c[1], ...['column graph', 'sector (pie) graph', 'line graph', 'dot plot'].filter(t => t !== c[1])].map(graphLabel));
        return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay, noWorking: true,
            worked: `A ${c[1]} is the most appropriate display here.` };
    }

    // data-type. Easy and Medium: categorical or numerical. Hard: numerical
    // data sorted further as discrete (counted) or continuous (measured).
    // Each question is either multiple choice (noWorking: nothing to work out)
    // or asks for the classification and a reason (the working area stays).
    // Hard is two steps: first decide whether the data is numerical at all (a jersey number
    // is a label), then whether a numerical value is counted or measured. So Hard mixes in
    // categorical items and offers three choices.
    const DATA_ITEMS = diff === 'Hard' ? [
        ['the jersey number of a netball player', 'categorical', 'jersey numbers are labels, not amounts'],
        ['the colour of a student’s school bag', 'categorical', 'colours are names, not amounts'],
        ['the postcode someone lives in', 'categorical', 'a postcode is a label for a place'],
        ['the make of a family’s car', 'categorical', 'car makes are names, not amounts'],
        ['the number of siblings a student has', 'discrete', 'siblings are counted in whole numbers'],
        ['the number of goals scored in a match', 'discrete', 'goals are counted in whole numbers'],
        ['the number of books read by a student this term', 'discrete', 'books are counted in whole numbers'],
        ['the number of pets a family owns', 'discrete', 'pets are counted in whole numbers'],
        ['the mass of a parcel in kg', 'continuous', 'mass is measured and can take any value'],
        ['the time taken to finish a puzzle', 'continuous', 'time is measured and can take any value'],
        ['the height of a plant in cm', 'continuous', 'height is measured and can take any value'],
        ['the temperature of a room in degrees Celsius', 'continuous', 'temperature is measured on a smooth scale'],
    ] : [
        ['a person’s eye colour', 'categorical', 'eye colours are labels, such as brown or blue'],
        ['the brand of a car', 'categorical', 'car brands are names, not amounts'],
        ['a student’s favourite sport', 'categorical', 'sports are named categories, not amounts'],
        ['the postcode someone lives in', 'categorical', 'a postcode is a label for a place'],
        ['the type of pet a family owns', 'categorical', 'pet types are names, such as dog or cat'],
        ['the number of siblings a student has', 'numerical', 'the number of siblings is a count'],
        ['the mass of a parcel in kg', 'numerical', 'mass is measured, so it is an amount'],
        ['the number of goals scored in a match', 'numerical', 'goals are counted in whole numbers'],
        ['the time taken to finish a puzzle', 'numerical', 'time is measured, so it is an amount'],
        ['the height of a plant in cm', 'numerical', 'height is measured, so it is an amount'],
    ];
    const [item, kind, clause] = rc(rng, DATA_ITEMS);
    const cap = s => s[0].toUpperCase() + s.slice(1);
    const worked = `This data is ${kind}, because ${clause}.`;
    // Two options, the correct one first (mcq() shuffles them onto A-B).
    const other = kind === 'discrete' ? 'continuous' : kind === 'continuous' ? 'discrete'
        : kind === 'categorical' ? 'numerical' : 'categorical';
    const survey = diff === 'Medium';
    if (rng() < 0.5) {
        const stem = diff === 'Hard'
            ? rc(rng, [`Which type of data is ${item}?`,
                `Classify the data ${item}. Which type is it?`])
            : survey
                ? rc(rng, [`A class survey records ${item}. Which type of data is this?`,
                    `A researcher collects data on ${item}. Which type of data is it?`])
                : rc(rng, [`Which type of data is ${item}?`, `Choose the correct type of data for ${item}.`]);
        const choices = diff === 'Hard'
            ? [cap(kind), ...['Categorical', 'Discrete', 'Continuous'].filter(t => t !== cap(kind))]
            : [cap(kind), cap(other)];
        const m = mcq(rng, stem, choices);
        return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay, noWorking: true, worked };
    }
    const clueText = diff === 'Hard'
        ? rc(rng, [`Classify the data ${item} as categorical, discrete or continuous, and give a reason.`,
            `State whether the data ${item} is categorical, discrete or continuous. Give a reason.`,
            `Is the data ${item} categorical, discrete or continuous? Give a reason.`])
        : survey
            ? rc(rng, [`A class survey records ${item}. Is this data categorical or numerical? Give a reason.`,
                `A researcher collects data on ${item}. State whether it is categorical or numerical, and give a reason.`])
            : rc(rng, [`Classify the data ${item} as categorical or numerical. Give a reason.`,
                `Is the data ${item} categorical or numerical? Give a reason.`,
                `State whether the data ${item} is categorical or numerical, and give a reason.`]);
    // The answer gives the classification and a short model reason (at most 60 characters).
    const full = `${cap(kind)}: ${clause}.`;
    return { clue: clueText, answer: full, answerDisplay: full, worked };
}
