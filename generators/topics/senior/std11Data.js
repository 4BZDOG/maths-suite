// generators/topics/senior/std11Data.js — Year 11 Standard, Data analysis (MST-11-08), first half:
// sampling, surveys and data types, and displays of grouped and ungrouped data. Centre, spread,
// quartiles and box plots are in std11Summary.js.
//   Easy   — name it, or read one value from a table or graph
//   Medium — work out a sample size, complete a table, read a cumulative graph
//   Hard   — find and fix a fault, work backwards, judge a misleading graph

import { mcq, rc, rcFresh, ri, round } from '../../genUtils.js';
import { amount, eq, n, onEdge, say, shown, step, table, thin, readOff } from '../../shared/senior.js';
import { ordered, sum, times } from '../../shared/summary.js';

export const list = (values) => values.map(n).join(', ');

// ── Sampling, surveys and data types ────────────────────────────────────────────
const METHODS = [
    ['Simple random sampling', 'every member has the same chance and nothing but chance decides', [
        (k) => `A principal puts every student number into a computer, which picks ${n(k)} of them at random.`,
        (k) => `The names of all club members go into a barrel and ${n(k)} are drawn out without looking.`,
        (k) => `A council numbers every house in town and uses a random number generator to choose ${n(k)}.`]],
    ['Systematic sampling', 'members are taken at a regular interval', [
        (k) => `A factory tests every ${n(k)}th bottle that comes off the line.`,
        (k) => `A ranger starts with a tree chosen at random, then measures every ${n(k)}th tree along the track.`,
        (k) => `A shop asks every ${n(k)}th customer through the door to answer one question.`]],
    ['Stratified sampling', 'each group is sampled in proportion to its size', [
        (k) => `A school picks students at random from each year group, taking ${n(k)}% of every year.`,
        (k) => `A company has office staff and drivers. It picks ${n(k)}% of the office staff and ${n(k)}% of the drivers at random.`,
        (k) => `A gym splits its members by age group and randomly picks ${n(k)}% of each group.`]],
    ['Self-selected sampling', 'people decide for themselves whether to take part', [
        (k) => `A radio station asks listeners to phone in with their opinion, and ${n(k)} people call.`,
        (k) => `A website shows a poll to every visitor, and ${n(k)} of them choose to answer it.`,
        (k) => `A café leaves feedback cards on its tables, and ${n(k)} customers fill one in.`]],
];
const TYPES = [
    ['Categorical, nominal', 'the answers are names with no order', ['eye colour', 'the brand of phone a student owns', 'the suburb a person lives in', 'the language spoken at home', 'blood type', 'the type of car a family drives']],
    ['Categorical, ordinal', 'the answers are categories that go in order', ['a rating of poor, fair, good or excellent', 'T-shirt size (S, M, L, XL)', 'the grade (A to E) on a report', 'a film rating from one star to five stars', 'finishing place in a race', 'level of agreement, from strongly disagree to strongly agree']],
    ['Numerical, discrete', 'the values are counted', ['the number of siblings a student has', 'the number of goals in a match', 'the number of cars passing a school in an hour', 'the number of texts sent in a day', 'the number of pages in a book', 'the number of pets in a household']],
    ['Numerical, continuous', 'the values are measured', ['the mass of a newborn baby', 'the time taken to run $100$ m', 'the height of a sunflower', 'the temperature at noon', 'the volume of water in a tank', 'the length of a phone call']],
];
const STRATA = [
    ['A school', 'students', ['Year 7', 'Year 9', 'Year 11']], ['A high school', 'students', ['Year 8', 'Year 10', 'Year 12']],
    ['A company', 'staff', ['Office', 'Warehouse', 'Drivers']], ['A sports club', 'members', ['Juniors', 'Seniors', 'Masters']],
    ['A hospital', 'staff', ['Nurses', 'Doctors', 'Support']], ['A farm', 'animals', ['Sheep', 'Cattle', 'Goats']],
];
/** Three groups and a sample that splits between them in whole numbers. */
function strata(rng) {
    const [place, who, groups] = rcFresh(rng, STRATA, 's6 strata'), k = rc(rng, [5, 8, 10, 12, 15, 20]), parts = groups.map(() => ri(rng, 4, 24));
    if (new Set(parts).size < 3) return null;
    return { place, who, groups, k, parts, sizes: parts.map(p => p * k), N: k * sum(parts), size: sum(parts) };
}
const BIASED = [
    ['A gym surveys the people training at $5{:}30$ am about its opening hours.', 'Members who train later are left out', ['The sample is too random', 'Opening hours cannot be surveyed', 'Every member was asked']],
    ['A council asks people at a bus stop whether the town needs more buses.', 'People who already catch the bus are over-represented', ['Bus users should never be surveyed', 'The question is about numbers', 'Every resident was asked']],
    ['A teacher surveys the chess club to find how students spend lunch time.', 'The club does not represent all students', ['Lunch time is categorical data', 'The sample is stratified', 'A survey cannot ask about time']],
    ['A company emails customers a survey about how easily they use the internet.', 'People who rarely go online are unlikely to reply', ['Emails give continuous data', 'Emails reach every person equally', 'The survey should be longer']],
    ['A reporter asks fans leaving a football match which sport is the most popular.', 'Football fans are over-represented', ['Sport is numerical data', 'Fans were chosen systematically', 'Too many sports were listed']],
    ['A student phones home landlines at $11$ am on a weekday to ask about working hours.', 'People at work are left out', ['Phone surveys are always random', 'Working hours are nominal data', 'The sample is a census']],
];
const FAULTS = [
    ['Don\'t you agree that the school day is far too long?', 'It leads people towards one answer', 'What do you think about the length of the school day?'],
    ['How much do you enjoy the wonderful new library?', 'It leads people towards one answer', 'How would you rate the new library?'],
    ['Do you like the canteen\'s food and prices?', 'It asks two things at once', 'How would you rate the canteen\'s prices?'],
    ['Are the coach and the training times good?', 'It asks two things at once', 'How suitable are the training times?'],
    ['How old are you? $10$–$15$, $15$–$20$, $20$–$25$', 'The answer choices overlap', 'How old are you? $10$–$14$, $15$–$19$, $20$–$24$'],
    ['How many hours do you work? $0$–$5$, $5$–$10$, $10$–$15$', 'The answer choices overlap', 'How many whole hours do you work? $0$–$4$, $5$–$9$, $10$ or more'],
    ['Do you exercise a lot?', 'Its wording means different things to different people', 'How many days did you exercise last week?'],
    ['Do you use your phone often?', 'Its wording means different things to different people', 'How many hours did you use your phone yesterday?'],
];
const FAULT_NAMES = [...new Set(FAULTS.map(f => f[1]))];
const ONLINE = [['A news site', 'readers', 'support a new stadium'], ['A radio show', 'listeners', 'want a lower speed limit'], ['A game company', 'players', 'like the latest update'], ['A TV program', 'viewers', 'want daylight saving to end']];
const RHYTHM = [
    ['A café counts its customers on every $7$th day.', 'It always counts the same day of the week'],
    ['A bus company checks how full its buses are at $8$ am every day.', 'It only sees the morning peak'],
    ['A street has a corner house at every $10$th number. A survey visits every $10$th house.', 'It only visits corner houses'],
    ['A machine has $6$ moulds that are used in turn. An inspector tests every $6$th cup.', 'It only tests cups from one mould'],
    ['A school lists each class of $25$ with the captain first. A survey takes every $25$th name, starting with the first.', 'It only asks class captains'],
];

