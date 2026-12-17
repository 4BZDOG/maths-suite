// =============================================================

// generators/mathsQuestionGen.js
// Local maths question generator — no API required.
// Produces clue bank entries for: integers, decimals, rounding,
// fractions, percentages, algebra, statistics, financial maths,
// geometry.
// =============================================================

import { SUB_OPS, isSubOpAllowed } from './subOps.js';
import {
    mulberry32, ri, rc, resetFresh, polyStr, mcq, fixedHU
} from './genUtils.js';
import { aAn } from './genUtils.js';
import { EXAM_OPS, EXAM_SHARE } from './exam/index.js';
import { repeatKey } from './repeatKey.js';
import { finishQuestion, isPrintableAnswer } from './engine/postprocess.js';
import { questionFamily, createVarietyGuard } from './engine/variety.js';
import { genGeometry } from './topics/measurement/geometryEngine.js';
import { genDecimals } from './topics/number/decimals.js';
import { genFractions } from './topics/number/fractions.js';
import { genIntegers } from './topics/number/integers.js';
import { genPercentages } from './topics/number/percentages.js';
import { genRatiosRates } from './topics/number/ratiosRates.js';
import { genRounding } from './topics/number/rounding.js';
import { genDataViz } from './topics/statistics/dataViz.js';
import { genProbability } from './topics/statistics/probability.js';
import { genStatistics } from './topics/statistics/statistics.js';
import { genFinancial } from './topics/finance/financial.js';
import { genArea } from './topics/measurement/area.js';
import { genLength } from './topics/measurement/length.js';
import { genProperties } from './topics/measurement/properties.js';
import { genPythagoras } from './topics/measurement/pythagoras.js';
import { genTime } from './topics/measurement/time.js';
import { genTrigonometry } from './topics/measurement/trigonometry.js';
import { genVolume } from './topics/measurement/volume.js';
import { genAlgebra } from './topics/algebra/algebra.js';
import { genAlgebraicIndices } from './topics/algebra/algebraicIndices.js';
import { genEquations } from './topics/algebra/equations.js';
import { genIndices } from './topics/algebra/indices.js';
import { genLinear } from './topics/algebra/linear.js';
import { genNonLinear } from './topics/algebra/nonLinear.js';


// SUB_OPS (selectable sub-operations per topic) lives in ./subOps.js and is
// re-exported here so existing importers keep working.
export { SUB_OPS };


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

