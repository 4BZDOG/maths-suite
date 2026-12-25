// =============================================================
// test/topics/ratios.test.mjs — Ratios & Rates verifiers.
//
// Speed = distance / time; distance = speed × time; time = distance / speed.
// Simplify ratio: divide both terms by gcd. Equivalent ratios: cross-multiply.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, DIFFS, approxEqual } from '../_helpers.mjs';

function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }

test('Ratios & Rates: unit-conversion ratio simplifies the same-unit amounts', () => {
    // Convert both quantities to the smaller unit, then simplify, and confirm it
    // equals the stated answer. Covers length, mass, volume, time and money.
    // Each unit expressed in the smallest unit of its family (mm / g / mL / s / c).
    const UNIT = {
        mm: 1, cm: 10, m: 1000, km: 1000000,
        g: 1, kg: 1000, t: 1000000,
        mL: 1, L: 1000,
        s: 1, min: 60, h: 3600,
        c: 1, $: 100,
    };
    const toBase = (val, unit) => val * UNIT[unit];
    let checked = 0;
    for (const difficulty of DIFFS) {
        for (let seed = 1; seed <= 200; seed++) {
            const qs = gen({
                topic: 'Ratios & Rates', difficulty, count: 8, seed,
                subOpsFilter: { 'Ratios & Rates': ['unit-ratio'] },
            });
            for (const q of qs) {
                // Parse "<a><unitA> : <b><unitB>" from the clue (money is "$<a>").
                const m = q.clue.match(/\$(?:\\\$)?(\d+)(?:\\text\{ (\w+)\})? : (?:\\\$)?(\d+)(?:\\text\{ (\w+)\})?\$/);
                if (!m) continue;
                const ua = m[2] || '$', ub = m[4] || '$';
                const A = toBase(Number(m[1]), ua), B = toBase(Number(m[3]), ub);
                const g = gcd(A, B);
                const expected = `${A / g} : ${B / g}`;
                assert.equal(q.answer, expected,
                    `${difficulty}/seed${seed}: "${q.clue}" → "${q.answer}" (expected ${expected})`);
                checked++;
            }
        }
    }
    assert.ok(checked > 40, `only ${checked} unit-ratio questions verified`);
});

test('Ratios & Rates: scale-drawing answer = drawn-cm × (real-per-cm)', () => {
    let checked = 0;
    for (let seed = 1; seed <= 200; seed++) {
        const qs = gen({
            topic: 'Ratios & Rates', difficulty: 'Medium', count: 8, seed,
            subOpsFilter: { 'Ratios & Rates': ['unit-rate'] },
        });
        for (const q of qs) {
            const m = q.clue.match(/\$?1\$?\s*cm\s*(?:\$?\s*=\s*\$?\s*|represents\s*\$?)(\d+)\$?\s*m.*?\$?(\d+)\$?\s*cm/i);
            if (!m) continue;
            const per = +m[1], drawn = +m[2];
            assert.equal(Number(q.answer), per * drawn,
                `seed${seed}: scale 1 cm = ${per} m × ${drawn} cm → "${q.answer}" (expected ${per * drawn})`);
            checked++;
        }
    }
    assert.ok(checked > 5, `only ${checked} scale-drawing questions verified`);
});

test('Ratios & Rates: km/h → m/s conversion (÷ 3.6)', () => {
    let checked = 0;
    for (let seed = 1; seed <= 200; seed++) {
        const qs = gen({
            topic: 'Ratios & Rates', difficulty: 'Medium', count: 8, seed,
            subOpsFilter: { 'Ratios & Rates': ['speed'] },
        });
        for (const q of qs) {
            // "Given that $1$ km/h = 1/3.6 m/s, convert …": read the speed being converted, not the given rate.
            const m = q.clue.replace(/\$1\$ km\/h \$= \\frac\{1\}\{3\.6\}\$ m\/s/, '').match(/\$(\d+)\$\s*km\/h.*\bm\/s\b/);
            if (!m) continue;
            const kmh = +m[1];
            assert.ok(Math.abs(Number(q.answer) - kmh / 3.6) < 1e-9,
                `seed${seed}: ${kmh} km/h → "${q.answer}" m/s (expected ${kmh / 3.6})`);
            checked++;
        }
    }
    assert.ok(checked > 5, `only ${checked} km/h→m/s conversions verified`);
});