const SAMPLING = {
    Easy: [
        function method(rng) {
            const [name, why, texts] = rcFresh(rng, METHODS, 's6 methods'), k = name.startsWith('Strat') ? rc(rng, [5, 8, 10, 15, 20]) : name.startsWith('Sys') ? rc(rng, [10, 14, 15, 20, 25, 30]) : step(rng, 40, 200, 10);
            return { clue: `${rc(rng, texts)(k)} Name the sampling method.`, ...say(name), worked: `${name}: ${why}` };
        },
        function dataType(rng) {
            const [name, why, things] = rcFresh(rng, TYPES, 's6 types');
            return { clue: `Classify the data as categorical (nominal or ordinal) or numerical (discrete or continuous): ${rcFresh(rng, things, `s6 ${name}`)}.`, ...say(name), worked: `${name}: ${why}` };
        },
        function whichIs(rng) {
            const i = rcFresh(rng, [0, 1, 2, 3], 's6 which'), [name, why, things] = TYPES[i], [family, kind] = name.split(', ');
            const cap = (s) => s[0].toUpperCase() + s.slice(1);
            return { ...mcq(rng, `Which of these is ${family.toLowerCase()} data that is ${kind}?`, [i, ...[0, 1, 2, 3].filter(j => j !== i)].map(j => cap(rc(rng, j === i ? things : TYPES[j][2])))), worked: `In ${kind} data, ${why}` };
        },
        function interval(rng) {
            const k = rc(rng, [5, 8, 12, 15, 20, 25, 30, 40]), s = step(rng, 20, 80, 5), N = k * s;
            return { clue: `A systematic sample of ${n(s)} is taken from a list of ${n(N)} ${rc(rng, ['names', 'members', 'patients', 'parcels'])}. Every how many should be chosen?`, answer: String(k), answerDisplay: `Every ${n(k)}th`, worked: `$${thin(N)} \\div ${s} = ${k}$` };
        },
        function census(rng) {
            const c = rcFresh(rng, [
                ['A teacher asks every student in the class', 'about a class trip', true], ['A bakery tastes one loaf from each batch', 'to check its bread', false],
                ['A club emails all of its members, and all of them reply', 'about a new uniform', true], ['A council asks $300$ of its $40\\,000$ residents', 'about a new park', false],
                ['A light globe maker burns $50$ globes until they fail', 'to find how long they last', false], ['An airline checks every passenger\'s ticket', 'before a flight', true],
            ], 's6 census');
            return { clue: `${c[0]} ${c[1]}. Is this a census or a sample?`, ...say(c[2] ? 'A census' : 'A sample'), worked: c[2] ? 'Every member of the population is included, so it is a census' : 'Only part of the population is included, so it is a sample' };
        },
        function percentOf(rng) {
            const p = rc(rng, [4, 5, 8, 10, 12, 15, 20, 25]), N = step(rng, 200, 3000, 100), s = N * p / 100;
            return { clue: `A survey samples ${n(s)} of the ${n(N)} ${rc(rng, ['students at a school', 'people in a village', 'staff at a hospital', 'members of a union'])}. What percentage of the population is in the sample?`, ...amount(p, '%'), worked: `$\\frac{${thin(s)}}{${thin(N)}} \\times 100 = ${p}$` };
        },
        function population(rng) {
            const c = rcFresh(rng, [['the TV habits of teenagers in NSW', 'All teenagers in NSW', 'teenagers at one shopping centre'], ['how long a brand of battery lasts', 'All batteries of that brand', 'batteries from one shop'], ['the travel times of the staff at a hospital', 'All staff at the hospital', 'staff in one ward'], ['the mass of the fish in a lake', 'All fish in the lake', 'fish caught in one net'], ['the views of a school\'s students on homework', 'All students at the school', 'students in the library']], 's6 population'), k = step(rng, 20, 90, 5);
            return { clue: `To study ${c[0]}, a researcher records data on ${n(k)} ${c[2]}. What is the population?`, ...say(c[1]), worked: `The population is the whole group being studied. The ${n(k)} recorded are the sample` };
        },
    ],
    Medium: [
        function oneStratum(rng) {
            const s = strata(rng);
            if (!s) return null;
            const i = ri(rng, 0, 2);
            return { clue: `${s.place} has ${n(s.N)} ${s.who}, and ${n(s.sizes[i])} of them are in the group "${s.groups[i]}". A stratified sample of ${n(s.size)} is taken. How many should come from this group?`, ...amount(s.parts[i]), worked: `$\\frac{${thin(s.sizes[i])}}{${thin(s.N)}} \\times ${s.size} = ${s.parts[i]}$` };
        },
        function stratumTable(rng) {
            const s = strata(rng);
            if (!s) return null;
            const i = ri(rng, 0, 2);
            return { clue: `The table shows the ${s.who} of ${s.place.replace(/^A/, 'a')}. A stratified sample of ${n(s.size)} is taken. Find the missing sample size.`, ...amount(s.parts[i]), worked: `The total is ${n(s.N)}. $\\frac{${thin(s.sizes[i])}}{${thin(s.N)}} \\times ${s.size} = ${s.parts[i]}$`, diagram: table(['Group', 'Number', 'Sample'], s.groups.map((g, j) => [g, s.sizes[j], j === i ? '?' : s.parts[j]])) };
        },
        function nthChosen(rng) {
            const k = rc(rng, [6, 8, 9, 12, 15, 18, 25]), s = ri(rng, 2, k - 1), m = ri(rng, 5, 12), v = s + (m - 1) * k;
            return { clue: `In a systematic sample, every ${n(k)}th person on a list is chosen, starting with number ${n(s)}. What is the number of the ${n(m)}th person chosen?`, ...amount(v), worked: `$${s} + ${m - 1} \\times ${k} = ${v}$` };
        },
        function bias(rng) {
            const [text, right, wrong] = rcFresh(rng, BIASED, 's6 bias');
            return { ...mcq(rng, `${text} Why might the sample not represent the population?`, [right, ...wrong]), worked: `${right}, so the results may not hold for everyone` };
        },
        function pickMethod(rng) {
            const i = ri(rng, 0, 3), [name, why] = METHODS[i], k = rc(rng, [10, 15, 20]), k2 = [80, 20, 10, 120];
            return { ...mcq(rng, `Which description is ${name.toLowerCase()}?`, [i, ...[0, 1, 2, 3].filter(j => j !== i)].map(j => rc(rng, METHODS[j][2])(j === i && i === 2 ? k : k2[j]))), worked: `In ${name.toLowerCase()}, ${why}` };
        },
        function recorded(rng) {
            const c = rcFresh(rng, [
                ['Age is usually numerical.', 'child, teenager or adult', 'Categorical, ordinal'], ['A test mark is usually numerical.', 'a grade from A to E', 'Categorical, ordinal'],
                ['Height is usually numerical.', 'short, average or tall', 'Categorical, ordinal'], ['Travel to school can be recorded in many ways.', 'the number of minutes, to any decimal', 'Numerical, continuous'],
                ['Travel to school can be recorded in many ways.', 'bus, train, car or walking', 'Categorical, nominal'], ['Exercise can be recorded in many ways.', 'the number of sessions in a week', 'Numerical, discrete'],
                ['Exercise can be recorded in many ways.', 'never, sometimes or often', 'Categorical, ordinal'], ['Music can be recorded in many ways.', 'favourite style', 'Categorical, nominal'],
            ], 's6 recorded');
            const why = TYPES.find(t => t[0] === c[2])[1];
            return { clue: `${c[0]} In one survey it is recorded as ${c[1]}. ${rc(rng, ['What type of data does this survey collect?', 'Classify the data that this survey collects.'])}`, ...say(c[2]), worked: `${c[2]}: ${why}` };
        },
        function samplePercent(rng) {
            const s = strata(rng);
            if (!s || !Number.isInteger(100 / s.k)) return null;
            return { clue: `A researcher randomly picks ${n(100 / s.k)}% of each group in the table. How many are picked altogether?`, ...amount(s.size), worked: `$${s.sizes.map(thin).join(' + ')} = ${thin(s.N)}$, and $${thin(s.N)} \\times ${round(1 / s.k, 4)} = ${s.size}$`, diagram: table(['Group', 'Number'], s.groups.map((g, j) => [g, s.sizes[j]])) };
        },
        function capture(rng) {
            const k = rc(rng, [8, 10, 12, 15, 20, 25]), s = ri(rng, 2, k), m = ri(rng, 15, 40), N = s + (m - 1) * k + ri(rng, 0, k - 1);
            return { clue: `A list has ${n(N)} names. A systematic sample starts at name ${n(s)} and takes every ${n(k)}th name after it. What is the last name number chosen?`, ...amount(s + (m - 1) * k), worked: `$${N} - ${s} = ${N - s}$, which holds ${n(m - 1)} full steps of ${n(k)}. $${s} + ${m - 1} \\times ${k} = ${s + (m - 1) * k}$` };
        },
    ],
    Hard: [
        function findFault(rng) {
            const [q, fault] = rcFresh(rng, FAULTS, 's6 faults');
            return { ...mcq(rng, `A survey asks: "${q}" ${rc(rng, ['What is the main fault in this question?', 'Why is this a poor survey question?'])}`, [fault, ...FAULT_NAMES.filter(f => f !== fault)]), worked: `${fault}, so the answers would not be reliable` };
        },
        function fixFault(rng) {
            const f = rcFresh(rng, FAULTS, 's6 fixes'), others = FAULTS.filter(o => o[1] !== f[1]);
            const wrong = FAULT_NAMES.filter(name => name !== f[1]).map(name => rc(rng, others.filter(o => o[1] === name))[0]);
            return { ...mcq(rng, 'Which of these is the best survey question?', [f[2], ...wrong]), worked: 'It is neutral, asks one clear thing, and its choices do not overlap' };
        },
        function backToGroup(rng) {
            const s = strata(rng);
            if (!s) return null;
            const i = ri(rng, 0, 2);
            return { clue: `A stratified sample of ${n(s.size)} is taken from the ${n(s.N)} ${s.who} of ${s.place.replace(/^A/, 'a')}. The sample has ${n(s.parts[i])} from the group "${s.groups[i]}". How many ${s.who} are in that group?`, ...amount(s.sizes[i]), worked: `Each one sampled stands for $${thin(s.N)} \\div ${s.size} = ${s.k}$\n$${s.parts[i]} \\times ${s.k} = ${thin(s.sizes[i])}$` };
        },
        function overRepresented(rng) {
            const s = strata(rng);
            if (!s) return null;
            const d = ri(rng, 2, 3), order = ordered([0, 1, 2]).sort(() => rng() - 0.5), taken = [...s.parts];
            taken[order[0]] += d; taken[order[1]] -= d;
            if (taken.some(t => t < 1)) return null;
            return { clue: `A sample should be stratified, but one group is over-represented. Which group is it, and by how many?`, ...say(`${s.groups[order[0]]}, by $${d}$`), worked: `$${thin(s.N)} \\div ${s.size} = ${s.k}$, so $1$ in every $${s.k}$ is sampled\n${s.groups[order[0]]} should have $${thin(s.sizes[order[0]])} \\div ${s.k} = ${s.parts[order[0]]}$\n$${taken[order[0]]} - ${s.parts[order[0]]} = ${d}$ too many`, diagram: table(['Group', 'Number', 'Sample'], [...s.groups.map((g, j) => [g, s.sizes[j], taken[j]]), ['Total', s.N, s.size]]) };
        },
        function selfSelected(rng) {
            const [who, people, claim] = rcFresh(rng, ONLINE, 's6 online'), N = step(rng, 2000, 9000, 500), p = ri(rng, 62, 91);
            return { ...mcq(rng, `${who} runs an online poll. Of the ${n(N)} ${people} who vote, ${n(p)}% ${claim}. It reports that "${n(p)}% of Australians ${claim}". Why is this claim not justified?`, ['Only people who chose to vote were counted', `${n(N)} people is too few for any poll`, 'A percentage cannot describe opinions', 'The sample was chosen at random']), worked: 'The sample is self-selected: people with strong views are more likely to vote, and only its own audience saw the poll' };
        },
        function rhythm(rng) {
            const [text, right] = rcFresh(rng, RHYTHM, 's6 rhythm');
            return { ...mcq(rng, `${text} Why is this sample likely to be biased?`, [right, 'The sampling interval changes', 'Every member of the population is included', rc(rng, ['The data is not numerical', 'It uses random numbers'])]), worked: `${right}, because the interval matches a pattern in the population` };
        },
        function groupsFromRatio(rng) {
            const s = strata(rng);
            if (!s) return null;
            const [a, b, c] = s.parts;
            return { clue: `A stratified sample of ${s.who} has ${n(a)} from "${s.groups[0]}", ${n(b)} from "${s.groups[1]}" and ${n(c)} from "${s.groups[2]}". There are ${n(s.sizes[0])} ${s.who} in "${s.groups[0]}". Find the size of the whole population.`, ...amount(s.N), worked: `Each one sampled stands for $${thin(s.sizes[0])} \\div ${a} = ${s.k}$\nThe sample has $${a} + ${b} + ${c} = ${s.size}$\n$${s.size} \\times ${s.k} = ${thin(s.N)}$` };
        },
        function estimateTotal(rng) {
            const s = step(rng, 40, 120, 20), f = ri(rng, 6, s / 2), k = rc(rng, [10, 15, 20, 25, 30]), N = s * k;
            const c = rcFresh(rng, [['voters', 'say they would vote early', 'electorate'], ['students', 'walk to school', 'district'], ['households', 'have solar panels', 'suburb'], ['parcels', 'are damaged', 'warehouse'], ['trees', 'have a fungus', 'forest']], 's6 estimate');
            return { clue: `A random sample of ${n(s)} ${c[0]} finds that ${n(f)} ${c[2] === 'forest' ? 'of them ' : ''}${c[1]}. The whole ${c[2]} has ${n(N)} ${c[0]}. Estimate how many of them ${c[1]}.`, ...amount(f * k), worked: `The ${c[2]} is $${thin(N)} \\div ${s} = ${k}$ times the sample\n$${f} \\times ${k} = ${thin(f * k)}$` };
        },
    ],
};