function genVariation(rng, diff, allowedOps) {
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


// ============================================================
// DISPATCH table
// ============================================================
// ============================================================
// STAGE 5 PATH new topics: Networks, Polynomials, Logarithms,
// Functions. Every sub-op is pathway:'path' (see SUB_OPS), so they
// only generate when "Include Path content" is enabled.
// ============================================================

// ---- Networks: Euler's formula, degree sum, Eulerian trails ----
// Realise a degree sequence as a simple graph (Havel–Hakimi). Returns an edge
// list [[i,j],…] with vertex i having the requested degree, or null if the
// sequence is not graphical.
function _realiseGraph(deg) {
    const nodes = deg.map((d, i) => ({ d, i }));
    const edges = [];
    for (;;) {
        nodes.sort((a, b) => b.d - a.d);
        if (nodes[0].d === 0) return edges;
        const v = nodes[0], need = v.d;
        if (need > nodes.length - 1) return null;
        v.d = 0;
        for (let j = 1; j <= need; j++) {
            if (nodes[j].d <= 0) return null;
            nodes[j].d -= 1;
            edges.push([v.i, nodes[j].i]);
        }
    }
}
// True if the graph on n vertices with the given edges is connected.
function _graphConnected(n, edges) {
    if (n === 0) return false;
    const adj = Array.from({ length: n }, () => []);
    for (const [a, b] of edges) { adj[a].push(b); adj[b].push(a); }
    const seen = new Set([0]); const stack = [0];
    while (stack.length) { const v = stack.pop(); for (const w of adj[v]) if (!seen.has(w)) { seen.add(w); stack.push(w); } }
    return seen.size === n;
}
// Build a {type:'network'} diagram for a degree list, or undefined if the
// sequence can't be drawn as a connected simple graph.
function _networkDiagram(degrees) {
    const edges = _realiseGraph(degrees);
    if (!edges || !_graphConnected(degrees.length, edges)) return undefined;
    return { type: 'network', degrees: [...degrees], edges };
}

function genNetworks(rng, diff, allowedOps) {
    const OPS = ['euler', 'degree-sum', 'euler-trail'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);

    if (op === 'euler') {
        // V + F - E = 2 for a connected planar graph. A simple connected planar
        // graph with V >= 3 has V - 1 <= E <= 3V - 6 (K5 has 10 edges and is not
        // planar), so every drawn (V, E) pair must sit inside that band.
        const V = ri(rng, 4, diff === 'Easy' ? 7 : 10);
        const eLo = V - 1 + (diff === 'Easy' ? 1 : 2);
        const eHi = Math.min(V + (diff === 'Hard' ? 8 : 5), 3 * V - 6);
        const E = ri(rng, eLo, eHi);
        const F = 2 - V + E;
        // Hard rearranges the formula (find V or E); Easy and Medium find F.
        const ask = diff === 'Hard' ? rc(rng, ['V', 'E']) : 'F';
        // Each ask has several wordings (numbers stay in the same order, so the
        // clue still reads as V/E, E/F or V/F for each ask).
        if (ask === 'V') {
            return { clue: rc(rng, [
                    `A connected planar graph has $${E}$ edges and $${F}$ faces. Use Euler's formula to find the number of {{concept:vertices}}.`,
                    `A connected planar network has $${E}$ edges and $${F}$ faces. Find the number of {{concept:vertices}}.`,
                    `For a connected planar graph with $${E}$ edges and $${F}$ faces, use Euler's formula to calculate the number of {{concept:vertices}}.`,
                    `A road map is drawn as a connected planar graph with $${E}$ edges and $${F}$ faces, counting the outside region. Find the number of {{concept:vertices}}.`,
                ]),
                answer: String(V), answerDisplay: `$${V}$`,
                worked: `$V = 2 - F + E = 2 - ${F} + ${E} = ${V}$` };
        }
        if (ask === 'E') {
            return { clue: rc(rng, [
                    `A connected planar graph has $${V}$ vertices and $${F}$ faces. Use Euler's formula to find the number of {{concept:edges}}.`,
                    `A connected planar network has $${V}$ vertices and $${F}$ faces. Find the number of {{concept:edges}}.`,
                    `For a connected planar graph with $${V}$ vertices and $${F}$ faces, calculate the number of {{concept:edges}}.`,
                    `A connected planar graph has $${V}$ vertices and divides the plane into $${F}$ faces, counting the outside region. Find the number of {{concept:edges}}.`,
                ]),
                answer: String(E), answerDisplay: `$${E}$`,
                worked: `$E = V + F - 2 = ${V} + ${F} - 2 = ${E}$` };
        }
        return { clue: rc(rng, [
                `A connected planar graph has $${V}$ vertices and $${E}$ edges. Use Euler's formula $V + F - E = 2$ to find the number of {{concept:faces}}.`,
                `A connected planar graph has $${V}$ vertices and $${E}$ edges. Find the number of {{concept:faces}} it has.`,
                `Euler's formula links the vertices, faces and edges of a connected planar graph. A graph has $${V}$ vertices and $${E}$ edges. Find the number of {{concept:faces}}.`,
                `For a connected planar graph with $${V}$ vertices and $${E}$ edges, use $V + F - E = 2$ to find the number of {{concept:faces}}.`,
                `A planar graph is connected and has $${V}$ vertices and $${E}$ edges. Calculate the number of {{concept:faces}}.`,
                `A connected planar network has $${V}$ vertices and $${E}$ edges. Calculate how many {{concept:faces}} it has.`,
                `A connected planar graph with $${V}$ vertices and $${E}$ edges has how many {{concept:faces}}? Use Euler's formula.`,
            ]),
            answer: String(F), answerDisplay: `$${F}$`,
            worked: `$F = 2 - V + E = 2 - ${V} + ${E} = ${F}$` };
    }

    if (op === 'degree-sum') {
        // sum of degrees = 2 × edges (handshaking lemma)
        const n = diff === 'Easy' ? 4 : diff === 'Medium' ? 5 : 6;
        const degrees = Array.from({ length: n }, () => ri(rng, 1, 5));
        let sum = degrees.reduce((a, b) => a + b, 0);
        if (sum % 2 !== 0) { degrees[0] += 1; sum += 1; }   // even sum ⇒ whole edges
        // Easy gives the edge count directly (3-16 gives 14 distinct questions).
        const E = diff === 'Easy' ? ri(rng, 3, 16) : sum / 2;
        if (diff === 'Easy') {
            return { clue: rc(rng, [
                    `A network has $${E}$ edges. What is the {{concept:sum of the degrees}} of all its vertices?`,
                    `A network has $${E}$ edges. Find the {{concept:sum of the degrees}} of all its vertices.`,
                    `A network contains $${E}$ edges. What is the {{concept:sum of the degrees}} of its vertices?`,
                    `Each edge joins two vertices. A network has $${E}$ edges. What is the {{concept:sum of the degrees}} of all its vertices?`,
                    `Every edge contributes to two vertex degrees. A network has $${E}$ edges. Find the {{concept:sum of the degrees}} of its vertices.`,
                    `A network has $${E}$ edges. Add up the degree of every vertex. What is the {{concept:sum of the degrees}}?`,
                ]),
                answer: String(2 * E), answerDisplay: `$${2 * E}$`,
                worked: `Sum of degrees $= 2 \\times \\text{edges} = 2 \\times ${E} = ${2 * E}$` };
        }
        // The degree list is always written out (it is the data), so each question's
        // text is unique; the drawn network is a bonus when one can be realised.
        const dgm = _networkDiagram(degrees);
        const degList = degrees.join(', ');
        const clue = dgm
            ? rc(rng, [
                `The network drawn below has vertices with degrees $${degList}$. How many {{concept:edges}} does it have?`,
                `The network drawn below has vertex degrees $${degList}$. Find the number of {{concept:edges}}.`,
                `A network is drawn below. Its vertices have degrees $${degList}$. How many {{concept:edges}} does the network have?`,
                `Look at the network drawn below, whose vertex degrees are listed as $${degList}$. How many {{concept:edges}} does it have?`,
            ])
            : rc(rng, [
                `The vertices of a network have degrees $${degList}$. How many {{concept:edges}} does the network have?`,
                `A network has vertices of degrees $${degList}$. How many {{concept:edges}} does it have?`,
                `A network has vertex degrees $${degList}$. Find the number of {{concept:edges}}.`,
                `A network with degrees $${degList}$ has how many {{concept:edges}}?`,
            ]);
        return { clue, answer: String(E), answerDisplay: `$${E}$`,
            worked: `Edges $= \\tfrac{1}{2}\\sum\\deg = \\tfrac{1}{2}(${sum}) = ${E}$`, diagram: dgm };
    }

    if (diff === 'Hard') {
        // Hard is a different question from Medium's classification: how many edges
        // must be added so every vertex has even degree (an Eulerian circuit). Each
        // added edge fixes two odd vertices, so the answer is (odd vertices) / 2.
        const nH = ri(rng, 4, 6);
        const oddH = rc(rng, [2, 4]);
        const degH = [];
        for (let i = 0; i < nH; i++) degH.push(i < oddH ? ri(rng, 1, 2) * 2 - 1 : ri(rng, 1, 3) * 2);
        for (let i = degH.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [degH[i], degH[j]] = [degH[j], degH[i]]; }
        const addH = oddH / 2;
        const dgmH = _networkDiagram(degH);
        const listH = degH.join(', ');
        const clueH = dgmH
            ? rc(rng, [
                `The connected network drawn below has vertices of degree $${listH}$. What is the least number of {{concept:edges}} that must be added so that it has an {{concept:Eulerian circuit}}?`,
                `Look at the network drawn below, whose vertices have degrees $${listH}$. Find the fewest new edges needed to make every vertex even, so that an {{concept:Eulerian circuit}} exists.`,
            ])
            : rc(rng, [
                `A connected network has vertices of degree $${listH}$. What is the least number of {{concept:edges}} that must be added so that it has an {{concept:Eulerian circuit}}?`,
                `A connected network has vertices of degree $${listH}$. Find the fewest new edges needed to make every vertex even, so that an {{concept:Eulerian circuit}} exists.`,
            ]);
        return { clue: clueH, answer: String(addH), answerDisplay: `$${addH}$`,
            worked: `$${oddH}$ odd-degree vertices; each new edge joins two of them, so $\\tfrac{${oddH}}{2} = ${addH}$ edge${addH === 1 ? '' : 's'} must be added.`,
            diagram: dgmH };
    }

    // euler-trail: classify by the count of odd-degree vertices (Easy and Medium)
    const n = diff === 'Easy' ? 4 : ri(rng, 4, 6);
    const kind = rc(rng, ['circuit', 'trail', 'neither']);
    // build a degree list with the required number of odd-degree vertices
    const oddCount = kind === 'circuit' ? 0 : kind === 'trail' ? 2 : 4;
    const degrees = [];
    for (let i = 0; i < n; i++) degrees.push(i < oddCount ? ri(rng, 1, 2) * 2 - 1 : ri(rng, 1, 3) * 2);
    // shuffle
    for (let i = degrees.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [degrees[i], degrees[j]] = [degrees[j], degrees[i]]; }
    const odd = degrees.filter(d => d % 2 === 1).length;
    const ans = odd === 0 ? 'Eulerian circuit' : odd === 2 ? 'Eulerian trail' : 'neither';
    // The degree list is always written out so each question's text is unique.
    const dgm = _networkDiagram(degrees);
    const degList = degrees.join(', ');
    const clue = dgm
        ? rc(rng, [
            `For the connected network drawn below, with vertices of degree $${degList}$, does it have an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither?`,
            `The connected network drawn below has vertices of degree $${degList}$. Does it have an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither?`,
            `Look at the connected network drawn below, whose vertices have degree $${degList}$. Is it an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither?`,
            `A connected network is drawn below, with vertices of degree $${degList}$. Classify it as an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither.`,
        ])
        : rc(rng, [
            `A connected network has vertices of degree $${degList}$. Does it have an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither?`,
            `A connected network has vertices of degree $${degList}$. Classify it as an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither.`,
            `Consider a connected network with vertices of degree $${degList}$. Is it an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither?`,
            `For a connected network with vertices of degree $${degList}$, does it have an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither?`,
        ]);
    return { clue, answer: ans, answerDisplay: ans,
        worked: `It has $${odd}$ odd-degree vertices ⇒ ${odd === 0 ? '0 odd ⇒ Eulerian circuit' : odd === 2 ? '2 odd ⇒ Eulerian trail' : 'more than 2 odd ⇒ neither'}.`,
        diagram: dgm };
}

// ---- Polynomials: degree, remainder theorem, factor theorem ----
function genPolynomials(rng, diff, allowedOps) {
    const OPS = ['degree', 'remainder', 'factor-theorem'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);
    // Clean term: drops zero terms and "1" coefficients on x-powers.
    const _term = (coef, suffix) => {
        if (coef === 0) return '';
        const sign = coef < 0 ? ' - ' : ' + ';
        const mag = Math.abs(coef);
        const num = (suffix && mag === 1) ? '' : mag;
        return `${sign}${num}${suffix}`;
    };
    const _poly = (a, b, c, d) => `${a === 1 ? '' : a === -1 ? '-' : a}x^3${_term(b, 'x^2')}${_term(c, 'x')}${_term(d, '')}`;
    // Easy and Hard have their own templates; Medium (the standard cubic
    // skill, below) keeps the original wording.
    // Expanded polynomial from coefficients, highest power first: [c_n, …, c_0].
    const _polyOf = (cs) => {
        const n = cs.length - 1;
        let s = '';
        cs.forEach((c, i) => {
            if (c === 0) return;
            const pw = n - i, mag = Math.abs(c);
            const body = pw === 0 ? `${mag}` : `${mag === 1 ? '' : mag}x${pw === 1 ? '' : `^${pw}`}`;
            s = s === '' ? (c < 0 ? `-${body}` : body) : `${s}${c < 0 ? ' - ' : ' + '}${body}`;
        });
        return s || '0';
    };
    const _at = (cs, x) => cs.reduce((acc, c) => acc * x + c, 0);
    const _nz = (lo, hi) => { let v = 0; while (v === 0) v = ri(rng, lo, hi); return v; };
    const _sg = (v) => (v < 0 ? '-' : '+');
    const _co = (v) => (Math.abs(v) === 1 ? '' : `${Math.abs(v)}`);
    const _div = (r) => (r < 0 ? `(x + ${-r})` : `(x - ${r})`);   // divisor / factor for root r
    const _root = () => rc(rng, [-2, -1, 1, 2]);

    if (diff === 'Easy' && op === 'degree') {
        // Expanded quadratic or cubic with small coefficients: read off one feature.
        const n = rc(rng, [2, 3]);
        const cs = [ri(rng, 1, 3)];
        for (let i = 0; i < n; i++) cs.push(ri(rng, -5, 5));
        const pTxt = _polyOf(cs);
        const ask = rc(rng, ['degree', 'leading coefficient', 'constant term']);
        const ans = ask === 'degree' ? n : ask === 'leading coefficient' ? cs[0] : cs[cs.length - 1];
        const clue = rc(rng, {
            'degree': [
                `For $P(x) = ${pTxt}$, state the {{concept:degree}} of the polynomial.`,
                `Write down the {{concept:degree}} of $P(x) = ${pTxt}$.`,
            ],
            'leading coefficient': [
                `For $P(x) = ${pTxt}$, state the {{concept:leading coefficient}}.`,
                `Write down the {{concept:leading coefficient}} of $P(x) = ${pTxt}$.`,
            ],
            'constant term': [
                `For $P(x) = ${pTxt}$, state the {{concept:constant term}}.`,
                `Write down the {{concept:constant term}} of $P(x) = ${pTxt}$.`,
            ],
        }[ask]);
        const worked = ask === 'degree' ? `The highest power of $x$ is $x^{${n}}$, so the degree is $${n}$.`
            : ask === 'leading coefficient' ? `The coefficient of $x^{${n}}$ is $${cs[0]}$.`
            : `The term with no $x$ is $${cs[cs.length - 1]}$.`;
        return { clue, answer: String(ans), answerDisplay: `$${ans}$`, noWorking: true, worked };
    }

    if (diff === 'Hard' && op === 'degree') {
        const kind = rc(rng, ['lc', 'const', 'pq-deg', 'pq-lc']);
        if (kind === 'lc' || kind === 'const') {
            // Expand (mx + n)(px² + q): the leading coefficient is m·p, the constant term n·q.
            const m = _nz(-3, 3), p = _nz(-3, 3), n = _nz(-6, 6), q = _nz(-6, 6);
            const lin = _polyOf([m, n]), quad = _polyOf([p, 0, q]);
            const isLc = kind === 'lc';
            const ans = isLc ? m * p : n * q;
            const clue = isLc
                ? rc(rng, [
                    `Expand $(${lin})(${quad})$. State the {{concept:leading coefficient}} of the expanded polynomial.`,
                    `When $(${lin})(${quad})$ is expanded, what is the {{concept:leading coefficient}}?`,
                ])
                : rc(rng, [
                    `Expand $(${lin})(${quad})$. State the {{concept:constant term}} of the expanded polynomial.`,
                    `When $(${lin})(${quad})$ is expanded, what is the {{concept:constant term}}?`,
                ]);
            const worked = isLc ? `Leading coefficient $= ${m} \\times ${p} = ${ans}$.`
                : `Constant term $= ${n} \\times ${q} = ${ans}$.`;
            return { clue, answer: String(ans), answerDisplay: `$${ans}$`, worked };
        }
        // Two given polynomials: deg(PQ) = deg P + deg Q, lc(PQ) = lc(P) × lc(Q).
        const isDeg = kind === 'pq-deg';
        const dp = rc(rng, [2, 3]), dq = rc(rng, [1, 2]);
        const Pc = [_nz(-3, 3), ...Array.from({ length: dp }, () => ri(rng, -5, 5))];
        const Qc = [_nz(-3, 3), ...Array.from({ length: dq }, () => ri(rng, -5, 5))];
        const pTxt = _polyOf(Pc), qTxt = _polyOf(Qc);
        const ans = isDeg ? dp + dq : Pc[0] * Qc[0];
        const clue = isDeg
            ? rc(rng, [
                `Let $P(x) = ${pTxt}$ and $Q(x) = ${qTxt}$. State the {{concept:degree}} of $P(x)Q(x)$.`,
                `Given $P(x) = ${pTxt}$ and $Q(x) = ${qTxt}$, find the {{concept:degree}} of the product $P(x)Q(x)$.`,
            ])
            : rc(rng, [
                `Let $P(x) = ${pTxt}$ and $Q(x) = ${qTxt}$. State the {{concept:leading coefficient}} of $P(x)Q(x)$.`,
                `Given $P(x) = ${pTxt}$ and $Q(x) = ${qTxt}$, find the {{concept:leading coefficient}} of $P(x)Q(x)$ without expanding.`,
            ]);
        const worked = isDeg ? `$\\deg(PQ) = \\deg P + \\deg Q = ${dp} + ${dq} = ${ans}$.`
            : `Leading coefficient $= ${Pc[0]} \\times ${Qc[0]} = ${ans}$.`;
        return { clue, answer: String(ans), answerDisplay: `$${ans}$`, worked };
    }

    if (diff === 'Easy' && op === 'remainder') {
        // Monic quadratic divided by (x ∓ a) with a small: one substitution.
        const a = _root();
        const cs = [1, ri(rng, -5, 5), ri(rng, -6, 6)];
        const pTxt = _polyOf(cs);
        const rem = _at(cs, a);
        const clue = rc(rng, [
            `Find the remainder when $P(x) = ${pTxt}$ is divided by $${_div(a)}$.`,
            `Use the remainder theorem to find the remainder when $P(x) = ${pTxt}$ is divided by $${_div(a)}$.`,
            `When $P(x) = ${pTxt}$ is divided by $${_div(a)}$, what is the remainder?`,
            `Find the remainder when $P(x) = ${pTxt}$ is divided by $${_div(a)}$, using the remainder theorem.`,
        ]);
        return { clue, answer: String(rem), answerDisplay: `$${rem}$`,
            worked: `Remainder $= P(${a}) = ${rem}$.` };
    }

    if (diff === 'Hard' && op === 'remainder') {
        if (rng() < 0.5) {
            // Unknown coefficient k of x; the remainder is given, so solve for k.
            const a = _root();
            const b = _nz(-6, 6), d = _nz(-6, 6), K = _nz(-5, 5);
            const Z = a ** 3 + b * a * a + d;      // P(a) without the kx term
            const R = Z + K * a;
            const pk = `x^3 ${_sg(b)} ${_co(b)}x^2 + kx ${_sg(d)} ${Math.abs(d)}`;
            const clue = rc(rng, [
                `The remainder when $P(x) = ${pk}$ is divided by $${_div(a)}$ is $${R}$. Find the value of $k$.`,
                `When $P(x) = ${pk}$ is divided by $${_div(a)}$, the remainder is $${R}$. Find $k$.`,
                `Given that $P(x) = ${pk}$ leaves a remainder of $${R}$ when divided by $${_div(a)}$, find the value of $k$.`,
            ]);
            return { clue, answer: String(K), answerDisplay: `$${K}$`,
                worked: `$${a}k = ${R} - (${Z}) = ${R - Z}$, so $k = ${K}$.` };
        }
        // Divide by (2x - e): P(x) = (2x - e)Q(x) + R, so the remainder is P(e/2) = R.
        const e = rc(rng, [1, -1]);
        const q2 = _nz(-3, 3), q1 = ri(rng, -4, 4), q0 = ri(rng, -4, 4), R = _nz(-5, 5);
        const cs = [2 * q2, 2 * q1 - e * q2, 2 * q0 - e * q1, R - e * q0];
        const div = `(2x ${_sg(-e)} 1)`;
        const pTxt = _polyOf(cs);
        const clue = rc(rng, [
            `Find the remainder when $P(x) = ${pTxt}$ is divided by $${div}$.`,
            `Use the remainder theorem to find the remainder when $P(x) = ${pTxt}$ is divided by $${div}$.`,
        ]);
        return { clue, answer: String(R), answerDisplay: `$${R}$`,
            worked: `Remainder $= P\\left(\\tfrac{${e}}{2}\\right) = ${R}$.` };
    }

    if (diff === 'Easy' && op === 'factor-theorem') {
        // Monic quadratic: test (x - a) with a small; Yes/No from P(a) = 0.
        const a = _root();
        const b = ri(rng, -4, 4);
        const makeFactor = rng() < 0.5;
        let c = ri(rng, -5, 5);
        if (makeFactor) c = -(a * a + b * a);
        else if (a * a + b * a + c === 0) c += 1;
        const pTxt = _polyOf([1, b, c]);
        const Pa = _at([1, b, c], a);
        const clue = rc(rng, [
            `Test whether $${_div(a)}$ is a factor of $P(x) = ${pTxt}$. Answer Yes or No.`,
            `Is $${_div(a)}$ a factor of $P(x) = ${pTxt}$? Answer Yes or No.`,
            `Substitute to decide whether $${_div(a)}$ is a factor of $P(x) = ${pTxt}$. Answer Yes or No.`,
            `Does $${_div(a)}$ divide $P(x) = ${pTxt}$ exactly? Answer Yes or No.`,
        ]);
        const isFactor = Pa === 0;
        return { clue, answer: isFactor ? 'Yes' : 'No', answerDisplay: isFactor ? 'Yes' : 'No',
            worked: isFactor ? `$P(${a}) = 0$, so $${_div(a)}$ is a factor.`
                : `$P(${a}) = ${Pa} \\ne 0$, so $${_div(a)}$ is not a factor.` };
    }

    if (diff === 'Hard' && op === 'factor-theorem') {
        if (rng() < 0.5) {
            // Find k so that (x - a) is a factor: P(a) = Z + k = 0.
            const a = _root();
            const b = _nz(-4, 4), c = _nz(-4, 4);
            const Z = a ** 3 + b * a * a + c * a;
            const K = -Z;
            const pk = `x^3 ${_sg(b)} ${_co(b)}x^2 ${_sg(c)} ${_co(c)}x + k`;
            const clue = rc(rng, [
                `Find the value of $k$ so that $${_div(a)}$ is a factor of $P(x) = ${pk}$.`,
                `For $${_div(a)}$ to be a factor of $P(x) = ${pk}$, find $k$.`,
                `Given that $${_div(a)}$ is a factor of $P(x) = ${pk}$, find the value of $k$.`,
            ]);
            return { clue, answer: String(K), answerDisplay: `$${K}$`,
                worked: `$P(${a}) = ${Z} + k = 0$, so $k = ${K}$.` };
        }
        // Cubic with three distinct non-zero integer roots: find every linear factor.
        const roots = [];
        while (roots.length < 3) { const r = _nz(-3, 3); if (!roots.includes(r)) roots.push(r); }
        roots.sort((x, y) => x - y);
        const [r1, r2, r3] = roots;
        const pTxt = _polyOf([1, -(r1 + r2 + r3), r1 * r2 + r1 * r3 + r2 * r3, -(r1 * r2 * r3)]);
        const ans = roots.map(r => _div(r)).join('');
        const clue = rc(rng, [
            `Find all the linear factors of $P(x) = ${pTxt}$.`,
            `Use the factor theorem to factorise $P(x) = ${pTxt}$ completely.`,
            `Factorise $P(x) = ${pTxt}$ fully into linear factors.`,
        ]);
        return { clue, answer: ans, answerDisplay: `$${ans}$`,
            worked: `$P(${r1}) = P(${r2}) = P(${r3}) = 0$, so $P(x) = ${ans}$.` };
    }

    // P(x) = ax³ + bx² + cx + d
    const a = ri(rng, 1, 4), b = ri(rng, -4, 4), c = ri(rng, -5, 5), d = ri(rng, -6, 6);
    const poly = _poly(a, b, c, d);
    const P = (x) => a * x ** 3 + b * x ** 2 + c * x + d;

    if (op === 'degree') {
        const ask = rc(rng, ['degree', 'leading coefficient', 'constant term']);
        const ans = ask === 'degree' ? 3 : ask === 'leading coefficient' ? a : d;
        return { clue: `For the polynomial $P(x) = ${poly}$, state the {{concept:${ask}}}.`,
            answer: String(ans), answerDisplay: `$${ans}$`,
            worked: ask === 'degree' ? `The highest power is $x^3$, so the degree is $3$.`
                : ask === 'leading coefficient' ? `The coefficient of the highest power is $${a}$.`
                : `The constant term is $${d}$.` };
    }

    if (op === 'remainder') {
        const k = ri(rng, -3, 3) || 2;
        const rem = P(k);
        const div = k < 0 ? `(x + ${-k})` : `(x - ${k})`;
        return { clue: `Find the remainder when $P(x) = ${poly}$ is divided by $${div}$ (use the remainder theorem).`,
            answer: String(rem), answerDisplay: `$${rem}$`,
            worked: `Remainder $= P(${k}) = ${rem}$.` };
    }

    // factor-theorem: is (x-k) a factor?  (x-k) is a factor ⇔ P(k)=0
    const makeFactor = rng() < 0.5;
    let k = ri(rng, -3, 3) || 2, dd = d;
    if (makeFactor) {
        // adjust the constant so that P(k) = 0
        dd = d - P(k);
    }
    const Pk = a * k ** 3 + b * k ** 2 + c * k + dd;
    const poly2 = _poly(a, b, c, dd);
    const div = k < 0 ? `(x + ${-k})` : `(x - ${k})`;
    return { clue: `Using the factor theorem, is $${div}$ a factor of $P(x) = ${poly2}$? Answer Yes or No.`,
        answer: Pk === 0 ? 'Yes' : 'No', answerDisplay: Pk === 0 ? 'Yes' : 'No',
        worked: Pk === 0
            ? `$P(${k}) = 0$, so $${div}$ is a factor.`
            : `$P(${k}) = ${Pk} \\ne 0$, so $${div}$ is not a factor.` };
}

// ---- Logarithms: evaluate, log laws, solve equations ----
// ---- Exponential equations using logs (MA5-LOG-P-01) ----
// Easy: isolate the power, then write x as a logarithm with an exact value.
// Medium: b^x = N, x to 1 d.p. (N is not a power of b). Hard: a·b^x = c, x to 2 d.p.
// (2^x = 10 is always possible). Rounded answers keep their trailing zeros.
function _genExpLogs(rng, diff) {
    if (diff === 'Easy') {
        const b = rc(rng, [2, 3, 5]), x = ri(rng, 2, 4), a = rc(rng, [2, 3, 4, 5]), k = ri(rng, 1, 9);
        const N = a * b ** x + k;
        return { clue: rc(rng, [
            `Solve for $x$: $${a}\\times ${b}^{x} + ${k} = ${N}$.`,
            `Find $x$ if $${a}\\times ${b}^{x} + ${k} = ${N}$.`,
            `Solve $${a}\\times ${b}^{x} + ${k} = ${N}$, writing $x$ as a logarithm where needed.`,
            `Find the exact value of $x$ if $${a}\\times ${b}^{x} + ${k} = ${N}$.`,
            `Determine $x$, given that $${a}\\times ${b}^{x} + ${k} = ${N}$.`,
            `Solve $${a}\\times ${b}^{x} + ${k} = ${N}$ exactly, using logarithms.`,
        ]),
            answer: String(x), answerDisplay: `$x = ${x}$`,
            worked: `$${a}\\times ${b}^{x} = ${N - k}$, so $${b}^{x} = ${b ** x}$ and $x = \\log_{${b}}(${b ** x}) = ${x}$` };
    }
    if (diff === 'Medium') {
        for (;;) {
            const b = rc(rng, [2, 3, 5]), N = ri(rng, 3, 80);
            let p = 1; while (p < N) p *= b;
            if (p === N) continue;                       // a power of b is an integer answer: Easy's job
            const x = Math.log(N) / Math.log(b), s = x * 10;
            if (Math.abs(s - Math.floor(s) - 0.5) < 0.01) continue;   // avoid a rounding tie
            return { clue: rc(rng, [
                `Solve $${b}^{x} = ${N}$, giving $x$ to 1 decimal place.`,
                `Find $x$ if $${b}^{x} = ${N}$. Give your answer to 1 d.p.`,
                `Solve for $x$: $${b}^{x} = ${N}$. Round your answer to 1 decimal place.`,
                `Determine $x$, given $${b}^{x} = ${N}$, to 1 d.p.`,
                `Solve $${b}^{x} = ${N}$, correct to 1 decimal place.`,
                `Find the value of $x$ when $${b}^{x} = ${N}$, rounded to 1 decimal place.`,
            ]),
                answer: fixedHU(x, 1), answerDisplay: `$x = ${fixedHU(x, 1)}$`,
                worked: `$x = \\dfrac{\\log ${N}}{\\log ${b}} = ${fixedHU(x, 1)}$ (1 d.p.)` };
        }
    }
    // Hard: a·b^x = c with a non-integer answer to 2 d.p.
    for (;;) {
        const literal = rng() < 0.25;                    // 2^x = 10 on a quarter of the draws
        const a = literal ? 1 : rc(rng, [1, 2, 3, 5]), b = literal ? 2 : rc(rng, [2, 3, 5, 10]);
        const c = literal ? 10 : ri(rng, 2, 90);
        const x = Math.log(c / a) / Math.log(b);
        const isInt = Math.abs(x - Math.round(x)) < 1e-9;
        const s = x * 100;
        if (isInt || Math.abs(s - Math.floor(s) - 0.5) < 0.01) continue;
        const lhs = a === 1 ? `${b}^{x}` : `${a}\\times ${b}^{x}`;
        return { clue: rc(rng, [
            `Solve $${lhs} = ${c}$ for $x$, giving your answer to 2 decimal places.`,
            `Find $x$ if $${lhs} = ${c}$. Give $x$ correct to 2 d.p.`,
            `Solve $${lhs} = ${c}$, rounding $x$ to 2 decimal places.`,
        ]),
            answer: fixedHU(x, 2), answerDisplay: `$x = ${fixedHU(x, 2)}$`,
            worked: a === 1
                ? `$${b}^{x} = ${c}$, so $x = \\dfrac{\\log ${c}}{\\log ${b}} = ${fixedHU(x, 2)}$ (2 d.p.)`
                : `$${b}^{x} = \\dfrac{${c}}{${a}}$, so $x = \\dfrac{\\log\\left(\\frac{${c}}{${a}}\\right)}{\\log ${b}} = ${fixedHU(x, 2)}$ (2 d.p.)` };
    }
}

function genLogarithms(rng, diff, allowedOps) {
    const OPS = ['evaluate', 'laws', 'solve', 'exp-equations-logs'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);
    if (op === 'exp-equations-logs') return _genExpLogs(rng, diff);

    if (op === 'evaluate') {
        // Easy: nine bases x powers 2..4 x seven wordings = 189 questions (bases 2..10).
        const base = diff === 'Easy' ? rc(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10]) : rc(rng, [2, 3, 5, 10]);
        const ev = rc(rng, ['Evaluate', 'Find the value of', 'Calculate', 'Determine']);
        if (diff === 'Hard') {
            // log_b(b^m) + log_c(c^-n)  → m - n
            const c2 = rc(rng, [2, 3, 5].filter(x => x !== base));
            const m = ri(rng, 2, 4), n = ri(rng, 1, 3);
            const X2 = `\\log_{${base}}(${base ** m}) + \\log_{${c2}}\\left(\\frac{1}{${c2 ** n}}\\right)`;
            return { clue: rc(rng, [`${ev} $${X2}$.`, `Work out $${X2}$.`, `What is the value of $${X2}$?`]),
                answer: String(m - n), answerDisplay: `$${m - n}$`,
                worked: `$\\log_{${base}}(${base ** m}) = ${m}$ and $\\log_{${c2}}(${c2}^{-${n}}) = -${n}$, sum $= ${m - n}$.` };
        }
        const m = ri(rng, 2, diff === 'Easy' ? 4 : 6);
        const neg = diff !== 'Easy' && rng() < 0.4;
        if (neg) {
            return { clue: `${ev} $\\log_{${base}}\\left(\\frac{1}{${base ** m}}\\right)$.`,
                answer: String(-m), answerDisplay: `$${-m}$`,
                worked: `$\\frac{1}{${base ** m}} = ${base}^{-${m}}$, so the value is $-${m}$.` };
        }
        const X1 = `\\log_{${base}}(${base ** m})`;
        return { clue: rc(rng, [`${ev} $${X1}$.`, `What is $${X1}$?`, `Write down the value of $${X1}$.`, `Work out $${X1}$.`,
                `State the value of $${X1}$.`, `Find $${X1}$.`, `Evaluate $${X1}$ without a calculator.`]),
            answer: String(m), answerDisplay: `$${m}$`,
            worked: `$${base}^{${m}} = ${base ** m}$, so $\\log_{${base}}(${base ** m}) = ${m}$.` };
    }

    if (op === 'laws' && diff === 'Easy') {
        // one direct step: the sum law with small powers of the base
        const base = rc(rng, [2, 3, 5]);
        const i = ri(rng, 1, 2), j = ri(rng, 1, 2);
        const Ep = `\\log_{${base}}(${base ** i}) + \\log_{${base}}(${base ** j})`;
        return { clue: rc(rng, [`Evaluate $${Ep}$ using the log laws.`, `Use the log laws to evaluate $${Ep}$.`, `Find the value of $${Ep}$ using the log laws.`, `Simplify $${Ep}$ and evaluate.`,
                `Combine $${Ep}$ into one logarithm, then evaluate it.`, `Use the addition law to find the value of $${Ep}$.`]),
            answer: String(i + j), answerDisplay: `$${i + j}$`,
            worked: `$\\log_{${base}}(${base ** i} \\times ${base ** j}) = \\log_{${base}}(${base ** (i + j)}) = ${i + j}$.` };
    }
    if (op === 'laws' && diff === 'Hard') {
        const base = rc(rng, [2, 3, 5]);
        const i = ri(rng, 1, 3), j = ri(rng, 1, 3);
        if (rng() < 0.5) {
            // power law first: c·log_b(b^i) = c·i, then the sum law
            const c = rc(rng, [2, 3]);
            const Hp = `${c}\\log_{${base}}(${base ** i}) + \\log_{${base}}(${base ** j})`;
            return { clue: rc(rng, [`Evaluate $${Hp}$.`, `Use the log laws to evaluate $${Hp}$.`, `Simplify and evaluate $${Hp}$.`, `Find the value of $${Hp}$.`]),
                answer: String(c * i + j), answerDisplay: `$${c * i + j}$`,
                worked: `$${c}\\log_{${base}}(${base ** i}) = ${c}\\log_{${base}}(${base}^{${i}}) = ${c * i}$, and $\\log_{${base}}(${base ** j}) = ${j}$, so the total is $${c * i + j}$.` };
        }
        // unknown in a different place: solve for the argument of the second log
        const Hu = `\\log_{${base}}(${base ** i}) + \\log_{${base}}(x) = ${i + j}`;
        return { clue: rc(rng, [`Solve for $x$: $${Hu}$.`, `Find $x$ if $${Hu}$.`, `Given $${Hu}$, find the value of $x$.`]),
            answer: String(base ** j), answerDisplay: `$x = ${base ** j}$`,
            worked: `$${i} + \\log_{${base}}(x) = ${i + j}$, so $\\log_{${base}}(x) = ${j}$ and $x = ${base}^{${j}} = ${base ** j}$.` };
    }
    if (op === 'laws') {
        // log_b(m) + log_b(n) = log_b(mn); choose so the product is a power of b → integer
        const base = rc(rng, [2, 3, 5]);
        const i = ri(rng, 1, 3), j = ri(rng, 1, 3);
        const m = base ** i, n = base ** j;
        if (rng() < 0.5) {
            const Ep = `\\log_{${base}}(${m}) + \\log_{${base}}(${n})`;
            return { clue: rc(rng, [`Evaluate $${Ep}$ using the log laws.`, `Use the log laws to evaluate $${Ep}$.`, `Find the value of $${Ep}$ using the log laws.`, `Simplify $${Ep}$ and evaluate.`]),
                answer: String(i + j), answerDisplay: `$${i + j}$`,
                worked: `$\\log_{${base}}(${m} \\times ${n}) = \\log_{${base}}(${m * n}) = ${i + j}$.` };
        }
        const bigger = Math.max(i, j), smaller = Math.min(i, j);
        const Em = `\\log_{${base}}(${base ** bigger}) - \\log_{${base}}(${base ** smaller})`;
        return { clue: rc(rng, [`Evaluate $${Em}$ using the log laws.`, `Use the log laws to evaluate $${Em}$.`, `Find the value of $${Em}$ using the log laws.`, `Simplify $${Em}$ and evaluate.`]),
            answer: String(bigger - smaller), answerDisplay: `$${bigger - smaller}$`,
            worked: `$\\log_{${base}}\\left(\\frac{${base ** bigger}}{${base ** smaller}}\\right) = \\log_{${base}}(${base ** (bigger - smaller)}) = ${bigger - smaller}$.` };
    }

    // solve
    const base = rc(rng, [2, 3, 5]);
    if (diff === 'Hard') {
        // log_b(x) + log_b(x - k) = c  →  x(x - k) = b^c, so x and y = x - k are a factor pair of b^c with x > y ≥ 1
        const pool = [];
        for (const b of [2, 3, 5]) for (const c of [2, 3]) {
            const T = b ** c;
            for (let y = 1; y * y < T; y++) if (T % y === 0 && T / y - y <= 30) pool.push({ b, c, T, root: T / y, k: T / y - y });
        }
        const { b, c, T, root, k } = rc(rng, pool);
        const lhs = `\\log_{${b}}(x) + \\log_{${b}}(x - ${k}) = ${c}`;
        return { clue: rc(rng, [`Solve for $x$: $${lhs}$.`, `Solve $${lhs}$ for $x$.`, `Find $x$ if $${lhs}$.`, `Solve for $x$ given that $${lhs}$.`,
                `Find the value of $x$ if $${lhs}$.`, `Determine $x$, given $${lhs}$.`]),
            answer: String(root), answerDisplay: `$x = ${root}$`,
            worked: `$x(x - ${k}) = ${b}^{${c}} = ${T} \\Rightarrow x = ${root}$ (reject the negative root).` };
    }
    if (diff === 'Easy') {
        // exponential equation with a whole-number solution: b^x = b^k
        const x = ri(rng, 2, 5);
        return { clue: rc(rng, [`Solve for $x$: $${base}^x = ${base ** x}$.`, `Find $x$ if $${base}^x = ${base ** x}$.`, `Solve $${base}^x = ${base ** x}$ for $x$.`,
                `Solve the equation $${base}^x = ${base ** x}$.`, `Find the value of $x$ when $${base}^x = ${base ** x}$.`, `Determine $x$, given that $${base}^x = ${base ** x}$.`]),
            answer: String(x), answerDisplay: `$x = ${x}$`,
            worked: `$${base}^x = ${base}^{${x}} \\Rightarrow x = ${x}$.` };
    }
    // Medium: a logarithm with a linear argument, log_b(ax + c) = n → write as an exponential first
    const a = rc(rng, [1, 2, 3]), x0 = ri(rng, 1, 6), n = rc(rng, [2, 3]);
    const N = base ** n, c = N - a * x0;
    if (c === 0) return genLogarithms(rng, diff, allowedOps);
    const arg = `${a === 1 ? '' : a}x ${c < 0 ? '-' : '+'} ${Math.abs(c)}`;
    return { clue: rc(rng, [`Solve for $x$: $\\log_{${base}}(${arg}) = ${n}$.`, `Find $x$ if $\\log_{${base}}(${arg}) = ${n}$.`, `Solve $\\log_{${base}}(${arg}) = ${n}$ for $x$.`,
            `Solve the equation $\\log_{${base}}(${arg}) = ${n}$.`, `Find the value of $x$ when $\\log_{${base}}(${arg}) = ${n}$.`, `Determine $x$, given that $\\log_{${base}}(${arg}) = ${n}$.`]),
        answer: String(x0), answerDisplay: `$x = ${x0}$`,
        worked: a === 1
            ? `$${arg} = ${base}^{${n}} = ${N}$, so $x = ${x0}$.`
            : `$${arg} = ${base}^{${n}} = ${N}$, so ${a === 1 ? '' : `$${a}x = ${N - c}$, so `}$x = ${x0}$.` };
}

