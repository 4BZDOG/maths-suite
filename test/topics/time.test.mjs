// =============================================================
// test/topics/time.test.mjs — Time verifiers (convert / duration / zones).
//
// Recomputes the answer with independent total-minute arithmetic for each
// template family and compares to the generator.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, DIFFS, checkStructure } from '../_helpers.mjs';

const pad = (n) => String(n).padStart(2, '0');
const norm = (m) => ((m % 1440) + 1440) % 1440;
const hm = (m) => { m = norm(m); return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
// All "$HH{:}MM$" times in the clue → minutes-since-midnight.
const times = (c) => [...c.matchAll(/\$(\d{1,2})\{:\}(\d{2})/g)].map(m => Number(m[1]) * 60 + Number(m[2]));

// offset "$N$ hours|minutes ahead|behind" → signed minutes (null if absent).
function offset(c) {
    const m = c.match(/\$(\d+)\$ (hours?|minutes) (ahead|behind)/);
    if (!m) return null;
    const mins = /^hour/.test(m[2]) ? Number(m[1]) * 60 : Number(m[1]);
    return m[3] === 'ahead' ? mins : -mins;
}

test('Time: every question is structurally valid', () => {
    for (const diff of DIFFS) {
        let total = 0;
        for (let seed = 1; seed <= 40; seed++) {
            const qs = gen({ topic: 'Time', difficulty: diff, count: 6, seed });
            total += qs.length;
            for (const q of qs) checkStructure(q, `Time/${diff}/seed${seed}`, assert);
        }
        assert.ok(total >= 30, `Time/${diff}: only ${total} questions`);
    }
});

test('Time: recomputed answers match the generator', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 250; seed++) {
            const qs = gen({ topic: 'Time', difficulty: diff, count: 8, seed });
            for (const q of qs) {
                const c = q.clue;
                const a = String(q.answer);
                const L = `${diff}/seed${seed}: "${c.slice(0, 70)}…" → ${a}`;

                // Hard: Sam / Ali get noon or midnight wrong; the answer is the corrected 24-hour time
                const sam = c.match(/^(?:Sam|Ali) says \$12\{:\}(\d{2})\\text\{ (am|pm)\}\$ is \$(\d{2})\{:\}(\d{2})\$/);
                if (sam) {
                    const wantH = sam[2] === 'pm' ? '12' : '00';
                    assert.equal(a, `${wantH}:${sam[1]}`, L);
                    checked++; continue;
                }
                // Hard duration: two-part trip (minutes, then hours and minutes) → total minutes
                if (/two parts|two legs|two-part tour/.test(c)) {
                    const first = Number(c.match(/\$(\d+)\$ minutes/)[1]);
                    const [, H, M] = c.match(/\$(\d+)\$ hours? \$(\d+)\$ minutes/);
                    assert.equal(Number(a), first + Number(H) * 60 + Number(M), L);
                    checked++; continue;
                }
                // Hard duration: missing start time (finish time minus a duration in hours and minutes)
                if (/What time did he start|At what time did it start|What time did it begin/.test(c)) {
                    const end = times(c)[0];
                    const [, H, M] = c.match(/\$(\d+)\$ hours? \$(\d+)\$ minutes/);
                    assert.equal(a, hm(end - (Number(H) * 60 + Number(M))), L);
                    checked++; continue;
                }
                // Hard duration: Sam / Mia's wrong length; the answer is the true elapsed time
                if (/^(?:Sam says the film|Mia works out that the lesson) from/.test(c)) {
                    const [s, e] = times(c);
                    assert.equal(Number(a), norm(e - s), L);
                    checked++; continue;
                }

                // Hard: elapsed time from a 24-hour departure to a 12-hour arrival (crossing noon or midnight)
                if (/How many minutes|How long is the journey in minutes/.test(c) && /\\text\{ (am|pm)\}/.test(c)) {
                    const [dep, arr] = [...c.matchAll(/\$(\d{1,2})\{:\}(\d{2})(\\text\{ (am|pm)\})?\$/g)];
                    const s = Number(dep[1]) * 60 + Number(dep[2]);
                    const e = (Number(arr[1]) % 12 + (arr[4] === 'pm' ? 12 : 0)) * 60 + Number(arr[2]);
                    assert.equal(Number(a), norm(e - s), L);
                    checked++; continue;
                }

                // convert 12h → 24h
                let m = c.match(/\$(\d{1,2})\{:\}(\d{2})\\text\{ (am|pm)\}\$ in 24-hour/);
                if (m) {
                    const h12 = +m[1], min = +m[2], h24 = (h12 % 12) + (m[3] === 'pm' ? 12 : 0);   // 12 am = 00, 12 pm = 12
                    assert.equal(a, `${pad(h24)}:${pad(min)}`, L);
                    checked++; continue;
                }
                // Hard trip from 12:xx am / pm: the finishing time, in 24-hour time
                if (/^A (?:tour|quiz) starts at \$12\{:\}(\d{2})\\text\{ (am|pm)\}\$/.test(c)) {
                    const sm = c.match(/^A (?:tour|quiz) starts at \$12\{:\}(\d{2})\\text\{ (am|pm)\}\$/);
                    const start = (sm[2] === 'pm' ? 720 : 0) + Number(sm[1]);
                    const hrs = c.match(/\$(\d+)\$ hours?/), mins = c.match(/\$(\d+)\$ minutes?/);
                    const add = (hrs ? Number(hrs[1]) * 60 : 0) + (mins ? Number(mins[1]) : 0);
                    assert.equal(a, hm(start + add), L);
                    checked++; continue;
                }
                // Hard trip from 11 or 23 o'clock that lands after noon or midnight: the landing time, 12-hour
                if (/^A (?:flight leaves|ferry sets off) at \$(?:11|23)\{:\}/.test(c)) {
                    const [start] = times(c);
                    const hrs = c.match(/\$(\d+)\$ hours?/), mins = c.match(/\$(\d+)\$ minutes?/);
                    const e = norm(start + (hrs ? Number(hrs[1]) * 60 : 0) + (mins ? Number(mins[1]) : 0));
                    const h24 = Math.floor(e / 60);
                    assert.equal(a, `${h24 % 12 || 12}:${pad(e % 60)} ${h24 < 12 ? 'am' : 'pm'}`, L);
                    checked++; continue;
                }
                // convert 24h → 12h
                if (/as 12-hour time/.test(c) && !/journey takes/.test(c)) {
                    const [t] = times(c);
                    const h24 = Math.floor(t / 60) % 24;
                    assert.equal(a, `${h24 % 12 || 12}:${pad(t % 60)} ${h24 < 12 ? 'am' : 'pm'}`, L);
                    checked++; continue;
                }
                // duration: timetable (latest departure)
                m = c.match(/takes \$(\d+)\$ minutes\. To arrive by/);
                if (m) {
                    const arr = times(c)[0];
                    assert.equal(a, hm(arr - Number(m[1])), L);
                    checked++; continue;
                }
                // duration: finish time
                if (/runs for/.test(c) && /finish/.test(c)) {
                    const start = times(c)[0];
                    const hrs = c.match(/runs for \$(\d+)\$ hours?/);
                    const mins = c.match(/\$(\d+)\$ minutes?/);
                    const add = (hrs ? Number(hrs[1]) * 60 : 0) + (mins ? Number(mins[1]) : 0);
                    assert.equal(a, hm(start + add), L);
                    checked++; continue;
                }
                // duration: elapsed minutes
                if (/How many minutes are there from|number of minutes from/.test(c)) {
                    const [s, e] = times(c);
                    assert.equal(Number(a), norm(e - s), L);
                    checked++; continue;
                }
                // zones: flight arrival
                if (/A flight leaves/.test(c)) {
                    const base = times(c)[0];
                    const D = Number(c.match(/lasts \$(\d+)\$ hours/)[1]);
                    const extra = c.match(/lasts \$\d+\$ hours \$(\d+)\$ minutes/);   // "lasts $3$ hours $20$ minutes"
                    assert.equal(a, hm(base + D * 60 + (extra ? Number(extra[1]) : 0) + offset(c)), L);
                    checked++; continue;
                }
                // zones: simple offset
                if (/When it is .* what is the time in/.test(c)) {
                    const base = times(c)[0];
                    assert.equal(a, hm(base + offset(c)), L);
                    checked++; continue;
                }
            }
        }
    }
    assert.ok(checked > 200, `only ${checked} Time questions verified`);
});
