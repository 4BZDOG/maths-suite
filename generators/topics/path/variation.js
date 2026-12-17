// =============================================================
// generators/topics/path/variation.js
// Variation & Rates of Change: direct and inverse variation, rates of
// change and distance–time graphs.
// Every sub-op is Stage 5 Path content (pathway: 'path' in SUB_OPS).
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3f).
// =============================================================

import { aAn, fixedHU, mcq, rc, ri } from '../../genUtils.js';

// ============================================================
// VARIATION & RATES OF CHANGE (Stage 5)
// Direct: y = kx ; Inverse: y = k/x
// ============================================================
// ============================================================
// RATES OF CHANGE & DISTANCE–TIME GRAPHS (Stage 5 Path, MA5-RAT-P-02)
// Speed is the gradient of a distance–time graph; a stationary section has zero
// gradient; a curve's rate is read from its successive differences.
// ============================================================
const _RATE_PHRASES = {
    iir: 'increasing at an increasing rate',
    idr: 'increasing at a decreasing rate',
    con: 'increasing at a constant rate',
    dec: 'decreasing at a constant rate',
};

function _genRatesChange(rng, diff) {
    if (diff === 'Easy') {
        if (rng() < 0.5) {
            // Speed on one straight section of a journey graph (gradient = speed)
            const t1 = ri(rng, 1, 2), dt = ri(rng, 1, 2), t2 = t1 + dt;
            const v = rc(rng, [20, 40, 60]);
            const d1 = rc(rng, [20, 40]), d2 = d1 + v * dt;
            if (d2 > 120) return _genRatesChange(rng, diff);
            const dEnd = Math.min(120, d2 + rc(rng, [0, 20]));
            return {
                clue: rc(rng, [
                    `The distance–time graph shows a journey. Find the speed, in km/h, between $${t1}$ h and $${t2}$ h.`,
                    `The graph shows the distance travelled over time. Calculate the speed in km/h from $t = ${t1}$ h to $t = ${t2}$ h.`,
                    `Use the distance–time graph to find the average speed (km/h) on the section from $${t1}$ h to $${t2}$ h.`,
                ]),
                answer: String(v),
                answerDisplay: `${v} km/h`,
                worked: `Speed $=$ gradient $= \\frac{${d2} - ${d1}}{${t2} - ${t1}} = ${v}$ km/h.`,
                diagram: { type: 'distance-time', essential: true, xMax: 6, yMax: 120,
                    pts: [[0, 0], [t1, d1], [t2, d2], [6, dEnd]] },
            };
        }
        // Rate of change of a linear table of values
        const v = rc(rng, [2, 3, 4, 5, 6]), d0 = rc(rng, [0, 5, 10]);
        const rows = [0, 1, 2, 3, 4].map(t => [t, d0 + v * t]);
        const t1 = ri(rng, 0, 1), t2 = t1 + ri(rng, 2, 3);
        const rate = (d0 + v * t2 - (d0 + v * t1)) / (t2 - t1);
        return {
            clue: rc(rng, [
                `The table shows the distance, $d$ km, travelled after $t$ hours. Find the rate of change of distance, in km/h, from $t = ${t1}$ to $t = ${t2}$.`,
                `The table gives distance against time for a cyclist. Find the average rate of change of distance between $t = ${t1}$ h and $t = ${t2}$ h.`,
                `Using the table, calculate the gradient of the distance–time relationship between $t = ${t1}$ and $t = ${t2}$ (in km/h).`,
            ]),
            answer: String(rate),
            answerDisplay: `${rate} km/h`,
            worked: `Rate $= \\frac{\\Delta d}{\\Delta t} = \\frac{${d0 + v * t2} - ${d0 + v * t1}}{${t2} - ${t1}} = ${rate}$ km/h.`,
            diagram: { type: 'table', essential: true, head: ['Time (h)', 'Distance (km)'], rows },
        };
    }

    if (diff === 'Medium') {
        // A multi-stage journey: moving, stationary, faster section, moving slowly
        const a = ri(rng, 1, 2), st = ri(rng, 1, 2), b = a + st, m = ri(rng, 1, 2), c = b + m;
        // The last leg always moves, so the only stationary time is the stop at b
        const d1 = rc(rng, [20, 40, 60]), d2 = d1 + 20 * ri(rng, 1, 3), dEnd = d2 + 20 * ri(rng, 1, 2);
        if (dEnd > 120 || c >= 6) return _genRatesChange(rng, diff);
        const s1 = d1 / a, s3 = (d2 - d1) / m, s5 = (dEnd - d2) / (6 - c);
        const fastest = Math.max(s1, s3, s5);
        if ([s1, s3, s5].filter(s => s === fastest).length !== 1) return _genRatesChange(rng, diff);
        const pts = [[0, 0], [a, d1], [b, d1], [c, d2], [6, dEnd]];
        const diagram = { type: 'distance-time', essential: true, xMax: 6, yMax: 120, pts };
        const variant = rc(rng, ['avg', 'avg', 'stop', 'fast']);
        if (variant === 'avg') {
            const avg = fixedHU((dEnd / 6), 1);
            return {
                clue: rc(rng, [
                    `The graph shows a cyclist's journey covering $${dEnd}$ km in 6 hours. Find the average speed for the whole journey, in km/h (to 1 d.p.).`,
                    `A cyclist covers $${dEnd}$ km in 6 hours, as shown on the distance–time graph. Calculate the average speed over the whole journey, to 1 decimal place.`,
                ]),
                answer: avg, answerDisplay: `${avg} km/h`,
                worked: `Average speed $= \\frac{\\text{total distance}}{\\text{total time}} = \\frac{${dEnd}}{6} = ${avg}$ km/h.`,
                diagram,
            };
        }
        if (variant === 'stop') {
            return {
                clue: rc(rng, [
                    `The graph shows a cyclist's journey of $${dEnd}$ km. For how many hours was the cyclist stationary?`,
                    `Use the distance–time graph of the $${dEnd}$ km trip to find how many hours the cyclist did not move.`,
                ]),
                answer: String(st), answerDisplay: `${st} h`,
                worked: `The graph is horizontal from $t = ${a}$ h to $t = ${b}$ h, so the stop lasts ${st} h.`,
                diagram,
            };
        }
        const fast = Number.isInteger(fastest) ? String(fastest) : fixedHU(fastest, 1);
        return {
            clue: rc(rng, [
                `The distance–time graph shows a $${dEnd}$ km journey. Find the speed, in km/h, of the fastest section.`,
                `Find the greatest speed (km/h) reached during the $${dEnd}$ km journey shown on the distance–time graph.`,
            ]),
            answer: fast, answerDisplay: `${fast} km/h`,
            worked: `Section speeds: ${s1}, ${s3}, ${s5} km/h (stopped sections are 0), so the fastest is ${fast} km/h.`,
            diagram,
        };
    }

    // Hard: two travellers meet, or read the rate of change from a table of values
    if (rng() < 0.5) {
        // Sam leaves A at 10:00; Ben leaves B at 11:00 towards A. Meeting time tm (hours after 10:00).
        const v1 = rc(rng, [20, 30, 40, 50, 60]), v2 = rc(rng, [20, 30, 40]), tm = ri(rng, 2, 4);
        const D = v1 * tm + v2 * (tm - 1);
        const ask = rng() < 0.5;
        const lead = rc(rng, [`Towns $A$ and $B$ are $${D}$ km apart.`, `The distance from $A$ to $B$ is $${D}$ km.`]);
        const clue = `${lead} Sam leaves $A$ at 10:00 and cycles towards $B$ at $${v1}$ km/h. Ben leaves $B$ at 11:00 and rides towards $A$ at $${v2}$ km/h. ` +
            (ask ? `How far from $A$ do they meet, in km?` : `At what time (24-hour clock) do they meet?`);
        if (ask) {
            return {
                clue, answer: String(v1 * tm), answerDisplay: `${v1 * tm} km`,
                worked: `Sam's distance from $A$ is $${v1}t$ and Ben's is $${D} - ${v2}(t - 1)$. Equal when $t = ${tm}$, so they meet ${v1 * tm} km from $A$.`,
            };
        }
        const hh = String(10 + tm).padStart(2, '0') + ':00';
        return {
            clue, answer: hh, answerDisplay: hh,
            worked: `Equal distances from $A$ when $${v1}t = ${D} - ${v2}(t - 1)$, giving $t = ${tm}$, so they meet at ${hh}.`,
        };
    }
    // Table of values: which phrase describes how the quantity is increasing
    const kind = rc(rng, ['iir', 'idr', 'con']);
    const x = ri(rng, 1, 2), s = ri(rng, 1, 2);
    const diffs = kind === 'iir' ? [x, x + s, x + 2 * s, x + 3 * s]
        : kind === 'idr' ? [x + 3 * s, x + 2 * s, x + s, x]
        : [x + s, x + s, x + s, x + s];
    const vols = [0];
    for (const dv of diffs) vols.push(vols[vols.length - 1] + dv);
    const rows = vols.map((vv, t) => [t, vv]);
    const correct = _RATE_PHRASES[kind];
    const others = ['iir', 'idr', 'con', 'dec'].filter(k => k !== kind).map(k => _RATE_PHRASES[k]);
    const why = kind === 'iir' ? 'the increases get larger' : kind === 'idr' ? 'the increases get smaller' : 'the increases are the same';
    const q = mcq(rng, rc(rng, [
        'The table shows the volume, $V$ litres, of water in a tank after $t$ minutes. Which best describes how the volume is changing?',
        'The table gives the volume $V$ (litres) at time $t$ (minutes). Which statement describes how the volume is changing?',
        'Volume $V$ (litres) is recorded at each time $t$ (minutes) in the table. Describe how the volume is changing.',
        'Study the table of volume $V$ against time $t$. Which statement best describes the rate at which the volume is changing?',
    ]), [correct, ...others]);
    return {
        ...q,
        worked: `The increases between readings are ${diffs.join(', ')}: ${why}, so the volume is ${correct}.`,
        diagram: { type: 'table', essential: true, head: ['Time (min)', 'Volume (L)'], rows },
    };
}