// ---- Functions: notation, domain/range, circles, hyperbolas ----
// ---- Inverse & composite functions (MA5-FNC-P-01), linear f and g ----
// Easy: the inverse of one step, x + b or a·x (f⁻¹ undoes it). Medium: the inverse f⁻¹(x) of
// f(x) = ax + b, or f(g(k)) for a number k (two substitutions). Hard: f(g(x)) as a linear
// expression, or solve f(g(x)) = k for x.
function _genInverseComposite(rng, diff) {
    const sg = (k) => (k < 0 ? `- ${-k}` : `+ ${k}`);
    const nz = (lo, hi) => { let v = 0; while (v === 0) v = ri(rng, lo, hi); return v; };
    const lin = (a, b) => polyStr([[a, 'x'], [b, '']]);
    if (diff === 'Easy') {
        const shift = rng() < 0.5, b = nz(-9, 9), a = ri(rng, 2, 9);
        const F = shift ? `x ${sg(b)}` : `${a}x`;
        return { clue: rc(rng, [
            `If $f(x) = ${F}$, find $f^{-1}(x)$.`,
            `Find $f^{-1}(x)$ when $f(x) = ${F}$.`,
            `Write down $f^{-1}(x)$ for $f(x) = ${F}$.`,
            `Let $f(x) = ${F}$. Find the inverse function $f^{-1}(x)$.`,
            `The function $f(x) = ${F}$ has an inverse $f^{-1}$. Find $f^{-1}(x)$.`,
            `Find the inverse of $f(x) = ${F}$.`,
        ]),
            answer: shift ? `x ${sg(-b)}` : `x/${a}`,
            answerDisplay: shift ? `$f^{-1}(x) = x ${sg(-b)}$` : `$f^{-1}(x) = \\dfrac{x}{${a}}$`,
            worked: shift ? `Let $y = x ${sg(b)}$, so $x = y ${sg(-b)}$, giving $f^{-1}(x) = x ${sg(-b)}$`
                          : `Let $y = ${a}x$, so $x = \\dfrac{y}{${a}}$, giving $f^{-1}(x) = \\dfrac{x}{${a}}$` };
    }
    if (diff === 'Medium' && rng() < 0.5) {
        const a = ri(rng, 1, 4), b = nz(-5, 5), c = ri(rng, 1, 4), d = nz(-5, 5), k = ri(rng, -3, 3);
        const F = lin(a, b), G = lin(c, d), gk = c * k + d, val = a * gk + b;
        return { clue: rc(rng, [
            `If $f(x) = ${F}$ and $g(x) = ${G}$, find $f(g(${k}))$.`,
            `Given $f(x) = ${F}$ and $g(x) = ${G}$, evaluate $f(g(${k}))$.`,
            `Let $f(x) = ${F}$ and $g(x) = ${G}$. Find $f(g(${k}))$.`,
        ]),
            answer: String(val), answerDisplay: `$${val}$`,
            worked: `$g(${k}) = ${gk}$, so $f(${gk}) = ${a}\\times(${gk}) ${sg(b)} = ${val}$` };
    }
    if (diff === 'Medium') {
        const a = rc(rng, [2, 3, 4, 5, 6]), b = nz(-9, 9), F = lin(a, b);
        return { clue: rc(rng, [
            `If $f(x) = ${F}$, find the inverse function $f^{-1}(x)$.`,
            `Find $f^{-1}(x)$ when $f(x) = ${F}$.`,
            `Write down $f^{-1}(x)$ for $f(x) = ${F}$.`,
            `The function $f(x) = ${F}$ has an inverse $f^{-1}$. Find $f^{-1}(x)$.`,
        ]),
            answer: `(x ${sg(-b)})/${a}`, answerDisplay: `$f^{-1}(x) = \\dfrac{x ${sg(-b)}}{${a}}$`,
            worked: `Let $y = ${F}$. Swap to $x = ${a}y ${sg(b)}$, so $y = \\dfrac{x ${sg(-b)}}{${a}}$` };
    }
    const a = ri(rng, 1, 4), b = nz(-6, 6), c = ri(rng, 1, 4), d = nz(-6, 6);
    const F = lin(a, b), G = lin(c, d), K = a * d + b;
    if (rng() < 0.5) {
        const ans = polyStr([[a * c, 'x'], [K, '']]);
        return { clue: rc(rng, [
            `If $f(x) = ${F}$ and $g(x) = ${G}$, find $f(g(x))$ in simplest form.`,
            `Given $f(x) = ${F}$ and $g(x) = ${G}$, write $f(g(x))$ as a linear expression.`,
            `Simplify $f(g(x))$ when $f(x) = ${F}$ and $g(x) = ${G}$.`,
        ]),
            answer: ans, answerDisplay: `$${ans}$`,
            worked: `$f(g(x)) = ${a}(${G}) ${sg(b)} = ${ans}$` };
    }
    // solve f(g(x)) = k for an integer x
    const x0 = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), kk = a * (c * x0 + d) + b;
    return { clue: rc(rng, [
        `If $f(x) = ${F}$ and $g(x) = ${G}$, solve $f(g(x)) = ${kk}$.`,
        `Given $f(x) = ${F}$ and $g(x) = ${G}$, find $x$ if $f(g(x)) = ${kk}$.`,
    ]),
        answer: String(x0), answerDisplay: `$x = ${x0}$`,
        // A zero constant is left out ("8x = -16", not "8x + 0 = -16").
        worked: `$${a * c}x${K === 0 ? '' : ` ${sg(K)}`} = ${kk}$, so ${a * c === 1 || K === 0 ? '' : `$${a * c}x = ${kk - K}$, so `}$x = ${x0}$` };
}