test('Ratios & Rates: three-part ratio split sums to the total', () => {
    let checked = 0;
    for (const diff of ['Medium', 'Hard']) {
        for (let seed = 1; seed <= 200; seed++) {
            const qs = gen({
                topic: 'Ratios & Rates', difficulty: diff, count: 8, seed,
                subOpsFilter: { 'Ratios & Rates': ['divide-ratio'] },
            });
            for (const q of qs) {
                // Three-part answer is the amounts "A, B and C" (vs two-part "A and B")
                const parts = q.answer.split(/, | and /).map(s => Number(s.trim()));
                if (parts.length !== 3 || parts.some(p => !Number.isFinite(p))) continue;
                // Stated total in clue: "Share $T$ <unit>"
                const tm = q.clue.match(/\$(\d+)\$\s+\w+/);
                if (!tm) continue;
                const total = +tm[1];
                assert.equal(parts.reduce((a, b) => a + b, 0), total,
                    `${diff}/seed${seed}: ${q.answer} sum ≠ ${total} | "${q.clue}"`);
                checked++;
            }
        }
    }
    assert.ok(checked > 5, `only ${checked} three-part ratio splits verified`);
});

test('Ratios & Rates (Hard): combined-speed separation = (sum or diff) × time', () => {
    let checked = 0;
    for (let seed = 1; seed <= 250; seed++) {
        const qs = gen({
            topic: 'Ratios & Rates', difficulty: 'Hard', count: 8, seed,
            subOpsFilter: { 'Ratios & Rates': ['speed'] },
        });
        for (const q of qs) {
            const c = q.clue;
            if (!/opposite directions|same direction/i.test(c)) continue;
            const speeds = [...c.matchAll(/\$(\d+)\$\s*km\/h/g)].map(m => +m[1]);
            const tm = c.match(/\$(\d+)\$\s*hours/);
            if (speeds.length < 2 || !tm) continue;
            const [s1, s2] = speeds, t = +tm[1];
            const exp = /opposite directions/i.test(c) ? (s1 + s2) * t : Math.abs(s1 - s2) * t;
            assert.equal(Number(q.answer), exp,
                `seed${seed}: combined-speed "${c.slice(0,80)}…" → ${q.answer} (expected ${exp})`);
            checked++;
        }
    }
    assert.ok(checked > 5, `only ${checked} combined-speed questions verified`);
});

// "$2$ hours $15$ minutes" (or either part alone) in hours
const inHours = (text) => Number(/(\d+)\$? hour/.exec(text)?.[1] ?? 0) + Number(/(\d+)\$? minute/.exec(text)?.[1] ?? 0) / 60;

