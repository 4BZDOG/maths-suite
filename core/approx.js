// =============================================================
// core/approx.js — "=" only joins equal values.
// Working that writes "= 150.8" for 150.796… reads "≈ 150.8" instead. Only arithmetic that can be
// worked out here is touched, and only where the right side is the left side rounded to the places
// it shows, so a wrong or unreadable line is left exactly as written. The page's own small parser
// reads the numbers (nothing is evaluated as code). Pure.
// =============================================================

const DEG = Math.PI / 180;

/** LaTeX arithmetic → a plain expression, with trig of degree angles worked out. */
function plainMaths(tex) {
    let s = String(tex)
        .replace(/\\,|\\\$|\\left|\\right|\\%|\\[;!]/g, '')
        .replace(/\\text\{[^{}]*\}(\^\{?[23]\}?)?/g, '')
        .replace(/(\d+(?:\.\d+)?)\s*\^\{?\\circ\}?/g, '$1°')
        .replace(/[−–]/g, '-')
        .replace(/\\(sin|cos|tan)\s*\(?\s*(\d+(?:\.\d+)?)°\s*\)?/g, (_, f, d) => `(${Math[f](d * DEG)})`)
        .replace(/\\(sin|cos|tan)\^\{-1\}/g, ' a$1 ');
    for (let i = 0; i < 6; i++) {
        s = s.replace(/(\d)\s*\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1+($2)/($3))')
            .replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))')
            .replace(/\\sqrt\{([^{}]*)\}/g, ' r($1)');
    }
    return s.replace(/\\times|×/g, '*').replace(/\\div|÷/g, '/').replace(/\\pi/g, ' p ')
        .replace(/\^\{([^{}]*)\}/g, '^($1)').replace(/°/g, '');
}

const FUNCS = { r: Math.sqrt, asin: (x) => Math.asin(x) / DEG, acos: (x) => Math.acos(x) / DEG, atan: (x) => Math.atan(x) / DEG };

/** The value of a side that is pure arithmetic, or null when it holds anything else. */
export function arithmeticValue(tex) {
    const s = plainMaths(tex).replace(/\s+/g, ' ').trim();
    let i = 0;
    const skip = () => { while (s[i] === ' ') i++; };
    const eat = (c) => { skip(); if (s[i] !== c) return false; i++; return true; };
    const atom = () => {
        skip();
        const n = /^\d+(\.\d+)?/.exec(s.slice(i));
        if (n) { i += n[0].length; return Number(n[0]); }
        const f = /^(asin|acos|atan|r)/.exec(s.slice(i));
        if (f) { i += f[0].length; return FUNCS[f[0]](atom()); }
        if (eat('p')) return Math.PI;
        if (eat('(')) { const v = sum(); if (!eat(')')) throw new Error('bracket'); return v; }
        throw new Error('unread');
    };
    const power = () => { if (eat('-')) return -power(); const b = atom(); return eat('^') ? b ** power() : b; };
    // 2πr: numbers side by side multiply.
    const term = () => { let v = power(); for (;;) { skip(); if (/^([(pr]|a(sin|cos|tan))/.test(s.slice(i))) v *= power(); else return v; } };
    const product = () => { let v = term(); for (;;) { if (eat('*')) v *= term(); else if (eat('/')) v /= term(); else return v; } };
    function sum() { let v = product(); for (;;) { if (eat('+')) v += product(); else if (eat('-')) v -= product(); else return v; } }
    if (!s) return null;
    try { const v = sum(); skip(); return i === s.length && Number.isFinite(v) ? v : null; } catch { return null; }
}

/** One maths span cut at its top-level "=" and "≈": [side, relation, side, …]. */
function relations(math) {
    const out = [''];
    let depth = 0;
    for (let i = 0; i < math.length; i++) {
        if (math[i] === '{') depth++;
        if (math[i] === '}') depth--;
        if (!depth && math[i] === '=') { out.push('=', ''); continue; }
        if (!depth && math.startsWith('\\approx', i)) { out.push('\\approx', ''); i += 6; continue; }
        out[out.length - 1] += math[i];
    }
    return out;
}

/** True when `right` is `left` rounded: not equal, but within half of its last place. */
function isRounding(left, right) {
    const a0 = arithmeticValue(left), b = arithmeticValue(right);
    if (a0 === null || b === null) return false;
    const a = /\\%/.test(right) && !/\\%/.test(left) ? a0 * 100 : a0;
    const bare = right.replace(/\\,|\\text\{[^{}]*\}(\^\{?[23]\}?)?|\\%|\^\{?\\circ\}?|°/g, '').trim();
    const shown = /^(?:\\\$)?-?\d+(?:\.(\d+))?$/.exec(bare);
    if (!shown) return false;
    const gap = Math.abs(a - b);
    return gap > 1e-9 * Math.max(1, Math.abs(a)) && gap <= 0.5 * 10 ** -(shown[1]?.length ?? 0) + 1e-9;
}

/** The working with "≈" wherever "=" was joining a value to its rounding. */
export function honestEquals(worked) {
    if (typeof worked !== 'string') return worked;
    return worked.replace(/(?<!\\)\$((?:\\.|[^$\\])*)\$/g, (span, math) => {
        const parts = relations(math);
        let changed = false;
        for (let i = 1; i < parts.length; i += 2) {
            if (parts[i] !== '=' || !isRounding(parts[i - 1], parts[i + 1])) continue;
            parts[i] = '\\approx';
            if (/^[a-zA-Z0-9]/.test(parts[i + 1])) parts[i + 1] = ` ${parts[i + 1]}`;
            changed = true;
        }
        return changed ? `$${parts.join('')}$` : span;
    });
}