function genFunctions(rng, diff, allowedOps) {
    const OPS = ['evaluate', 'inverse-composite', 'domain-range', 'circle', 'hyperbola'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);
    // A zero shift is no term at all: "x", never "x + 0".
    const sgn = (k) => k === 0 ? '' : k < 0 ? `- ${-k}` : `+ ${k}`;
    if (op === 'inverse-composite') return _genInverseComposite(rng, diff);

    if (op === 'evaluate' && diff === 'Easy') {
        // one direct step: substitute into a linear rule
        const a = ri(rng, 1, 4), b = rc(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]), k = ri(rng, -3, 3);
        const val = a * k + b, L = polyStr([[a, 'x'], [b, '']]);
        return { clue: rc(rng, [`If $f(x) = ${L}$, evaluate $f(${k})$.`, `Given $f(x) = ${L}$, find $f(${k})$.`,
                `Let $f(x) = ${L}$. Evaluate $f(${k})$.`, `Find $f(${k})$ when $f(x) = ${L}$.`]),
            answer: String(val), answerDisplay: `$${val}$`,
            worked: `$f(${k}) = ${a}(${k}) ${b < 0 ? '-' : '+'} ${Math.abs(b)} = ${val}$.` };
    }
    if (op === 'evaluate' && diff === 'Hard') {
        // composition f(g(k)) with g(x) = x²: square k, then substitute the result into a
        // quadratic f (a different skill from evaluating one quadratic at k)
        const a = rc(rng, [1, 2]), b = ri(rng, -3, 3), c = ri(rng, -3, 3), k = rc(rng, [-3, -2, -1, 1, 2, 3]);
        const Lf = polyStr([[a, 'x^2'], [b, 'x'], [c, '']]), G = k * k;
        const val = a * G * G + b * G + c;
        return { clue: rc(rng, [`If $f(x) = ${Lf}$ and $g(x) = x^2$, evaluate $f(g(${k}))$.`, `Given $f(x) = ${Lf}$ and $g(x) = x^2$, find $f(g(${k}))$.`]),
            answer: String(val), answerDisplay: `$${val}$`,
            worked: `$g(${k}) = ${G}$, so $f(${G}) = ${a}(${G})^2${b === 0 ? '' : ` ${b < 0 ? '-' : '+'} ${Math.abs(b)}(${G})`}${c === 0 ? '' : ` ${c < 0 ? '-' : '+'} ${Math.abs(c)}`} = ${val}$.` };
    }
    if (op === 'evaluate') {
        const a = ri(rng, 1, 3), b = ri(rng, -4, 4), c = ri(rng, -5, 5);
        const k = ri(rng, -3, 3);
        const val = a * k * k + b * k + c;
        return { clue: `If $f(x) = ${polyStr([[a, 'x^2'], [b, 'x'], [c, '']])}$, evaluate $f(${k})$.`,
            answer: String(val), answerDisplay: `$${val}$`,
            worked: `$f(${k}) = ${polyStr([[a, `(${k})^2`], [b, `(${k})`], [c, '']])} = ${val}$.` };
    }

    if (op === 'domain-range' && diff === 'Easy') {
        // one direct step: the denominator cannot be zero. h = ±1..15 (30 values) x eight
        // wordings = 240 questions. (Range and root forms would clash with the Hard shapes.)
        const h = ri(rng, 1, 15) * (rng() < 0.5 ? -1 : 1);
        return { clue: rc(rng, [`State the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`, `What is the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$?`,
                `Find the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`, `Write the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`,
                `Give the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`, `State the set of allowed $x$-values for $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`,
                `Determine the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`, `Identify the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`]),
            answer: `x≠${h}`, answerDisplay: `$x \\ne ${h}$`,
            worked: `The denominator is zero at $x = ${h}$, so $x \\ne ${h}$.` };
    }
    if (op === 'domain-range' && diff === 'Hard') {
        // an extra step: a vertical shift changes the range, or a root or a root in a
        // denominator restricts the domain
        const h = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), k = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), A = ri(rng, 1, 4);
        const sel = ri(rng, 0, 3);
        if (sel === 0) return { clue: `State the {{concept:range}} of $f(x) = \\dfrac{${A}}{x ${sgn(-h)}} ${sgn(k)}$.`,
            answer: `y≠${k}`, answerDisplay: `$y \\ne ${k}$`,
            worked: `The horizontal asymptote is $y = ${k}$ and the graph never reaches it, so $y \\ne ${k}$.` };
        if (sel === 1) return { clue: `State the {{concept:range}} of $f(x) = \\sqrt{x ${sgn(-h)}} ${sgn(k)}$.`,
            answer: `y≥${k}`, answerDisplay: `$y \\ge ${k}$`,
            worked: `The root is never negative, so the least value is $${k}$ (at $x = ${h}$): $y \\ge ${k}$.` };
        if (sel === 2) return { clue: `State the {{concept:domain}} of $f(x) = \\sqrt{x ${sgn(-h)}}$.`,
            answer: `x≥${h}`, answerDisplay: `$x \\ge ${h}$`,
            worked: `The expression under the root must be non-negative: $x ${sgn(-h)} \\ge 0$, so $x \\ge ${h}$.` };
        return { clue: `State the {{concept:domain}} of $f(x) = \\dfrac{1}{\\sqrt{x ${sgn(-h)}}}$.`,
            answer: `x>${h}`, answerDisplay: `$x > ${h}$`,
            worked: `The root is in the denominator, so it must be positive: $x ${sgn(-h)} > 0$, so $x > ${h}$.` };
    }
    if (op === 'domain-range') {
        const a = ri(rng, 2, 6);
        if (rng() < 0.5) {
            // y = √(a² − x²): domain −a ≤ x ≤ a, range 0 ≤ y ≤ a
            const wantRange = rng() < 0.5;
            const lead = wantRange
                ? rc(rng, ['State the {{concept:data range}} of', 'What is the {{concept:data range}} of', 'Find the {{concept:data range}} of'])
                : rc(rng, ['State the {{concept:domain}} of', 'What is the {{concept:domain}} of', 'Find the {{concept:domain}} of']);
            return { clue: `${lead} $f(x) = \\sqrt{${a * a} - x^2}$${lead.startsWith('What') ? '?' : '.'}`,
                answer: wantRange ? `0<=y<=${a}` : `-${a}<=x<=${a}`,
                answerDisplay: wantRange ? `$0 \\le y \\le ${a}$` : `$-${a} \\le x \\le ${a}$`,
                worked: wantRange ? `The semicircle reaches from $0$ up to $${a}$.` : `Need $${a * a} - x^2 \\ge 0 \\Rightarrow -${a} \\le x \\le ${a}$.`,
                diagram: { type: 'semicircle', a } };
        }
        // y = 1/(x − h): domain x ≠ h, range y ≠ 0
        const h = ri(rng, -4, 4);
        return { clue: rc(rng, [`State the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`, `What is the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$?`,
                `Find the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`]),
            answer: `x≠${h}`, answerDisplay: `$x \\ne ${h}$`,
            worked: `The denominator is zero at $x = ${h}$, so $x \\ne ${h}$.`,
            diagram: { type: 'hyperbola', a: 1, h, k: 0 } };
    }

    if (op === 'circle' && diff === 'Easy') {
        // one direct step: read the centre, or take the root of r², from (x−h)²+(y−k)²=r²
        const h = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), k = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), r = ri(rng, 2, 6);
        const eq = `(x ${sgn(-h)})^2 + (y ${sgn(-k)})^2 = ${r * r}`;
        if (rng() < 0.5) {
            return { clue: rc(rng, [`State the {{concept:centre}} of the circle $${eq}$.`, `Write down the centre of the circle $${eq}$.`]),
                answer: `(${h},${k})`, answerDisplay: `$(${h}, ${k})$`,
                worked: `The equation is $(x - h)^2 + (y - k)^2 = r^2$, so the centre is $(${h}, ${k})$.` };
        }
        return { clue: rc(rng, [`Find the {{concept:radius}} of the circle $${eq}$.`, `What is the radius of the circle $${eq}$?`]),
            answer: String(r), answerDisplay: `$${r}$`,
            worked: `$r^2 = ${r * r}$, so $r = \\sqrt{${r * r}} = ${r}$.` };
    }
    if (op === 'circle' && diff === 'Hard') {
        // an extra step: the constant F from centre and radius, or r² from a point on the circle
        const h = ri(rng, -4, 4), k = ri(rng, -4, 4);
        if (rng() < 0.5) {
            const r = ri(rng, 2, 6), F = h * h + k * k - r * r;
            return { clue: rc(rng, [`A circle has centre $(${h}, ${k})$ and radius $${r}$. Its equation is $x^2 + y^2 + Dx + Ey + F = 0$. Find $F$.`,
                    `The circle with centre $(${h}, ${k})$ and radius $${r}$ is written as $x^2 + y^2 + Dx + Ey + F = 0$. Find the value of $F$.`]),
                answer: String(F), answerDisplay: `$${F}$`,
                worked: `$F = h^2 + k^2 - r^2 = (${h})^2 + (${k})^2 - ${r * r} = ${F}$.` };
        }
        const dx = rc(rng, [-3, -2, -1, 1, 2, 3]), dy = ri(rng, -3, 3);
        const px = h + dx, py = k + dy, R2 = dx * dx + dy * dy;
        return { clue: rc(rng, [`A circle has centre $(${h}, ${k})$ and passes through $(${px}, ${py})$. Find $r^2$.`,
                `The circle with centre $(${h}, ${k})$ passes through the point $(${px}, ${py})$. What is the value of $r^2$?`]),
            answer: String(R2), answerDisplay: `$${R2}$`,
            // A zero difference is left out of the working ("(1 - (1))^2" and "+ 0" are not written).
            worked: `$r^2 = ${[[px, h, dx], [py, k, dy]].filter(([, , d]) => d !== 0).map(([p0, c0]) => `(${p0}${c0 === 0 ? '' : ` - (${c0})`})^2`).join(' + ')} = ${[dx * dx, dy * dy].filter(v => v !== 0).join(' + ')} = ${R2}$.` };
    }
    if (op === 'circle') {
        // (x−h)² + (y−k)² = r² ⇒ x²+y²+Dx+Ey+F=0
        const h = ri(rng, -4, 4), k = ri(rng, -4, 4), r = ri(rng, 2, 6);
        const D = -2 * h, E = -2 * k, F = h * h + k * k - r * r;
        const eqn = `${polyStr([[1, 'x^2'], [1, 'y^2'], [D, 'x'], [E, 'y'], [F, '']])} = 0`;
        const diagram = { type: 'coord-circle', h, k, r };
        // The clue asks for completing the square, so the working does it: each
        // (x² + Dx) becomes (x - h)² - h², and the constant moves across to r².
        // A zero centre coordinate is left out ("x^2", not "(x - 0)^2").
        const sqX = h === 0 ? 'x^2' : `(x ${h < 0 ? '+' : '-'} ${Math.abs(h)})^2`;
        const sqY = k === 0 ? 'y^2' : `(y ${k < 0 ? '+' : '-'} ${Math.abs(k)})^2`;
        const sq = `${sqX} + ${sqY} = ${r * r}`;
        if (rng() < 0.5) {
            return { clue: `Find the {{concept:centre}} of the circle $${eqn}$ (complete the square).`,
                answer: `(${h},${k})`, answerDisplay: `$(${h}, ${k})$`,
                worked: `Complete the square: $${sq}$, so the centre is $(${h}, ${k})$.`, diagram };
        }
        return { clue: `Find the {{concept:radius}} of the circle $${eqn}$ (complete the square).`,
            answer: String(r), answerDisplay: `$${r}$`,
            worked: `Complete the square: $${sq}$, so $r = \\sqrt{${r * r}} = ${r}$.`, diagram };
    }

    if (op === 'hyperbola' && diff === 'Easy') {
        // one direct step: the vertical asymptote is where the denominator is zero
        const a = ri(rng, 1, 4), h = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
        return { clue: rc(rng, [`State the {{concept:vertical asymptote}} of $y = \\dfrac{${a}}{x ${sgn(-h)}}$.`,
                `What is the equation of the vertical asymptote of $y = \\dfrac{${a}}{x ${sgn(-h)}}$?`,
                `Find the {{concept:vertical asymptote}} of $y = \\dfrac{${a}}{x ${sgn(-h)}}$.`]),
            answer: `x=${h}`, answerDisplay: `$x = ${h}$`,
            worked: `The denominator is zero at $x = ${h}$, so the vertical asymptote is $x = ${h}$.` };
    }
    if (op === 'hyperbola' && diff === 'Hard') {
        // reverse: a point on the curve fixes the unknown a (substitute, then solve)
        const d = rc(rng, [-3, -2, -1, 1, 2, 3]), q = ri(rng, 1, 4);
        const h = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), k = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
        const a = d * q, x0 = h + d, y0 = q + k;
        const body = `\\dfrac{a}{x ${sgn(-h)}} ${sgn(k)}`, pt = `(${x0}, ${y0})`;
        return { clue: rc(rng, [`The curve $y = ${body}$ passes through $${pt}$. Find $a$.`,
                `Find $a$ if $y = ${body}$ passes through $${pt}$.`,
                `The point $${pt}$ lies on $y = ${body}$. Find the value of $a$.`,
                `Given that $y = ${body}$ passes through $${pt}$, find $a$.`]),
            answer: String(a), answerDisplay: `$a = ${a}$`,
            worked: `Substitute $(${x0}, ${y0})$: $${y0} ${sgn(-k)} = \\dfrac{a}{${d}}$, so $a = ${q} \\times (${d}) = ${a}$.` };
    }
    // hyperbola y = a/(x − h) + k: asymptotes x = h, y = k
    const a = ri(rng, 1, 6), h = ri(rng, -4, 4), k = ri(rng, -4, 4);
    const wantV = rng() < 0.5;
    // A zero shift is left out ("y = 6/(x - 2)", not "+ 0"), and so is a zero h ("1/x").
    const denom = h === 0 ? 'x' : `x ${sgn(-h)}`;
    const body = `\\dfrac{${a}}{${denom}}${k === 0 ? '' : ` ${sgn(k)}`}`;
    return { clue: `State the {{concept:${wantV ? 'vertical' : 'horizontal'} asymptote}} of $y = ${body}$.`,
        answer: wantV ? `x=${h}` : `y=${k}`,
        answerDisplay: wantV ? `$x = ${h}$` : `$y = ${k}$`,
        worked: wantV ? `Vertical asymptote where the denominator is zero: $x = ${h}$.` : `Horizontal asymptote at the vertical shift: $y = ${k}$.`,
        diagram: { type: 'hyperbola', a, h, k } };
}

