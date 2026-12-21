// =============================================================
// generators/topics/measurement/time.js
// Time: 24-hour conversion, elapsed time and time zones.
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3d).
// =============================================================

import { rc, ri } from '../../genUtils.js';
import { pickOp } from '../../shared/opPicker.js';

// ---- Time: 24-hour conversion, elapsed time, time zones ----
export function genTime(rng, diff, allowedOps) {
    const OPS = ['convert', 'duration', 'zones'];
    const pool = OPS.filter(k => allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = pickOp(rng, pool);
    const pad = (n) => String(n).padStart(2, '0');
    const norm = (m) => ((m % 1440) + 1440) % 1440;
    const hm = (m) => { m = norm(m); return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
    const disp = (m) => `$${hm(m).replace(':', '{:}')}$`;

    // 12-hour helpers (am/pm) used by the 24-hour conversion tiers
    const to12 = (m) => { m = norm(m); const h24 = Math.floor(m / 60); return { h: h24 % 12 || 12, min: m % 60, ap: h24 < 12 ? 'am' : 'pm', h24 }; };
    const d12 = (m) => { const t = to12(m); return `$${t.h}{:}${pad(t.min)}\\text{ ${t.ap}}$`; };
    const ans12 = (m) => { const t = to12(m); return { answer: `${t.h}:${pad(t.min)} ${t.ap}`, answerDisplay: `$${t.h}{:}${pad(t.min)}\\text{ ${t.ap}}$` }; };
    const noEdge = (m) => { const h = Math.floor(norm(m) / 60); return h !== 0 && h !== 12; };   // not 12 am / 12 pm
    const durTxt = (n) => `$${Math.floor(n / 60)}$ ${Math.floor(n / 60) === 1 ? 'hour' : 'hours'}${n % 60 ? ` $${n % 60}$ ${n % 60 === 1 ? 'minute' : 'minutes'}` : ''}`;

    // ---- Hard: noon / midnight edge cases (12:xx am = 00:xx, 12:xx pm = 12:xx, 24:00 = 00:00) ----
    if (op === 'convert' && diff === 'Hard') {
        // Multi-step only: each clue needs a noon / midnight conversion AND an elapsed-time step.
        // A bare 12-hour <-> 24-hour conversion is Easy / Medium work, so it is not asked for here.
        const r = rng();
        if (r < 0.4) {
            // a trip that starts at 12:xx am or 12:xx pm; the answer is the finishing time in 24-hour time
            const startM = (rng() < 0.5 ? 0 : 12) * 60 + 5 * ri(rng, 0, 11), dur = 5 * ri(rng, 12, 60);
            const endM = startM + dur;
            return { clue: rc(rng, [
                    `A tour starts at ${d12(startM)} and lasts ${durTxt(dur)}. What time does it finish? Give your answer in 24-hour time.`,
                    `A quiz starts at ${d12(startM)} and goes for ${durTxt(dur)}. Write its finishing time in 24-hour time.`,
                ]),
                answer: hm(endM), answerDisplay: disp(endM),
                worked: `${d12(startM)} is ${disp(startM)} in 24-hour time, and ${disp(startM)} $+ ${dur}\\text{ min} = $ ${disp(endM)}` };
        }
        if (r < 0.7) {
            // a trip that starts just before noon or midnight and lands after it; the answer is 12-hour time
            const startM = (rng() < 0.5 ? 11 : 23) * 60 + 5 * ri(rng, 0, 11), dur = 5 * ri(rng, 13, 50);
            const endM = startM + dur;
            return { clue: rc(rng, [
                    `A flight leaves at ${disp(startM)} and lasts ${durTxt(dur)}. Give the landing time as 12-hour time (include am or pm).`,
                    `A ferry sets off at ${disp(startM)} and the crossing takes ${durTxt(dur)}. Write the arrival time in 12-hour time (include am or pm).`,
                ]),
                ...ans12(endM),
                worked: `${disp(startM)} $+ ${dur}\\text{ min} = $ ${disp(endM)} $\\rightarrow$ ${d12(endM)}` };
        }
        const r2 = rng();
        if (r2 < 0.5) {
            // Sam's noon / midnight mistake: the student explains and corrects it.
            const min = ri(rng, 0, 59);
            if (rng() < 0.5) {
                return { clue: `Sam says $12{:}${pad(min)}\\text{ pm}$ is $00{:}${pad(min)}$ in 24-hour time. Explain his error, then give the correct 24-hour time.`,
                    answer: `12:${pad(min)}`, answerDisplay: `$12{:}${pad(min)}$ (12 pm is noon)`,
                    worked: `12 pm is noon, so the hour stays $12$ $\\rightarrow 12{:}${pad(min)}$` };
            }
            return { clue: `Ali says $12{:}${pad(min)}\\text{ am}$ is $12{:}${pad(min)}$ in 24-hour time. Explain why he is wrong and give the correct 24-hour time.`,
                answer: `00:${pad(min)}`, answerDisplay: `$00{:}${pad(min)}$ (12 am is midnight)`,
                worked: `12 am is just after midnight, so the hour becomes $00$ $\\rightarrow 00{:}${pad(min)}$` };
        }
        // Elapsed time where one end is 12:xx am or 12:xx pm (the trip crosses noon or midnight).
        const endM = rc(rng, [0, 12]) * 60 + 5 * ri(rng, 0, 11), dur = 5 * ri(rng, 12, 40);
        const startM = norm(endM - dur), crosses = startM + dur >= 1440;
        const nd = crosses ? ' the next day' : '';
        return { clue: rc(rng, [
                `A bus leaves at ${disp(startM)} and arrives at ${d12(endM)}${nd}. How many minutes does the trip take?`,
                `A train departs at ${disp(startM)} and reaches its stop at ${d12(endM)}${nd}. How long is the journey in minutes?`,
                `Sam's coach leaves at ${disp(startM)} and arrives at ${d12(endM)}${nd}. How many minutes is the journey?`,
            ]),
            answer: String(dur), answerDisplay: `$${dur}\\text{ min}$`,
            worked: `${disp(startM)} to ${disp(endM)} $= ${dur}$ minutes` };
    }

    // ---- Medium: durations that cross noon / midnight (12-hour times, never 12 am / 12 pm) ----
    if (op === 'convert' && diff === 'Medium') {
        const r = rng();
        let startM, dur, endM;
        const overnight = rng() < 0.5;            // half the questions cross midnight
        do {
            startM = ri(rng, overnight ? 21 : 1, 23) * 60 + 5 * ri(rng, 0, 11);
            dur = 5 * ri(rng, overnight ? 36 : 12, 60);
            endM = startM + dur;
        } while (!noEdge(startM) || !noEdge(endM));
        if (r < 0.35) {
            return { clue: `A bus leaves at ${d12(startM)} and the trip takes ${durTxt(dur)}. Write the arrival time in 24-hour time.`,
                answer: hm(endM), answerDisplay: disp(endM),
                worked: `${disp(startM)} $+ ${dur}\\text{ min} = $ ${disp(endM)}` };
        }
        if (r < 0.7) {
            const crosses = norm(startM) + dur >= 1440;
            return { clue: `A shift starts at ${d12(startM)} and finishes at ${d12(endM)}${crosses ? ' the next day' : ''}. Convert both times to 24-hour time, then calculate how many minutes the shift lasts.`,
                answer: String(dur), answerDisplay: `${disp(startM)} to ${disp(endM)}; $${dur}\\text{ min}$`,
                worked: `${disp(startM)} to ${disp(endM)} $= ${dur}$ minutes` };
        }
        return { clue: `A train departs at ${disp(startM)} and the journey takes ${durTxt(dur)}. Write the arrival time as 12-hour time (include am or pm).`,
            ...ans12(endM),
            worked: `${disp(startM)} $+ ${dur}\\text{ min} = $ ${disp(endM)} $\\rightarrow$ ${d12(endM)}` };
    }

    // ---- Easy: straightforward am / pm conversions (no 12 am / 12 pm) ----
    if (op === 'convert' && rng() < 0.4) {
        // Read an analogue clock, then give the 24-hour time.
        const h12 = ri(rng, 1, 11), min = 5 * ri(rng, 0, 11), pm = rng() < 0.5;
        const h24 = pm ? h12 + 12 : h12;
        return { clue: `The clock shows a time in the ${pm ? 'afternoon' : 'morning'}. Write this time in 24-hour time.`,
            answer: `${pad(h24)}:${pad(min)}`, answerDisplay: `$${pad(h24)}{:}${pad(min)}$`,
            worked: `The clock reads $${h12}{:}${pad(min)}$ ${pm ? '(pm): add 12 hours' : '(am): the hour is unchanged'} $\\rightarrow ${pad(h24)}{:}${pad(min)}$`,
            diagram: { type: 'clock', essential: true, faces: [{ h: h12, m: min }] } };
    }
    if (op === 'convert') {
        if (rng() < 0.5) {
            // 12-hour → 24-hour
            const h12 = ri(rng, 1, 11), min = ri(rng, 0, 59), pm = rng() < 0.5;
            const h24 = pm ? h12 + 12 : h12;
            const T = `$${h12}{:}${pad(min)}\\text{ ${pm ? 'pm' : 'am'}}$`;
            return { clue: rc(rng, [
                    `Write ${T} in 24-hour time.`,
                    `What is ${T} in 24-hour time?`,
                    `A film starts at ${T}. Write the start time in 24-hour time.`,
                    `A shop opens at ${T}. What is this in 24-hour time?`,
                ]),
                answer: `${pad(h24)}:${pad(min)}`, answerDisplay: `$${pad(h24)}{:}${pad(min)}$`,
                worked: `${pm ? `Add 12 hours: ${h12} + 12 = ${h24}` : 'Morning hours are unchanged'} $\\rightarrow ${pad(h24)}{:}${pad(min)}$` };
        }
        // 24-hour → 12-hour (morning or afternoon, avoiding the 12 edge)
        const h24 = rng() < 0.7 ? ri(rng, 13, 23) : ri(rng, 1, 11), min = ri(rng, 0, 59);
        const pm = h24 > 12, h12 = pm ? h24 - 12 : h24;
        const to12Clue = rc(rng, [
            `Write $${pad(h24)}{:}${pad(min)}$ as 12-hour time (include am or pm).`,
            `A bus timetable shows $${pad(h24)}{:}${pad(min)}$. Write this as 12-hour time (include am or pm).`,
            `A digital clock reads $${pad(h24)}{:}${pad(min)}$. Write this as 12-hour time (include am or pm).`,
        ]);
        return { clue: to12Clue,
            answer: `${h12}:${pad(min)} ${pm ? 'pm' : 'am'}`, answerDisplay: `$${h12}{:}${pad(min)}\\text{ ${pm ? 'pm' : 'am'}}$`,
            worked: pm ? `Subtract 12: $${h24} - 12 = ${h12}$, afternoon $\\rightarrow ${h12}{:}${pad(min)}\\text{ pm}$`
                : `Morning hours are unchanged $\\rightarrow ${h12}{:}${pad(min)}\\text{ am}$` };
    }

    // ---- Hard: two-part trips, a missing start time, and Sam's wrong length (not the Medium film / lesson wordings) ----
    if (op === 'duration' && diff === 'Hard') {
        const r = rng();
        if (r < 0.35) {
            const a = 5 * ri(rng, 4, 20), H = ri(rng, 1, 3), M = 5 * ri(rng, 1, 11), total = a + 60 * H + M;
            return { clue: rc(rng, [
                    `A trip has two parts. The first part takes $${a}$ minutes and the second part takes $${H}$ ${H === 1 ? 'hour' : 'hours'} $${M}$ minutes. How many minutes is the whole trip?`,
                    `Sam's journey has two legs: $${a}$ minutes, then $${H}$ ${H === 1 ? 'hour' : 'hours'} $${M}$ minutes. How many minutes does the whole journey take?`,
                    `A two-part tour takes $${a}$ minutes for the first part and $${H}$ ${H === 1 ? 'hour' : 'hours'} $${M}$ minutes for the second. What is the total time in minutes?`,
                ]),
                answer: String(total), answerDisplay: `$${total}\\text{ min}$`,
                worked: `$${a} + ${60 * H} + ${M} = ${total}$ minutes` };
        }
        if (r < 0.7) {
            const H = ri(rng, 1, 3), M = 5 * ri(rng, 1, 11), dur = 60 * H + M;
            const endM = ri(rng, 7, 22) * 60 + 5 * ri(rng, 0, 11), startM = endM - dur;
            return { clue: rc(rng, [
                    `Ali finished his run at ${disp(endM)} after running for $${H}$ ${H === 1 ? 'hour' : 'hours'} $${M}$ minutes. What time did he start?`,
                    `A tour ends at ${disp(endM)}. It lasted $${H}$ ${H === 1 ? 'hour' : 'hours'} $${M}$ minutes. At what time did it start?`,
                    `A concert finished at ${disp(endM)}. The concert lasted $${H}$ ${H === 1 ? 'hour' : 'hours'} $${M}$ minutes. What time did it begin?`,
                ]),
                answer: hm(startM), answerDisplay: disp(startM),
                worked: `${disp(endM)} $- ${dur}\\text{ min} = $ ${disp(startM)}` };
        }
        const s = ri(rng, 6, 19) * 60 + 5 * ri(rng, 0, 11), dur = 5 * ri(rng, 7, 48), e = s + dur;
        const wrongLen = dur + rc(rng, [40, 20, -20]);
        const gap = Math.abs(wrongLen - dur), tooLong = wrongLen > dur;
        const hrs = Math.floor(dur / 60), mins = dur % 60;
        const span = hrs
            ? `$${hrs}$ ${hrs === 1 ? 'hour' : 'hours'}${mins ? ` $${mins}$ minutes` : ''} $= ${dur}$ minutes`
            : `$${mins}$ minutes`;
        const who = rng() < 0.5 ? 'Sam' : 'Mia';
        const clue = who === 'Sam'
            ? rc(rng, [`Sam says the film from ${disp(s)} to ${disp(e)} lasts $${wrongLen}$ minutes. Explain his mistake, then give the correct length of the film in minutes.`])
            : rc(rng, [`Mia works out that the lesson from ${disp(s)} to ${disp(e)} lasts $${wrongLen}$ minutes. Explain her error and give the correct number of minutes.`]);
        return { clue,
            answer: String(dur),
            // Short on purpose: the dispatcher drops any answer display over 60 characters.
            answerDisplay: `$${dur}\\text{ min}$: ${who}'s answer is ${gap} min ${tooLong ? 'too long' : 'too short'}`,
            worked: `${who}'s $${wrongLen}$ minutes is $${gap}$ minutes ${tooLong ? 'too long' : 'too short'}. The correct length, from ${disp(s)} to ${disp(e)}, is ${span}.` };
    }

    if (op === 'duration' && rng() < 0.35) {
        // Two analogue clocks: how long between the start and finish times?
        const startH = ri(rng, 1, 9), startM = 5 * ri(rng, 0, 11);
        const addMin = diff === 'Easy' ? 15 * ri(rng, 1, 8) : 5 * ri(rng, 4, diff === 'Medium' ? 36 : 48);
        const total = startH * 60 + startM + addMin;
        const eh = Math.floor(total / 60) % 12 || 12, em = total % 60;
        const hh = Math.floor(addMin / 60), mm = addMin % 60;
        const ask = diff !== 'Easy' && addMin >= 60 && rng() < 0.5;
        return { clue: ask
                ? 'A bus trip starts at the time shown on the first clock and finishes at the time on the second clock. How many minutes does the trip take?'
                : rc(rng, [
                    'The first clock shows when a lesson starts and the second clock shows when it ends. How many minutes does the lesson last?',
                    'A lesson starts at the time on the first clock and finishes at the time on the second clock. How many minutes does the lesson last?',
                    'The first clock shows the start of a class and the second clock shows its finish. How many minutes is the class?',
                ]),
            answer: String(addMin), answerDisplay: `$${addMin}\\text{ min}$`,
            worked: `From $${startH}{:}${pad(startM)}$ to $${eh}{:}${pad(em)}$ is ${hh > 0 ? `$${hh}$ h ` : ''}$${mm}$ min $= ${addMin}$ minutes.`,
            diagram: { type: 'clock', essential: true, faces: [{ h: startH, m: startM, label: 'Start' }, { h: eh, m: em, label: 'Finish' }] } };
    }
    if (op === 'duration') {
        if (diff === 'Hard' && rng() < 0.45) {
            // timetable: latest departure to arrive by a target time
            const trip = ri(rng, 35, 110);
            const arrM = ri(rng, 9, 18) * 60 + rc(rng, [0, 15, 30, 45]);
            const depM = arrM - trip;
            return { clue: `A train journey takes $${trip}$ minutes. To arrive by ${disp(arrM)}, what is the latest you can depart?`,
                answer: hm(depM), answerDisplay: disp(depM),
                worked: `${disp(arrM)} $- ${trip}\\text{ min} = $ ${disp(depM)}` };
        }
        const startM = ri(rng, 6, 21) * 60 + ri(rng, 0, 59);
        const addMin = ri(rng, 10, diff === 'Easy' ? 45 : diff === 'Medium' ? 180 : 600);
        const endM = startM + addMin;            // Hard may cross midnight
        if (rng() < 0.5) {
            // express the duration as "h min" at Medium/Hard for variety
            const durTxt = (diff !== 'Easy' && addMin >= 60)
                ? `$${Math.floor(addMin / 60)}$ ${Math.floor(addMin / 60) === 1 ? 'hour' : 'hours'}${addMin % 60 ? ` $${addMin % 60}$ ${addMin % 60 === 1 ? 'minute' : 'minutes'}` : ''}`
                : `$${addMin}$ minutes`;
            const filmClue = rc(rng, [
                `A film starts at ${disp(startM)} and runs for ${durTxt}. What time does it finish?`,
                `A movie starts at ${disp(startM)} and runs for ${durTxt}. At what time does it finish?`,
                `A film begins at ${disp(startM)} and runs for ${durTxt}. What time will it finish?`,
                `A show starts at ${disp(startM)} and runs for ${durTxt}. Find the time it will finish.`,
                `A concert starts at ${disp(startM)} and goes for ${durTxt}. At what time does it end?`,
                `A game begins at ${disp(startM)} and lasts ${durTxt}. What time does it finish?`,
            ]);
            return { clue: filmClue,
                answer: hm(endM), answerDisplay: disp(endM),
                worked: `${disp(startM)} $+ ${addMin}\\text{ min} = $ ${disp(endM)}` };
        }
        const elapsedClue = rc(rng, [
            `How many minutes are there from ${disp(startM)} to ${disp(endM)}?`,
            `How many minutes are there from ${disp(startM)} until ${disp(endM)}?`,
            `Find the number of minutes from ${disp(startM)} to ${disp(endM)}.`,
        ]);
        return { clue: elapsedClue,
            answer: String(addMin), answerDisplay: `$${addMin}\\text{ min}$`,
            worked: `$${addMin}\\text{ minutes}$` };
    }

    // zones — standard time throughout (no daylight saving, so every offset is fixed):
    // Sydney is 2 h ahead of Perth, 30 min ahead of Adelaide and Darwin, and Adelaide is 1.5 h ahead of Perth.
    const PAIRS = [['Sydney', 'Perth', 120], ['Sydney', 'Adelaide', 30], ['Sydney', 'Darwin', 30], ['Adelaide', 'Perth', 90]];
    const [cityA, cityB, offMin] = rc(rng, PAIRS);   // A is offMin minutes ahead of B
    const offTxt = offMin % 60 === 0 ? `$${offMin / 60}$ ${offMin === 60 ? 'hour' : 'hours'}` : `$${offMin}$ minutes`;
    const STD = ' (standard time)';

    if (diff === 'Hard') {
        const askAhead = rng() < 0.5;            // destination ahead (+) or behind (−) the given city
        const given = askAhead ? cityB : cityA;
        const dest = askAhead ? cityA : cityB;
        const sign = askAhead ? 1 : -1;
        if (rng() < 0.6) {
            // flight with hours and minutes, departing late enough to cross midnight in some cases
            const startM = ri(rng, 6, 23) * 60 + 5 * ri(rng, 0, 11);
            const flightMin = 60 * ri(rng, 2, 6) + 5 * ri(rng, 0, 11);
            const arrM = startM + flightMin + sign * offMin;
            const fTxt = `$${Math.floor(flightMin / 60)}$ hours${flightMin % 60 ? ` $${flightMin % 60}$ minutes` : ''}`;
            const clue = rc(rng, [
                `A flight leaves ${given} at ${disp(startM)} and lasts ${fTxt}. ${dest} is ${offTxt} ${askAhead ? 'ahead' : 'behind'}${STD}. What is the local arrival time in ${dest}?`,
                `A plane takes off from ${given} at ${disp(startM)}. The flight time is ${fTxt} and ${dest} is ${offTxt} ${askAhead ? 'ahead' : 'behind'}${STD}. Give the local arrival time in ${dest} in 24-hour time.`,
                `A flight departs ${given} at ${disp(startM)} and flies for ${fTxt}. Allowing for the time difference (${dest} is ${offTxt} ${askAhead ? 'ahead' : 'behind'}${STD}), what is the arrival time in ${dest}?`,
            ]);
            return { clue, answer: hm(arrM), answerDisplay: disp(arrM),
                worked: `${disp(startM)} $+ ${flightMin}\\text{ min} = $ ${disp(startM + flightMin)}, then $${sign > 0 ? '+' : '-'} ${offMin}\\text{ min} = $ ${disp(arrM)}` };
        }
        // Sam uses the wrong offset (an hour out): he has to be corrected.
        const T = ri(rng, 6, 22) * 60 + 5 * ri(rng, 0, 11);
        const correct = T + sign * offMin;
        const wrong = correct + rc(rng, [60, -60]);
        // The time difference is given, as in every other time-zone question, so the error can be explained.
        const diffTxt = `${dest} is ${offTxt} ${askAhead ? 'ahead of' : 'behind'} ${given}${STD}.`;
        const clue = rc(rng, [
            `${diffTxt} Sam says that when it is ${disp(T)} in ${given}, it is ${disp(wrong)} in ${dest}. Explain his error, then give the correct time in ${dest} in 24-hour time.`,
            `${diffTxt} Alex works out the time in ${dest} as ${disp(wrong)} when it is ${disp(T)} in ${given}. Explain the mistake and give the correct time in ${dest}.`,
            `${diffTxt} A call is made from ${given} at ${disp(T)}. Jo says the time in ${dest} is ${disp(wrong)}. Explain why Jo is wrong and give the correct time in ${dest}.`,
        ]);
        // Why it is wrong: the difference went the wrong way (wrong = T − sign × offset), or it is an hour out.
        const addWord = sign > 0 ? 'add' : 'subtract', otherWord = sign > 0 ? 'subtract' : 'add';
        const why = wrong === T - sign * offMin
            ? `${addWord} ${offMin} min, not ${otherWord}`
            : `${addWord} ${offMin} min; the time given is one hour out`;
        return { clue, answer: hm(correct), answerDisplay: `${disp(correct)} (${why})`,
            worked: `${dest} is ${askAhead ? 'ahead' : 'behind'}, so ${addWord}: ${disp(T)} $${sign > 0 ? '+' : '-'} ${offMin}\\text{ min} = $ ${disp(correct)}. ${wrong === T - sign * offMin ? `The time given ${otherWord}s the difference instead.` : 'The time given is one hour out.'}` };
    }

    const askAhead = rng() < 0.5;
    const given = askAhead ? cityB : cityA;
    const asked = askAhead ? cityA : cityB;
    const baseM = ri(rng, 6, 20) * 60 + (offMin % 60 === 0 ? 0 : rc(rng, [0, 30]));
    const targetM = baseM + (askAhead ? offMin : -offMin);
    const zoneClue = rc(rng, [
        `When it is ${disp(baseM)} in ${given}, what is the time in ${asked}, which is ${offTxt} ${askAhead ? 'ahead' : 'behind'}${STD}?`,
        `When it is ${disp(baseM)} in ${given}, what time is it in ${asked}, which is ${offTxt} ${askAhead ? 'ahead' : 'behind'}${STD}?`,
        `When it is ${disp(baseM)} in ${given}, work out the time in ${asked}. ${asked} is ${offTxt} ${askAhead ? 'ahead' : 'behind'}${STD}.`,
    ]);
    return { clue: zoneClue,
        answer: hm(targetM), answerDisplay: disp(targetM),
        worked: `${disp(baseM)} ${askAhead ? '+' : '-'} ${offTxt} $= $ ${disp(targetM)}` };
}
