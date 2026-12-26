// Works out maths with powers and roots from its LaTeX, for the tests that check answers from the words of a clue.
// It is written separately from the generators, so a slip there is not repeated here.

/** The value of an expression such as "3 \times (2^{3} + 1)^{0}", with letters taken from `at`. */
export function valueOf(tex, at = {}) {
    const s = String(tex).replace(/\\left|\\right|\\,|§|\s/g, '').replace(/\\dfrac/g, '\\frac');
    let i = 0;
    const eat = (t) => (s.startsWith(t, i) ? ((i += t.length), true) : false);
    const need = (t) => { if (!eat(t)) throw new Error(`"${t}" expected at ${i} in ${s}`); };
    const group = (open, close) => { need(open); const v = sum(); need(close); return v; };
    function atom() {
        if (eat('\\frac')) { const a = group('{', '}'), b = group('{', '}'); return a / b; }
        if (eat('\\sqrt[3]')) return Math.round(Math.cbrt(group('{', '}')) * 1e9) / 1e9;
        if (eat('\\sqrt')) return Math.sqrt(group('{', '}'));
        if (s[i] === '(') return group('(', ')');
        const n = /^\d+(\.\d+)?/.exec(s.slice(i));
        if (n) { i += n[0].length; return Number(n[0]); }
        if (/[a-z]/.test(s[i] ?? '') && s[i] in at) return at[s[i++]];
        throw new Error(`cannot read ${s} at ${i}`);
    }
    const raised = () => { if (eat('-')) return -raised(); const b = atom(); return s[i] === '^' ? (i++, b ** group('{', '}')) : b; };
    // 6x is one number, so 12x \\div 6x divides by all of it.
    function term() { let v = raised(); while (/^(\(|[a-z]|\\sqrt|\\frac)/.test(s.slice(i))) v *= raised(); return v; }
    function product() { let v = term(); for (;;) { if (eat('\\times')) v *= term(); else if (eat('\\div')) v /= term(); else return v; } }
    function sum() { let v = product(); for (;;) { if (eat('+')) v += product(); else if (eat('-')) v -= product(); else return v; } }
    const v = sum();
    if (i < s.length) throw new Error(`cannot read the end of ${s}: ${s.slice(i)}`);
    return Math.abs(v - Math.round(v)) < 1e-9 ? Math.round(v) : v;
}

/** The whole numbers from 0 to 20 that make an equation in one letter true. */
export const solutions = (eq, letter = 'n', upTo = 20) => {
    const [l, r] = eq.split('=');
    return Array.from({ length: upTo + 1 }, (_, n) => n).filter(n => Math.abs(valueOf(l, { [letter]: n }) - valueOf(r, { [letter]: n })) < 1e-7);
};
/** The parts of a clue written as maths. */
export const spans = (clue) => [...String(clue).replace(/\\\$/g, '§').matchAll(/\$([^$]+)\$/g)].map(m => m[1]);
/** A clue as plain text: $2^{3} \times 5$ becomes 2^3 × 5. */
export const plain = (s) => String(s).replace(/\{\{\w+:([^}]*)\}\}/g, '$1').replace(/\\\$/g, '§').replace(/\\,|\$/g, '').replace(/\\times/g, '×').replace(/\\div/g, '÷').replace(/\\square ?/g, '□')
    .replace(/\\sqrt\[3\]\{([^{}]*)\}/g, '∛$1').replace(/\\sqrt\{([^{}]*)\}/g, '√$1').replace(/\\frac\{(\d+)\}\{(\d+)\}/g, '$1/$2').replace(/\^\{([^{}]*)\}/g, '^$1').replace(/§/g, '$');
const RAISED = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** A label of a drawing as LaTeX: 2³ becomes 2^{3}. */
export const labelTex = (s) => String(s).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => `^{${[...m].map(c => RAISED.indexOf(c)).join('')}}`).replace(/ⁿ/g, '^{n}').replace(/×/g, '\\times').replace(/ (cm|mm|m)$/, '');