const GENERATORS = {
    'Integers':                 genIntegers,
    'Decimals':                 genDecimals,
    'Rounding':                 genRounding,
    'Fractions':                genFractions,
    'Percentages':              genPercentages,
    'Algebra':                  genAlgebra,
    'Geometry':                 genGeometry,
    'Statistics':               genStatistics,
    'Financial Maths':          genFinancial,
    'Trigonometry':             genTrigonometry,
    'Non-linear Relationships': genNonLinear,
    'Probability':              genProbability,
    'Ratios & Rates':           genRatiosRates,
    // 2022-syllabus focus areas (additive — see comment near SUB_OPS)
    'Indices':                          genIndices,
    'Algebraic Indices':                genAlgebraicIndices,
    'Equations':                        genEquations,
    'Linear Relationships':             genLinear,
    'Properties of Geometrical Figures': genProperties,
    'Variation & Rates of Change':      genVariation,
    // Measurement & Space focus areas (NESA structure). Area / Pythagoras
    // reuse the geometry engine; Length / Volume / Time are standalone.
    'Length':                           genLength,
    'Area':                             genArea,
    'Volume':                           genVolume,
    'Time':                             genTime,
    "Pythagoras' Theorem":              genPythagoras,
    // Statistics & Probability focus areas
    'Data Classification and Visualisation': genDataViz,
    // Stage 5 Path new topics
    'Networks':                 genNetworks,
    'Polynomials':              genPolynomials,
    'Logarithms':               genLogarithms,
    'Functions':                genFunctions,
};