// ── Displays ────────────────────────────────────────────────────────────────────
const COUNTS = [
    ['the number of pets owned by each student in a class', 'Pets', 'students'], ['the goals scored by a team in each match', 'Goals', 'matches'],
    ['the number of siblings of each member of a club', 'Siblings', 'members'], ['the number of people in each car at a checkpoint', 'People', 'cars'],
    ['the number of coffees each worker buys in a week', 'Coffees', 'workers'], ['the number of late trains on each day of a survey', 'Late trains', 'days'],
];
const CLASSES = [
    ['Mark', 'the marks of a class in a test', 'students', 40, 10], ['Age (years)', 'the ages of people at a cinema', 'people', 10, 10],
    ['Time (min)', 'the waiting times of patients at a clinic', 'patients', 0, 10], ['Mass (kg)', 'the masses of bags at an airport', 'bags', 5, 5],
    ['Height (cm)', 'the heights of the players in a squad', 'players', 160, 5], ['Speed (km/h)', 'the speeds of cars past a school', 'cars', 30, 5],
];
/** A count from 0 or 1 upwards with a frequency for each. */
function counts(rng, k = 5) {
    const [text, head, who] = rcFresh(rng, COUNTS, 's6 counts'), from = head === 'People' ? 1 : 0;
    return { text, head, who, xs: times(k, i => from + i), f: times(k, () => ri(rng, 2, 9)) };
}
const cumul = (f) => f.map((_, i) => sum(f.slice(0, i + 1)));
const cumulTable = (head, xs, f, hide = {}) => table([head, 'Frequency', 'Cumulative frequency'], xs.map((x, i) => [x, hide.f === i || hide.fs?.includes(i) ? (hide.f === i ? '?' : '') : f[i], hide.c === i ? '?' : cumul(f)[i]]));
/** Classes that follow on from each other, as continuous data has them. */
function classes(rng, k = 5) {
    const [title, text, who, lo, w] = rcFresh(rng, CLASSES, 's6 classes');
    const f = times(k, () => ri(rng, 2, 12));
    return { title, text, who, w, lo, f, bins: f.map((freq, i) => ({ label: `${lo + i * w}–${lo + (i + 1) * w}`, from: lo + i * w, to: lo + (i + 1) * w, freq })) };
}
const histogram = (c, more = {}) => ({ type: 'histogram', essential: true, bins: c.bins, xTitle: c.title, yTitle: 'Frequency', ...more });
/** The histogram with its columns labelled by class centre, and other frequencies where given. */
const centred = (c, f = c.f) => histogram({ ...c, bins: c.bins.map((b, i) => ({ ...b, label: c.lo + (i + 0.5) * c.w, freq: f[i] })) }, { xTitle: `${c.title}, class centres` });
const ogive = (c) => histogram(c, { cumulative: true, polygon: true, yTitle: 'Cumulative frequency' });
const SHAPES = [
    ['Symmetrical', [[2, 5, 8, 5, 2], [1, 4, 9, 4, 1], [3, 6, 9, 6, 3], [2, 6, 10, 6, 2]], 'the two sides match'],
    ['Positively skewed', [[8, 6, 4, 2, 1], [5, 9, 5, 2, 1], [9, 7, 3, 2, 1], [6, 8, 4, 2, 1]], 'the tail stretches towards the higher values'],
    ['Negatively skewed', [[1, 2, 4, 6, 8], [1, 2, 5, 9, 5], [1, 2, 3, 7, 9], [1, 2, 4, 8, 6]], 'the tail stretches towards the lower values'],
];
const SECTORS = [
    ['how students travel to school', 'students', ['Bus', 'Car', 'Walk', 'Bike']], ['the drinks sold at a café', 'drinks', ['Coffee', 'Tea', 'Juice', 'Water']],
    ['the sports played by club members', 'members', ['Tennis', 'Soccer', 'Netball', 'Golf']], ['the pets seen by a vet', 'pets', ['Dogs', 'Cats', 'Birds', 'Rabbits']],
];
const sector = (parts) => ({ type: 'sector-graph', essential: true, parts });
const SALES = [['Sales ($1000s)', ['May', 'June']], ['Members', ['2024', '2025']], ['Visitors', ['Sat', 'Sun']], ['Units sold', ['Brand A', 'Brand B']], ['Votes', ['Lee', 'Khan']]];
const BEST = [
    ['the share of a weekly budget spent on rent, food, transport and savings', 'Sector graph'], ['the temperature every hour during one day', 'Line graph'],
    ['the masses of $200$ apples, grouped into classes', 'Histogram'], ['the number of students who chose each of six sports', 'Column graph'],
    ['the height of a seedling, measured every day for a month', 'Line graph'], ['the times of $150$ runners in a race, grouped into classes', 'Histogram'],
    ['the fraction of a day spent on sleep, school, work and leisure', 'Sector graph'], ['the number of cars of each colour in a car park', 'Column graph'],
];
const BEST_WHY = { 'Sector graph': 'A sector graph shows the parts of one whole', 'Line graph': 'A line graph shows change over time', Histogram: 'A histogram shows grouped, continuous data', 'Column graph': 'A column graph compares separate categories' };

