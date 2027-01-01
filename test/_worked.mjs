// test/_worked.mjs — checks the arithmetic of a question's working, whatever its topic.
//
// Every maths span is cut at its "=" and "≈" signs and each side that is pure arithmetic is worked out
// here. An "=" must join equal values; an "≈" must join a value and that value rounded to the places shown.
// numbersIn() then checks that the printed answer is a number the working reaches.

/** Angles as numbers of degrees (38^\circ 15' is 38.25), then sin, cos and tan of them, and their inverses. */
const DEG = Math.PI / 180;
const degrees = (tex) => tex
    .replace(/(\d+(?:\.\d+)?)\s*(?:\^\{?\\circ\}?|°)(?:\s*(\d+)')?/g, (_, d, m) => (m ? `(${+d + m / 60})` : d))
    .replace(/\\(sin|cos|tan)\^\{-1\}\s*(?=\\left\(|\()/g, 'Math.a$1')
    .replace(/(\d\s*|\)\s*)?\\(sin|cos|tan)\s*\(?(\d+(?:\.\d+)?)(?![\d.]|\s*\\pi)\)?/g, (_, k, f, d) => `${k ? `${k}*` : ''}(${Math[f](d * DEG)})`);

/** Pure arithmetic in LaTeX → its value, or null when it holds a letter or a symbol that is not arithmetic. */
export function valueOf(tex, radians = false) {
    let s = degrees(String(tex)).replace(/\\,/g, '').replace(/\\\$/g, '').replace(/\\left|\\right/g, '').replace(/\\%/g, '')
        .replace(/\\text\{[^{}]*\}/g, '').replace(/[−–]/g, '-');
    for (let i = 0; i < 6; i++) {
        s = s.replace(/(\d)\s*\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1+($2)/($3))')
            .replace(/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))').replace(/\\sqrt\{([^{}]*)\}/g, 'Math.sqrt($1)');
    }
    s = s.replace(/\\times|×/g, '*').replace(/\\div|÷/g, '/').replace(/\\pi/g, `(${Math.PI})`)
        .replace(/\^\{([^{}]*)\}/g, '**($1)').replace(/\^(\d)/g, '**$1').replace(/°/g, '');
    if (/^\s*$/.test(s) || /[^0-9+\-*/().\s]/.test(s.replace(/Math\.(?:sqrt|a(?:sin|cos|tan))/g, ''))) return null;
    s = s.replace(/\)\s*\(/g, ')*(').replace(/(\d)\s*\(/g, '$1*(');
    try {
        const v = Function(`"use strict"; return (${s});`)();
        return Number.isFinite(v) ? (/^\s*Math\.a/.test(s) && !radians ? v / DEG : v) : null;
    } catch { return null; }
}

const spans = (text) => [...String(text).matchAll(/(?<!\\)\$((?:\\.|[^$\\])*)\$/g)].map(m => m[1]);

/** Cuts a span at its top-level relations: [side, '=', side, '≈', side …]. */
function relations(math) {
    const out = [''];
    let depth = 0;
    for (let i = 0; i < math.length; i++) {
        if (math[i] === '{') depth++;
        if (math[i] === '}') depth--;
        if (!depth && math[i] === '=') { out.push('=', ''); continue; }
        if (!depth && math.startsWith('\\approx', i)) { out.push('≈', ''); i += 6; continue; }
        out[out.length - 1] += math[i];
    }
    return out;
}

const placesOf = (tex) => (/\.(\d+)\s*(?:\\text\{[^}]*\})?\s*$/.exec(tex.replace(/\\,/g, ''))?.[1] ?? '').length;

/** What is wrong with the arithmetic of a working string: a list of messages. */
export function workedProblems(worked) {
    const bad = [];
    for (const math of spans(worked)) {
        const r = relations(math);
        for (let i = 1; i < r.length; i += 2) {
            // an inverse sine, cosine or tangent set equal to a plain number is an angle in radians
            const b = valueOf(r[i + 1]), rad = /\^\{-1\}/.test(r[i - 1]) && !/\\circ|°/.test(r[i + 1]) && Math.abs(valueOf(r[i - 1], true) - b) < 0.5 * 10 ** -placesOf(r[i + 1]), a = valueOf(r[i - 1], rad);
            if (a === null || b === null) continue;
            const slack = r[i] === '=' ? 1e-9 * Math.max(1, Math.abs(a)) : (/\d'\s*$/.test(r[i + 1]) ? 0.5 / 60 : 0.5 * 10 ** -placesOf(r[i + 1].replace(/\^\{?\\circ\}?/g, ''))) + 1e-9;
            if (Math.abs(a - b) > slack) bad.push(`${r[i - 1].trim()} ${r[i]} ${r[i + 1].trim()} (${a} and ${b})`);
            if (r[i] === '≈' && Math.abs(a - b) < 1e-9) bad.push(`${r[i - 1].trim()} is exactly ${r[i + 1].trim()}, not about`);
        }
    }
    return bad;
}

/** Every number in a text, thousands spaces dropped. */
export const numbersIn = (text) => (String(text).replace(/\\,/g, '').replace(/(\d) (?=\d{3}(?!\d))/g, '$1').match(/\d+(?:\.\d+)?/g) || []).map(Number);