// Map generator sub-topic → clue bank topic field
const TOPIC_MAP = {
    'Integers':                 'Number',
    'Decimals':                 'Number',
    'Rounding':                 'Number',
    'Fractions':                'Number',
    'Percentages':              'Number',
    'Algebra':                  'Algebra',
    'Geometry':                 'Geometry',
    'Statistics':               'Statistics',
    'Financial Maths':          'Financial Maths',
    'Trigonometry':             'Trigonometry',
    'Non-linear Relationships': 'Algebra',
    'Probability':              'Probability',
    'Ratios & Rates':           'Number',
    'Indices':                          'Algebra',
    'Algebraic Indices':                'Algebra',
    'Equations':                        'Algebra',
    'Linear Relationships':             'Algebra',
    'Properties of Geometrical Figures': 'Geometry',
    'Variation & Rates of Change':      'Algebra',
    'Length':                           'Geometry',
    'Area':                             'Geometry',
    'Volume':                           'Geometry',
    'Time':                             'Geometry',
    "Pythagoras' Theorem":              'Geometry',
    'Data Classification and Visualisation': 'Statistics',
    'Networks':                 'Algebra',
    'Polynomials':              'Algebra',
    'Logarithms':               'Algebra',
    'Functions':                'Algebra',
};


const ALL_SUBTOPICS = Object.keys(GENERATORS);