test('Ratios & Rates: speed / distance / time, simplify, equivalent answers match', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 250; seed++) {
            const qs = gen({ topic: 'Ratios & Rates', difficulty: diff, count: 8, seed });
            for (const q of qs) {
                const c = q.clue;


                // --- Simplify ratio "$a : b$" → "n : d" in lowest terms
                const sm = /Simplify the ratio|simplest form|lowest terms/i.test(c);
                if (sm) {
                    const r = c.match(/\$(\d+)\s*:\s*(\d+)\$/);
                    if (r) {
                        const a = +r[1], b = +r[2];
                        const g = gcd(a, b);
                        const exp = `${a / g} : ${b / g}`;
                        assert.equal(q.answer, exp,
                            `${diff}/seed${seed}: simplify ${a}:${b} → "${q.answer}" (expected "${exp}")`);
                        checked++; continue;
                    }
                }
                // --- Speed: "$d$ km in $t$ hours" → d/t
                if (/Find its speed|Find the speed|covers|travels/i.test(c)
                    && /Find (?:its )?speed/i.test(c)) {
                    const m = c.match(/\$(\d+)\$ km in \$(\d+(?:\.\d+)?)\$/);
                    if (m) {
                        const d = +m[1], t = +m[2];
                        const exp = d / t;
                        assert.ok(approxEqual(Number(q.answer), exp),
                            `${diff}/seed${seed}: speed → ${q.answer} (expected ${exp})`);
                        checked++; continue;
                    }
                }
                // --- Distance: speed × time (not combined-speed)
                if (/Find the distance|How far/i.test(c) && !/opposite|same direction/i.test(c)) {
                    const m = c.match(/at \$(\d+)\$.*?for \$(\d+(?:\.\d+)?)\$/);
                    if (m) {
                        const speed = +m[1], time = /minutes/.test(c) ? inHours(c) : +m[2];
                        const exp = speed * time;
                        assert.ok(approxEqual(Number(q.answer), exp),
                            `${diff}/seed${seed}: distance → ${q.answer} (expected ${exp})`);
                        checked++; continue;
                    }
                }
                // --- Time: distance / speed
                if (/How long|Find the.*time|time taken/i.test(c)) {
                    const m = c.match(/\$(\d+)\$ km at \$(\d+)\$/);
                    if (m) {
                        const dist = +m[1], speed = +m[2];
                        const exp = dist / speed;
                        assert.ok(approxEqual(/minute|hour/.test(q.answer) ? inHours(q.answer) : Number(q.answer), exp),
                            `${diff}/seed${seed}: time → ${q.answer} (expected ${exp})`);
                        checked++; continue;
                    }
                }
                // --- Equivalent ratio: a:b = ?:c2  → ans = a * (c2 / b)
                if (/equivalent ratio|missing value/i.test(c)) {
                    const m = c.match(/\$(\d+)\s*:\s*(\d+)\s*=\s*(?:\?|\\square)\s*:\s*(\d+)\$/);
                    if (m) {
                        const a = +m[1], b = +m[2], c2 = +m[3];
                        const exp = a * (c2 / b);
                        assert.ok(approxEqual(Number(q.answer), exp),
                            `${diff}/seed${seed}: equiv ratio → ${q.answer} (expected ${exp})`);
                        checked++; continue;
                    }
                }
            }
        }
    }
    assert.ok(checked > 40, `only ${checked} ratio/rate questions verified`);
});

test('Ratios & Rates: a sharing ratio is in simplest form and not equal parts', () => {
    // Every sharing question's "in the ratio a : b" or "a : b : c" must reduce to itself (gcd 1)
    // and must not be equal parts (4 : 4, 2 : 2 : 2). Such a draw is redrawn, never printed.
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 120; seed++) {
            for (const q of gen({ topic: 'Ratios & Rates', difficulty: diff, count: 8, seed })) {
                // Only sharing questions: a "write this ratio in simplest form" clue states an unreduced ratio on purpose.
                if (!/\b(share|shares|shared|sharing|divide|divided|split)\b/i.test(q.clue)) continue;
                const m = /in the ratio \$([\d\s:]+)\$/.exec(q.clue);
                if (!m) continue;
                const parts = m[1].split(':').map((s) => Number(s.trim()));
                const g = parts.reduce(gcd);
                const equal = parts.every((p) => p === parts[0]);
                assert.equal(g, 1, `${diff}/seed${seed}: ${parts.join(' : ')} is not in simplest form`);
                assert.ok(!equal, `${diff}/seed${seed}: ${parts.join(' : ')} is equal parts`);
                checked++;
            }
        }
    }
    assert.ok(checked > 40, `checked ${checked} sharing questions`);
});