const DISPLAYS = {
    Easy: [
        function dotTotal(rng) {
            const c = counts(rng, 6), f = c.f.map(v => Math.min(6, v)), k = ri(rng, 2, 4), at = c.xs[k], v = sum(f.slice(k + 1));
            return { clue: `The dot plot shows ${c.text}. How many ${c.who} had more than ${n(at)}?`, ...amount(v), worked: `$${f.slice(k + 1).join(' + ')} = ${v}$`, ...(k === 4 ? { worked: `Only the last column is above ${n(at)}: $${v}$ dots` } : {}), diagram: { type: 'dot-plot', essential: true, counts: Object.fromEntries(c.xs.map((x, i) => [x, f[i]])), lo: c.xs[0], hi: c.xs.at(-1), title: c.head } };
        },
        function missingFreq(rng) {
            const c = counts(rng), i = ri(rng, 0, 4), N = sum(c.f), rest = c.f.filter((_, j) => j !== i);
            return { clue: `The table shows ${c.text}. There are ${n(N)} ${c.who} altogether. Find the missing frequency.`, ...amount(c.f[i]), worked: `$${N} - (${rest.join(' + ')}) = ${N} - ${N - c.f[i]} = ${c.f[i]}$`, diagram: table([c.head, 'Frequency'], c.xs.map((x, j) => [x, j === i ? '?' : c.f[j]])) };
        },
        function histTotal(rng) {
            const c = classes(rng), N = sum(c.f);
            return { clue: `The histogram shows ${c.text}. How many ${c.who} are there altogether?`, ...amount(N), worked: `$${c.f.join(' + ')} = ${N}$`, diagram: centred(c) };
        },
        function shape(rng) {
            const [name, sets, why] = rcFresh(rng, SHAPES, 's6 shapes'), c = classes(rng), f = rc(rng, sets), k = ri(rng, 1, 3);
            return { clue: `The histogram shows ${c.text}. Is the shape symmetrical, positively skewed or negatively skewed?`, ...say(name), worked: `${name}: ${why}`, diagram: centred(c, f.map(v => v * k)) };
        },
        function centre(rng) {
            const w = rc(rng, [5, 10, 20]), lo = w * ri(rng, 1, 12), hi = lo + w - 1;
            return { clue: `${rc(rng, ['Marks', 'Ages', 'Scores', 'Daily sales'])} are grouped into classes. Find the class centre of ${n(lo)}–${n(hi)}.`, ...amount((lo + hi) / 2), worked: `$\\frac{${lo} + ${hi}}{2} = ${(lo + hi) / 2}$` };
        },
        function sectorCount(rng) {
            const [text, who, names] = rcFresh(rng, SECTORS, 's6 sectors'), p = rc(rng, [[40, 30, 20, 10], [45, 25, 20, 10], [35, 30, 25, 10], [50, 25, 15, 10], [40, 25, 20, 15]]), N = step(rng, 40, 400, 20), i = ri(rng, 0, 3), v = N * p[i] / 100;
            return { clue: `The sector graph shows ${text}. There are ${n(N)} ${who} in total. How many are in the "${names[i]}" sector?`, ...amount(v), worked: `$\\frac{${p[i]}}{100} \\times ${N} = ${v}$`, diagram: sector(names.map((name, j) => ({ name, share: p[j], s: `${p[j]}%` }))) };
        },
        function lineRise(rng) {
            const pts = times(5, () => 5 * ri(rng, 2, 9)), days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], i = ri(rng, 0, 3), d = pts[i + 1] - pts[i];
            if (!d) return null;
            const c = rcFresh(rng, ['Customers', 'Emails', 'Parcels', 'Calls'], 's6 line');
            return { clue: `The line graph shows the number of ${c.toLowerCase()} at a business each day. By how much did it ${d > 0 ? 'rise' : 'fall'} from ${days[i]} to ${days[i + 1]}?`, ...amount(Math.abs(d)), worked: `$${Math.max(pts[i], pts[i + 1])} - ${Math.min(pts[i], pts[i + 1])} = ${Math.abs(d)}$`, diagram: { type: 'data-graph', kind: 'line', essential: true, step: 10, top: 50, minor: true, yTitle: c, points: pts.map((v, j) => ({ x: days[j], v })) } };
        },
    ],
    Medium: [
        function cumulCell(rng) {
            const c = counts(rng), i = ri(rng, 1, 4), cf = cumul(c.f);
            return { clue: `The table shows ${c.text}. Find the missing cumulative frequency.`, ...amount(cf[i]), worked: `$${cf[i - 1]} + ${c.f[i]} = ${cf[i]}$`, diagram: cumulTable(c.head, c.xs, c.f, { c: i }) };
        },
        function ogiveMedian(rng) {
            const c = classes(rng), i = ri(rng, 1, 3), cf = cumul(c.f), N = cf[4];
            if (cf[i] * 2 !== N) return null;
            const v = c.lo + (i + 1) * c.w;
            return { clue: `The cumulative frequency graph shows ${c.text}. Use it to estimate the median.`, ...readOff(v, c.title), worked: `Half of $${N}$ is $${N / 2}$. Read across from ${n(N / 2)} to the graph, then down: ${n(v)}`, diagram: ogive(c) };
        },
        function ogiveBelow(rng) {
            const c = classes(rng), i = ri(rng, 1, 3), g = rc(rng, [2, 5, 10]), f = c.f.map(v => g * Math.ceil(v / 4)), cf = cumul(f), v = c.lo + (i + 1) * c.w;
            return { clue: `The cumulative frequency graph shows ${c.text}. How many ${c.who} are below ${n(v)}?`, ...amount(cf[i]), worked: `Read up from ${n(v)} to the graph, then across: ${n(cf[i])}`, diagram: ogive({ ...c, bins: c.bins.map((b, j) => ({ ...b, freq: f[j] })) }) };
        },
        function percentAbove(rng) {
            const c = counts(rng), k = ri(rng, 1, 3), N = sum(c.f), v = sum(c.f.slice(k + 1)), p = 100 * v / N;
            if (!Number.isInteger(p)) return null;
            return { clue: `The table shows ${c.text}. What percentage of the ${c.who} had more than ${n(c.xs[k])}?`, ...amount(p, '%'), worked: `$\\frac{${c.f.slice(k + 1).join(' + ')}}{${N}} \\times 100 = ${p}$`, diagram: table([c.head, 'Frequency'], c.xs.map((x, j) => [x, c.f[j]])) };
        },
        function sectorAngle(rng) {
            const [text, who, names] = rcFresh(rng, SECTORS, 's6 angles'), f = names.map(() => ri(rng, 3, 20)), N = sum(f), i = ri(rng, 0, 3), a = 360 * f[i] / N;
            if (!Number.isInteger(a)) return null;
            return { clue: `The table shows ${text}. A sector graph is drawn from it. Find the angle of the "${names[i]}" sector.`, ...amount(a, '°'), worked: `There are $${N}$ ${who}. $\\frac{${f[i]}}{${N}} \\times 360° = ${a}°$`, diagram: table(['Type', 'Frequency'], names.map((name, j) => [name, f[j]])) };
        },
        function bestGraph(rng) {
            const [what, right] = rcFresh(rng, BEST, 's6 best graph');
            return { ...mcq(rng, `Which type of graph is best for showing ${what}?`, [right, ...Object.keys(BEST_WHY).filter(k => k !== right)]), worked: BEST_WHY[right] };
        },
        function groupList(rng) {
            const lo = 10 * ri(rng, 1, 5), data = times(14, () => lo + ri(rng, 0, 39)), at = lo + 10 * ri(rng, 1, 2), v = data.filter(x => x >= at && x < at + 10);
            if (v.length < 2) return null;
            return { clue: `These ${n(14)} scores are to be grouped.\n${list(data)}\nFind the frequency of the class ${n(at)}–${n(at + 9)}.`, ...amount(v.length), worked: `The scores in the class are ${list(ordered(v))}: that is ${n(v.length)} scores` };
        },
        function totalFromCumul(rng) {
            const c = counts(rng), k = ri(rng, 1, 3), cf = cumul(c.f);
            return { clue: `The table shows ${c.text}. How many ${c.who} had at most ${n(c.xs[k])}, and how many were there in total?`, answer: `${cf[k]}, ${cf[4]}`, answerDisplay: `${n(cf[k])} of ${n(cf[4])}`, worked: `The cumulative frequency beside ${n(c.xs[k])} is ${n(cf[k])}, and the last one, ${n(cf[4])}, is the total`, diagram: table([c.head, 'Cumulative frequency'], c.xs.map((x, j) => [x, cf[j]])) };
        },
    ],
    Hard: [
        function trueRise(rng) {
            const [yTitle, xs] = rcFresh(rng, SALES, 's6 misleading'), from = 10 * ri(rng, 4, 9), a = from + 5, b = from + 5 * rc(rng, [2, 3, 4]), times_ = (b - from) / 5, p = 100 * (b - a) / a;
            const r = round(p, 1);
            if (onEdge(p, 1)) return null;
            return { clue: `In this graph, the second column looks ${n(times_)} times as tall as the first. By what percentage is the second value really greater? Answer to one decimal place.`, ...amount(shown(p, 1), '%'), worked: `The axis starts at $${from}$, not $0$. The values are $${a}$ and $${b}$\n$\\frac{${b} - ${a}}{${a}} \\times 100 ${eq(p, r)} ${shown(p, 1)}$`, diagram: { type: 'data-graph', kind: 'column', essential: true, step: 5, top: from + 25, from, yTitle, points: [{ x: xs[0], v: a }, { x: xs[1], v: b }] } };
        },
        function whyMisleads(rng) {
            const [yTitle, xs] = rcFresh(rng, SALES, 's6 why'), from = 10 * ri(rng, 3, 9), a = from + 5 * ri(rng, 1, 2), b = a + 5 * ri(rng, 1, 2);
            return { ...mcq(rng, `A manager uses this graph to show a large difference between ${xs[0]} and ${xs[1]}. Why is it misleading?`, [`The vertical axis starts at $${from}$, not $0$`, 'The columns should touch each other', 'The columns are the same width', 'A sector graph must be used for two values']), worked: `The values are $${a}$ and $${b}$. Starting the axis at $${from}$ makes a small difference look large`, diagram: { type: 'data-graph', kind: 'column', essential: true, step: 5, top: from + 25, from, yTitle, points: [{ x: xs[0], v: a }, { x: xs[1], v: b }] } };
        },
        function backFromCumul(rng) {
            const c = counts(rng), i = ri(rng, 1, 4), cf = cumul(c.f), N = cf[4], p = 100 * c.f[i] / N;
            if (!Number.isInteger(p * 2)) return null;
            return { clue: `The table shows ${c.text}. What percentage of the ${c.who} had exactly ${n(c.xs[i])}?`, ...amount(p, '%'), worked: `For exactly ${n(c.xs[i])}, $${cf[i]} - ${cf[i - 1]} = ${c.f[i]}$\n$\\frac{${c.f[i]}}{${N}} \\times 100 = ${p}$`, diagram: table([c.head, 'Cumulative frequency'], c.xs.map((x, j) => [x, cf[j]])) };
        },
        function ogivePercent(rng) {
            const c = classes(rng), i = ri(rng, 1, 3), g = rc(rng, [2, 4, 5, 10]), f = c.f.map(v => g * Math.ceil(v / 3)), cf = cumul(f), N = cf[4], v = c.lo + (i + 1) * c.w, p = 100 * (N - cf[i]) / N;
            if (!Number.isInteger(p) || N % 10) return null;
            return { clue: `The cumulative frequency graph shows ${c.text}. What percentage of the ${c.who} are above ${n(v)}?`, ...amount(p, '%'), worked: `The graph reaches $${cf[i]}$ at ${n(v)} and ends at $${N}$\nAbove ${n(v)}, $${N} - ${cf[i]} = ${N - cf[i]}$\n$\\frac{${N - cf[i]}}{${N}} \\times 100 = ${p}$`, diagram: ogive({ ...c, bins: c.bins.map((b, j) => ({ ...b, freq: f[j] })) }) };
        },
        function sectorBack(rng) {
            const [text, who, names] = rcFresh(rng, SECTORS, 's6 sector back'), a = rc(rng, [[120, 100, 80, 60], [150, 90, 72, 48], [135, 105, 75, 45], [140, 100, 70, 50], [144, 96, 72, 48]]), k = rc(rng, [2, 3, 4, 5]), [i, j] = rc(rng, [[0, 1], [1, 2], [2, 0], [3, 1], [1, 3], [0, 3]]);
            if (a[i] % k || a[j] % k) return null;
            return { clue: `The sector graph shows ${text}. The "${names[i]}" sector stands for ${n(a[i] / k)} ${who}. How many ${who} does the "${names[j]}" sector stand for?`, ...amount(a[j] / k), worked: `Each one takes $${a[i]}° \\div ${a[i] / k} = ${k}°$\n$${a[j]}° \\div ${k}° = ${a[j] / k}$`, diagram: sector(names.map((name, m) => ({ name, share: a[m] / 3.6, s: `${a[m]}°` }))) };
        },
        function twoGaps(rng) {
            const c = counts(rng), cf = cumul(c.f), i = ri(rng, 1, 3), x = c.xs[i], x2 = c.xs[i + 1], v = cf[i + 1] - (i ? cf[i - 1] : 0);
            return { clue: `The table shows ${c.text}. How many ${c.who} had ${n(x)} or ${n(x2)}?`, ...amount(v), worked: `Up to ${n(x2)} there are $${cf[i + 1]}$. Up to ${n(c.xs[i - 1])} there are $${cf[i - 1]}$\n$${cf[i + 1]} - ${cf[i - 1]} = ${v}$`, diagram: table([c.head, 'Cumulative frequency'], c.xs.map((s, j) => [s, cf[j]])) };
        },
        function polygonCompare(rng) {
            const [, sets, why] = SHAPES[ri(rng, 1, 2)], positive = why.includes('higher'), c = classes(rng), f = rc(rng, sets), k = ri(rng, 1, 3);
            return { ...mcq(rng, `The histogram shows ${c.text}. Which statement is most likely to be true?`, [positive ? 'The mean is greater than the median' : 'The mean is less than the median', positive ? 'The mean is less than the median' : 'The mean is greater than the median', 'The mean and the median are equal', 'The mean cannot be found for grouped data']), worked: `The data is ${positive ? 'positively' : 'negatively'} skewed. The few ${positive ? 'high' : 'low'} values pull the mean ${positive ? 'up' : 'down'} more than the median`, diagram: centred(c, f.map(v => v * k)) };
        },
        function unknownFreq(rng) {
            const c = counts(rng), i = ri(rng, 1, 3), N = sum(c.f), v = c.f[i], above = sum(c.f.slice(i + 1)), p = 100 * above / N;
            if (!Number.isInteger(p)) return null;
            return { clue: `The table shows ${c.text}. Of the ${c.who}, ${n(p)}% had more than ${n(c.xs[i])}. Find the missing frequency.`, ...amount(v), worked: `More than ${n(c.xs[i])}: $${c.f.slice(i + 1).join(' + ')} = ${above}$`.replace(/\$(\d+) = \1\$/, '$$$1$$') + `, so the total is $${above} \\div ${p / 100} = ${N}$\n$${N} - (${c.f.filter((_, j) => j !== i).join(' + ')}) = ${v}$`, diagram: table([c.head, 'Frequency'], c.xs.map((x, j) => [x, j === i ? '?' : c.f[j]])) };
        },
    ],
};

export const DATA_KINDS = { sampling: SAMPLING, displays: DISPLAYS };
export { counts };