// Re-exported so callers keep importing it from here.
export { questionFamily };

/**
 * Generate maths questions.
 * @param {object} opts
 * @param {string}  opts.subTopic    - 'All' | any key of GENERATORS
 * @param {string}  opts.difficulty  - 'All' | 'Easy' | 'Medium' | 'Hard'
 * @param {number}  opts.count       - number of questions to generate
 * @param {number}  [opts.seed]      - optional seed (uses Date.now() if omitted)
 * @param {object}  [opts.subOpsFilter] - { topic: [allowedOpKeys] } or null for all
 * @param {string}  [opts.stage]     - 'Stage 4' | 'Stage 5' (default 'Stage 4')
 * @param {boolean} [opts.includePath] - include Stage 5 Path ops (default false)
 * @returns {Array} clue bank items
 */
export function generateMathsQuestions({ subTopic = 'All', subTopics = null, subOpsFilter = null, difficulty = 'All', count = 10, seed, showFormulas, stage = 'Stage 4', includePath = false, avoidKeys = null, avoidShapes = null, avoidFamilies = null } = {}) {
    const rng = mulberry32(seed != null ? seed : Date.now());
    resetFresh();   // context variety is per worksheet

    // subTopics array takes priority over subTopic string
    let subtopics;
    if (subTopics && subTopics.length > 0) {
        subtopics = subTopics.filter(t => GENERATORS[t]);
        if (subtopics.length === 0) subtopics = ALL_SUBTOPICS;
    } else {
        subtopics = subTopic === 'All' ? ALL_SUBTOPICS : [subTopic];
    }

    // Filter to topics that have at least one op available for the current stage.
    // Stage 4 review ops (Stage 5 only) count only when named in subOpsFilter.
    subtopics = subtopics.filter(t => {
        const ops = SUB_OPS[t];
        if (!ops) return false;
        const named = subOpsFilter?.[t] || [];
        return ops.some(op => isSubOpAllowed(op, stage, includePath, named.includes(op.key)));
    });

    const diffs = difficulty === 'All' ? ['Easy', 'Medium', 'Hard'] : [difficulty];

    // Build a balanced topic plan: cycle through shuffled topics so every
    // topic appears roughly equally — avoids 4× rounding with 0× algebra.
    function shuffled(arr) {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }
    const topicPlan = [];
    if (subtopics.length === 0) return Object.assign([], { _shapes: [], _keys: [], _families: [] });
    while (topicPlan.length < count) topicPlan.push(...shuffled(subtopics));

    const results = [];
    const seenClues = new Set();
    // Maths key + answer of each accepted question on this page. `avoidKeys` holds
    // the keys already printed elsewhere in the same export (other sets). That is a
    // preference, not a rule: a candidate that only collides with it is held in
    // `reserve` and used at the end if the pool runs short, so a small pool still
    // fills its page. A blank page is worse than a repeat across sets.
    const seenRepeatKeys = new Set();
    const batchKeys = new Set(avoidKeys || []);
    const reserve = [];
    // Variety floor (engine/variety.js): one question per template while the strict pass
    // lasts, then up to MAX_SAME_SHAPE per template so a small pool still fills its page.
    const variety = createVarietyGuard({ avoidShapes, avoidFamilies });
    const acceptedKeys = [];
    let attempts = 0;
    let planIdx = 0;
    const maxAttempts = count * 20;
    const strictUntil = count * 6;

    // Adds a candidate unless it repeats a question or a template already on this page.
    const acceptCandidate = ({ q, st, diff, pickedKey, ans, displayStr, rk }) => {
        if (seenClues.has(q.clue)) return false;
        if (rk != null && seenRepeatKeys.has(rk)) return false;
        if (!variety.admit(q.clue, pickedKey, attempts <= strictUntil)) return false;

        seenClues.add(q.clue);
        if (rk != null) { seenRepeatKeys.add(rk); acceptedKeys.push(rk); }
        results.push({
            id: 'gen_' + results.length + '_' + (seed || Date.now()),
            topic: st,                          // the topic the user selected (SUB_OPS key)
            category: TOPIC_MAP[st] || 'Number', // colour group for the sheet's topic pill
            difficulty: diff,
            clue: q.clue || '',
            answer: ans,
            answerDisplay: displayStr,
            notes: st,
            subOp: pickedKey,
            diagram: q.diagram || null,
            worked: q.worked || null,
            unit: q.unit || null,
            ...noWorkingField(q),
        });
        return true;
    };

    while (results.length < count && attempts < maxAttempts) {
        attempts++;
        // Advance planIdx on every attempt so a failing topic doesn't block the whole run
        const st = topicPlan[planIdx % topicPlan.length];
        planIdx++;
        const diff = rc(rng, diffs);
        const gen = GENERATORS[st];
        if (!gen) continue;

        // Compute stage-allowed keys for this topic. A Stage 4 review op is
        // allowed only when the caller names it in subOpsFilter.
        const userFilter = subOpsFilter?.[st] || null;
        const stageAllowedKeys = (SUB_OPS[st] || [])
            .filter(op => isSubOpAllowed(op, stage, includePath, !!userFilter?.includes(op.key)))
            .map(op => op.key);

        // Intersect with user's sub-op filter if present.
        // Always pass an explicit list (never null) so wrappers don't
        // mis-detect "no filter" as "S4-only" for Stage 5 topics.
        const allowedOps = userFilter
            ? userFilter.filter(k => stageAllowedKeys.includes(k))
            : stageAllowedKeys;
        if (allowedOps.length === 0) continue;

        let q = null;
        let pickedKey = null;
        try {
            // Pick one allowed op first, uniformly and in canonical (teaching)
            // order, so every ticked op gets a fair share of the page whatever
            // the generator's internal weighting, and tick order never changes
            // a seed's output. Then:
            // - exam-style variants (generators/exam/): an exclusive op (one the
            //   topic's own generator does not know) always routes to its exam
            //   generator; an extra variant of an existing op does so
            //   EXAM_SHARE of the time;
            // - otherwise the topic's own generator makes a question for that op;
            // - if it has nothing at this difficulty, the exam variant gets a
            //   second chance, so a difficulty only the exam module covers
            //   still fills the page.
            const key = rc(rng, stageAllowedKeys.filter(k => allowedOps.includes(k)));
            pickedKey = key;
            const entry = EXAM_OPS[st]?.[key] || null;
            let examTried = false;
            if (entry && (entry.exclusive || rng() < EXAM_SHARE)) { examTried = true; q = entry.fn(rng, diff, { stage }); }
            if (!q && !entry?.exclusive) q = gen(rng, diff, [key], { showFormulas, stage, includePath });
            if (!q && entry && !examTried) q = entry.fn(rng, diff, { stage });
        } catch (e) { console.error(e); continue; }
        if (!q) continue;
        // Rounding note, formula hint, tidy maths, punctuation, units (engine/postprocess.js).
        let ans, displayStr;
        ({ q, ans, displayStr } = finishQuestion(q, st, pickedKey, diff, showFormulas));
        if (!isPrintableAnswer(ans, displayStr)) continue;

        if (seenClues.has(q.clue)) continue;

        // Same maths and same answer as a question already on the page (e.g.
        // "Evaluate $5^0$" and "Find the value of $5^0$"): redraw. Bounded by
        // maxAttempts, so a small pool yields a shorter page instead of looping.
        const rk = repeatKey({ clue: q.clue, answer: ans, answerDisplay: displayStr, diagram: q.diagram });
        const cand = { q, st, diff, pickedKey, ans, displayStr, rk };
        // Printed elsewhere in the export: hold it back while fresh questions last.
        if (rk != null && batchKeys.has(rk) && !seenRepeatKeys.has(rk)) { reserve.push(cand); continue; }
        acceptCandidate(cand);
    }

    // The export's pool ran short: fill the page with held-back repeats (never twice on this page).
    for (const cand of reserve) {
        if (results.length >= count) break;
        acceptCandidate(cand);
    }

    results._requested = count;
    // The shapes and repeat keys this band used, so the next band of the set can avoid them.
    results._shapes = variety.shapes;
    results._keys = acceptedKeys;
    results._families = variety.families;
    results._failCount = count - results.length;
    return results;
}