export function genVariation(rng, diff, allowedOps) {
    const OPS = ['direct-variation', 'inverse-variation', 'rates-of-change'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);
    if (op === 'rates-of-change') return _genRatesChange(rng, diff);

    if (op === 'direct-variation') {
        if (diff === 'Easy') {
            const type = ri(rng, 0, 2);
            if (type === 0) {
                const k = ri(rng, 2, 6);
                const x1 = ri(rng, 2, 5), y1 = k * x1;
                let x2 = ri(rng, 2, 8); if (x2 === x1) x2 = x1 + 1;
                const y2 = k * x2;
                return {
                    clue: rc(rng, [
                        `$y$ is {{concept:directly proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
                        `$y$ varies {{concept:directly}} with $x$. Given that $x = ${x1}$ when $y = ${y1}$, find $y$ when $x = ${x2}$.`,
                        `If $y \\propto x$ and $y = ${y1}$ when $x = ${x1}$, find $y$ when $x = ${x2}$.`,
                    ]),
                    answer: String(y2),
                    answerDisplay: `$y = ${y2}$`,
                    worked: `$k = \\frac{${y1}}{${x1}} = ${k}$. $y = ${k} \\times ${x2} = ${y2}$`,
                };
            }
            if (type === 1) {
                const k = ri(rng, 2, 6);
                const x1 = ri(rng, 2, 6), y1 = k * x1;
                let x2f = ri(rng, 2, 8); if (x2f === x1) x2f = x1 + 1;
                const y2 = k * x2f;
                return {
                    clue: rc(rng, [
                        `$y$ is {{concept:directly proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $x$ when $y = ${y2}$.`,
                        `$y \\propto x$. If $y = ${y1}$ when $x = ${x1}$, what is $x$ when $y = ${y2}$?`,
                    ]),
                    answer: String(x2f),
                    answerDisplay: `$x = ${x2f}$`,
                    worked: `$k = \\frac{${y1}}{${x1}} = ${k}$. $x = \\frac{${y2}}{${k}} = ${x2f}$`,
                };
            }
            const rate = ri(rng, 5, 12);
            const litres = ri(rng, 2, 8);
            const dist = rate * litres;
            return {
                clue: `A car uses fuel at a constant rate. It travels $${rate}$ km per litre. How far can it travel on $${litres}$ litres?`,
                answer: String(dist),
                answerDisplay: `$${dist}$ km`,
                worked: `$\\text{distance} = ${rate} \\times ${litres} = ${dist}$ km`,
            };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 3);
            if (type === 0) {
                const k = ri(rng, 3, 10);
                const x1 = ri(rng, 2, 8), y1 = k * x1;
                let x2 = ri(rng, 3, 12); if (x2 === x1) x2 = x1 + 1;
                const y2 = k * x2;
                return {
                    clue: rc(rng, [
                        `$y$ is {{concept:directly proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
                        `$y \\propto x$. Given $y = ${y1}$ when $x = ${x1}$, calculate $y$ when $x = ${x2}$.`,
                    ]),
                    answer: String(y2),
                    answerDisplay: `$y = ${y2}$`,
                    worked: `$k = \\frac{${y1}}{${x1}} = ${k}$. $y = ${k} \\times ${x2} = ${y2}$`,
                };
            }
            if (type === 1) {
                const k = ri(rng, 3, 8);
                const x1 = ri(rng, 2, 6), y1 = k * x1;
                let x2 = ri(rng, 3, 10); if (x2 === x1) x2 = x1 + 1;
                const y2 = k * x2;
                return {
                    clue: rc(rng, [
                        `The cost $C$ varies directly with the number of items $n$. $${x1}$ items cost $\\$${y1}$. Find the cost of $${x2}$ items.`,
                        `The cost $C$ is directly proportional to the number of items $n$. If $${x1}$ items cost $\\$${y1}$, what do $${x2}$ items cost?`,
                    ]),
                    answer: String(y2),
                    answerDisplay: `$\\$${y2}$`,
                    worked: `$k = \\frac{${y1}}{${x1}} = ${k}$. Cost $= ${k} \\times ${x2} = \\$${y2}$`,
                };
            }
            if (type === 2) {
                const k = ri(rng, 2, 5);
                const w1 = ri(rng, 3, 8), ext1 = k * w1;
                let w2 = ri(rng, 4, 12); if (w2 === w1) w2 = w1 + 1;
                const ext2 = k * w2;
                return {
                    clue: rc(rng, [
                        `A spring stretches in {{concept:direct proportion}} to the weight applied. ${aAn(w1) === 'an' ? 'An' : 'A'} $${w1}$ kg weight stretches it $${ext1}$ cm. How far does ${aAn(w2)} $${w2}$ kg weight stretch it?`,
                        `The extension of a spring is directly proportional to the load. ${aAn(w1) === 'an' ? 'An' : 'A'} $${w1}$ kg load produces an extension of $${ext1}$ cm. Find the extension caused by ${aAn(w2)} $${w2}$ kg load.`,
                    ]),
                    answer: String(ext2),
                    answerDisplay: `$${ext2}$ cm`,
                    worked: `$k = \\frac{${ext1}}{${w1}} = ${k}$. Extension $= ${k} \\times ${w2} = ${ext2}$ cm`,
                };
            }
            const k = ri(rng, 3, 10);
            const x1 = ri(rng, 2, 6), y1 = k * x1;
            let x2f = ri(rng, 3, 10); if (x2f === x1) x2f = x1 + 1;
            const y2 = k * x2f;
            return {
                clue: rc(rng, [
                    `$y$ is {{concept:directly proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $x$ when $y = ${y2}$.`,
                    `$y \\propto x$. If $y = ${y1}$ when $x = ${x1}$, what is $x$ when $y = ${y2}$?`,
                ]),
                answer: String(x2f),
                answerDisplay: `$x = ${x2f}$`,
                worked: `$k = \\frac{${y1}}{${x1}} = ${k}$. $x = \\frac{${y2}}{${k}} = ${x2f}$`,
            };
        }
        // Hard
        const type = ri(rng, 0, 3);
        if (type === 0) {
            const k = ri(rng, 2, 8);
            const x1 = ri(rng, 2, 5), y1 = k * x1 * x1;
            let x2 = ri(rng, 2, 6); if (x2 === x1) x2 = x1 + 1;
            const y2 = k * x2 * x2;
            return {
                clue: rc(rng, [
                    `$y$ is {{concept:directly proportional}} to $x^2$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
                    `$y \\propto x^2$. Given $y = ${y1}$ when $x = ${x1}$, find $y$ when $x = ${x2}$.`,
                    `$y$ varies directly as the square of $x$. When $x = ${x1}$, $y = ${y1}$. Calculate $y$ when $x = ${x2}$.`,
                ]),
                answer: String(y2),
                answerDisplay: `$y = ${y2}$`,
                worked: `$y = kx^2$. $k = \\frac{${y1}}{${x1}^2} = \\frac{${y1}}{${x1 * x1}} = ${k}$. $y = ${k} \\times ${x2}^2 = ${k} \\times ${x2 * x2} = ${y2}$`,
            };
        }
        if (type === 1) {
            const k = ri(rng, 4, 15);
            const x1 = ri(rng, 2, 6), y1 = k * x1;
            let x2 = ri(rng, 3, 10); if (x2 === x1) x2 = x1 + 1;
            const y2 = k * x2;
            return {
                clue: rc(rng, [
                    `$y \\propto x$. When $x = ${x1}$, $y = ${y1}$. Find the {{concept:constant of proportionality}} $k$, then find $y$ when $x = ${x2}$.`,
                    `$y$ is directly proportional to $x$, with $y = ${y1}$ when $x = ${x1}$. Work out $k$, then find $y$ when $x = ${x2}$.`,
                ]),
                answer: String(y2),
                answerDisplay: `$k = ${k},\\ y = ${y2}$`,
                worked: `$k = \\frac{${y1}}{${x1}} = ${k}$. $y = ${k} \\times ${x2} = ${y2}$`,
            };
        }
        if (type === 2) {
            const k = ri(rng, 1, 4);
            const x1 = ri(rng, 2, 4), y1 = k * x1 * x1 * x1;
            let x2 = ri(rng, 2, 5); if (x2 === x1) x2 = x1 + 1;
            const y2 = k * x2 * x2 * x2;
            return {
                clue: rc(rng, [
                    `$y$ is {{concept:directly proportional}} to $x^3$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
                    `$y \\propto x^3$. Given $y = ${y1}$ when $x = ${x1}$, find $y$ when $x = ${x2}$.`,
                ]),
                answer: String(y2),
                answerDisplay: `$y = ${y2}$`,
                worked: `$y = kx^3$. $k = \\frac{${y1}}{${x1}^3} = \\frac{${y1}}{${x1 * x1 * x1}} = ${k}$. $y = ${k} \\times ${x2}^3 = ${k} \\times ${x2 * x2 * x2} = ${y2}$`,
            };
        }
        // type 3: y ∝ √x
        const k = rc(rng, [1, 4, 9, 16, 25]);
        const bases = [4, 9, 16, 25, 36, 49];
        const x1 = rc(rng, bases), y1 = k * Math.sqrt(x1);
        const x2 = rc(rng, bases.filter(b => b !== x1));
        const y2 = k * Math.sqrt(x2);
        if (!Number.isInteger(y1) || !Number.isInteger(y2)) return genVariation(rng, diff, allowedOps);
        return {
            clue: rc(rng, [
                `$y$ is {{concept:directly proportional}} to $\\sqrt{x}$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
                `$y \\propto \\sqrt{x}$. Given $y = ${y1}$ when $x = ${x1}$, find $y$ when $x = ${x2}$.`,
            ]),
            answer: String(y2),
            answerDisplay: `$y = ${y2}$`,
            worked: `$y = k\\sqrt{x}$. $k = \\frac{${y1}}{\\sqrt{${x1}}} = \\frac{${y1}}{${Math.sqrt(x1)}} = ${k}$. $y = ${k} \\times \\sqrt{${x2}} = ${k} \\times ${Math.sqrt(x2)} = ${y2}$`,
        };
    }

    // inverse-variation
    if (diff === 'Easy') {
        const type = ri(rng, 0, 1);
        const x1 = ri(rng, 2, 6), y1 = ri(rng, 2, 6);
        const k = x1 * y1;
        const divisors = [];
        for (let d = 2; d <= k; d++) if (k % d === 0 && d !== x1) divisors.push(d);
        if (divisors.length === 0) return genVariation(rng, diff, allowedOps);
        const x2 = rc(rng, divisors);
        const y2 = k / x2;
        if (type === 0) {
            return {
                clue: rc(rng, [
                    `$y$ is {{concept:inversely proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
                    `$y$ varies {{concept:inversely}} with $x$. Given that $x = ${x1}$ when $y = ${y1}$, find $y$ when $x = ${x2}$.`,
                    `If $y \\propto \\frac{1}{x}$ and $y = ${y1}$ when $x = ${x1}$, find $y$ when $x = ${x2}$.`,
                ]),
                answer: String(y2),
                answerDisplay: `$y = ${y2}$`,
                worked: `$k = ${x1} \\times ${y1} = ${k}$. $y = \\frac{${k}}{${x2}} = ${y2}$`,
            };
        }
        const speed = ri(rng, 40, 80);
        const time = ri(rng, 2, 6);
        const dist = speed * time;
        const speed2Arr = [50, 60, 70, 80, 100].filter(s => s !== speed && dist % s === 0);
        if (speed2Arr.length === 0) return genVariation(rng, diff, allowedOps);
        const speed2 = rc(rng, speed2Arr);
        const time2 = dist / speed2;
        return {
            clue: rc(rng, [
                `A car travelling at $${speed}$ km/h takes $${time}$ hours for a journey. How long would the journey take at $${speed2}$ km/h?`,
                `A bus travelling at $${speed}$ km/h takes $${time}$ hours to complete a trip. Find the time the same trip would take at $${speed2}$ km/h.`,
                `A ferry sails at $${speed}$ km/h and needs $${time}$ hours for a crossing. How many hours would the crossing take at $${speed2}$ km/h?`,
            ]),
            answer: String(time2),
            answerDisplay: `$${time2}$ ${time2 === 1 ? 'hour' : 'hours'}`,
            worked: `$\\text{distance} = ${speed} \\times ${time} = ${dist}$ km. $\\text{time} = \\frac{${dist}}{${speed2}} = ${time2}$ ${time2 === 1 ? 'hour' : 'hours'}`,
        };
    }
    if (diff === 'Medium') {
        const type = ri(rng, 0, 3);
        if (type <= 1) {
            const x1 = ri(rng, 2, 8), y1 = ri(rng, 2, 8);
            const k = x1 * y1;
            const divisors = [];
            for (let d = 2; d <= k; d++) if (k % d === 0 && d !== x1) divisors.push(d);
            if (divisors.length === 0) return genVariation(rng, diff, allowedOps);
            const x2 = rc(rng, divisors);
            const y2 = k / x2;
            if (type === 0) {
                return {
                    clue: rc(rng, [
                        `$y$ is {{concept:inversely proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
                        `$y \\propto \\frac{1}{x}$. Given $y = ${y1}$ when $x = ${x1}$, calculate $y$ when $x = ${x2}$.`,
                    ]),
                    answer: String(y2),
                    answerDisplay: `$y = ${y2}$`,
                    worked: `$k = ${x1} \\times ${y1} = ${k}$. $y = \\frac{${k}}{${x2}} = ${y2}$`,
                };
            }
            return {
                clue: rc(rng, [
                    `$${x1}$ workers can complete a job in $${y1}$ days. How many days would $${x2}$ workers take?`,
                    `A crew of $${x1}$ painters finishes a fence in $${y1}$ days. Working at the same rate, how many days would a crew of $${x2}$ painters need?`,
                    `It takes $${x1}$ pickers $${y1}$ days to harvest a field. If $${x2}$ pickers work at the same rate, how many days will the harvest take?`,
                ]),
                answer: String(y2),
                answerDisplay: `${y2} ${y2 === 1 ? 'day' : 'days'}`,
                worked: `$k = ${x1} \\times ${y1} = ${k}$. Days $= \\frac{${k}}{${x2}} = ${y2}$`,
            };
        }
        if (type === 2) {
            const speed1 = rc(rng, [40, 50, 60, 70, 80]);
            const time1 = ri(rng, 3, 8);
            const dist = speed1 * time1;
            const speed2Arr = [40, 50, 60, 80, 100, 120].filter(s => s !== speed1 && dist % s === 0);
            if (speed2Arr.length === 0) return genVariation(rng, diff, allowedOps);
            const speed2 = rc(rng, speed2Arr);
            const time2 = dist / speed2;
            return {
                clue: rc(rng, [
                    `A train travelling at $${speed1}$ km/h takes $${time1}$ hours. If the train travels at $${speed2}$ km/h instead, how long would the journey take?`,
                    `A coach covers a route at $${speed1}$ km/h in $${time1}$ hours. How long would the same trip take at $${speed2}$ km/h?`,
                ]),
                answer: String(time2),
                answerDisplay: `$${time2}$ ${time2 === 1 ? 'hour' : 'hours'}`,
                worked: `$\\text{distance} = ${speed1} \\times ${time1} = ${dist}$ km. $\\text{time} = \\frac{${dist}}{${speed2}} = ${time2}$ ${time2 === 1 ? 'hour' : 'hours'}`,
            };
        }
        // type 3: find x given y
        const x1 = ri(rng, 2, 8), y1 = ri(rng, 2, 8);
        const k = x1 * y1;
        const y2 = ri(rng, 2, 8);
        if (k % y2 !== 0 || y2 === y1) return genVariation(rng, diff, allowedOps);
        const x2 = k / y2;
        return {
            clue: `$y$ is {{concept:inversely proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $x$ when $y = ${y2}$.`,
            answer: String(x2),
            answerDisplay: `$x = ${x2}$`,
            worked: `$k = ${x1} \\times ${y1} = ${k}$. $x = \\frac{${k}}{${y2}} = ${x2}$`,
        };
    }
    // Hard
    const hType = ri(rng, 0, 2);
    if (hType === 0) {
        const x1 = ri(rng, 2, 10), y1 = ri(rng, 2, 10);
        const k = x1 * y1;
        const y2 = ri(rng, 2, 8);
        if (k % y2 !== 0 || y2 === y1) return genVariation(rng, diff, allowedOps);
        const x2 = k / y2;
        return {
            clue: rc(rng, [
                `$y$ is {{concept:inversely proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $x$ when $y = ${y2}$.`,
                `$y \\propto \\frac{1}{x}$. Given $y = ${y1}$ when $x = ${x1}$, find $x$ when $y = ${y2}$.`,
            ]),
            answer: String(x2),
            answerDisplay: `$x = ${x2}$`,
            worked: `$k = ${x1} \\times ${y1} = ${k}$. $x = \\frac{${k}}{${y2}} = ${x2}$`,
        };
    }
    if (hType === 1) {
        // y ∝ 1/√x: choose the root s1 and y1 so that k = y1·s1 is a whole number
        const y1 = ri(rng, 2, 8), s1 = ri(rng, 2, 5);
        const k = y1 * s1;
        const sArr = [2, 3, 4, 5, 6, 8, 10].filter(s => s !== s1 && k % s === 0);
        if (sArr.length === 0) return genVariation(rng, diff, allowedOps);
        const s2 = rc(rng, sArr);
        const y2 = k / s2;
        return {
            clue: rc(rng, [
                `$y$ is {{concept:inversely proportional}} to $\\sqrt{x}$. When $x = ${s1 * s1}$, $y = ${y1}$. Find $y$ when $x = ${s2 * s2}$.`,
                `$y \\propto \\dfrac{1}{\\sqrt{x}}$. Given $y = ${y1}$ when $x = ${s1 * s1}$, find $y$ when $x = ${s2 * s2}$.`,
            ]),
            answer: String(y2),
            answerDisplay: `$y = ${y2}$`,
            worked: `$y = \\frac{k}{\\sqrt{x}}$. $k = ${y1} \\times \\sqrt{${s1 * s1}} = ${y1} \\times ${s1} = ${k}$. $y = \\frac{${k}}{\\sqrt{${s2 * s2}}} = \\frac{${k}}{${s2}} = ${y2}$`,
        };
    }
    // hType 2: y ∝ 1/x²
    const k = ri(rng, 10, 50);
    const x1Arr = [2, 3, 4, 5].filter(x => Number.isInteger(k / (x * x)));
    if (x1Arr.length === 0) return genVariation(rng, diff, allowedOps);
    const x1 = rc(rng, x1Arr);
    const y1 = k / (x1 * x1);
    const x2Arr = [2, 3, 4, 5, 6].filter(x => x !== x1 && Number.isInteger(k / (x * x)));
    if (x2Arr.length === 0) return genVariation(rng, diff, allowedOps);
    const x2 = rc(rng, x2Arr);
    const y2 = k / (x2 * x2);
    return {
        clue: rc(rng, [
            `$y$ is {{concept:inversely proportional}} to $x^2$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
            `$y \\propto \\frac{1}{x^2}$. Given $y = ${y1}$ when $x = ${x1}$, find $y$ when $x = ${x2}$.`,
        ]),
        answer: String(y2),
        answerDisplay: `$y = ${y2}$`,
        worked: `$y = \\frac{k}{x^2}$. $k = ${y1} \\times ${x1}^2 = ${y1} \\times ${x1 * x1} = ${k}$. $y = \\frac{${k}}{${x2}^2} = \\frac{${k}}{${x2 * x2}} = ${y2}$`,
    };
}