/**
 * Carries a generator's `noWorking: true` flag onto the dispatcher's question
 * record. The field is spread in only when set, so other records are unchanged.
 * noWorking means the question needs no working area (PDF and preview).
 */
export function noWorkingField(q) {
    return q && q.noWorking ? { noWorking: true } : {};
}

export { ALL_SUBTOPICS };

/**
 * The three difficulty bands of one worksheet, built in turn. A later band avoids the maths
 * (repeat keys) and the clue templates (shapes) of the earlier bands, so no template repeats
 * across Easy, Medium and Hard. The preview and the PDF both build sets this way.
 */
export function generateSetBands({ count, seed, avoidKeys = null, ...opts }) {
    const gen = (difficulty, s, keys, shapes, families) =>
        generateMathsQuestions({ ...opts, difficulty, count, seed: s, avoidKeys: keys, avoidShapes: shapes, avoidFamilies: families });
    const easy = gen('Easy', seed, avoidKeys, null, null);
    const keysSoFar = [...(avoidKeys || []), ...easy._keys];
    const medium = gen('Medium', seed + 1, keysSoFar, easy._shapes, easy._families);
    const hard = gen('Hard', seed + 2, [...keysSoFar, ...medium._keys], [...easy._shapes, ...medium._shapes],
        [...easy._families, ...medium._families]);
    return { easy, medium, hard };
}
