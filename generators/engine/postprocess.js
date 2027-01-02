// =============================================================
// generators/engine/postprocess.js
// The finishing pass every generated question goes through before the
// dispatcher checks it for repeats: stated rounding, formula hints, tidy
// maths, sentence punctuation, articles, constraint tags, decimal places
// and the unit on the bold answer. Pure functions: no rng, no module state.
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 1).
// =============================================================

import { dropRepeatedSteps, fixedHU } from '../genUtils.js';
import { validateSemantic } from '../../core/semanticMarkup.js';
import { honestEquals } from '../../core/approx.js';
import { withFormulaHint, formulaHintGroup } from '../formulaHints.js';

// ── Units on bold answers ───────────────────────────────────────────────────
// A measured answer carries its unit: "78 m", "6.7 L". The unit is read from the clue
// (plain words and \text{} runs, not the maths), and only when the clue names exactly one
// unit and asks for that quantity. Counts, ratios, money, angles, percentages, rates and
// scalar unknowns ("Find x") are left alone, so "x = 4", never "4 cm".
const UNIT_CANON = {
    cm: 'cm', mm: 'mm', km: 'km', m: 'm', metre: 'm', metres: 'm',
    mL: 'mL', ml: 'mL', L: 'L', litre: 'L', litres: 'L',
    kg: 'kg', g: 'g', gram: 'g', grams: 'g', seconds: 's',
    'cm²': 'cm²', 'm²': 'm²', 'km²': 'km²', 'cm³': 'cm³', 'm³': 'm³',
    'km/h': 'km/h', 'm/s': 'm/s',
};
const UNIT_RE = /(?:^|[^A-Za-z])(km\/h|m\/s|cm²|m²|km²|cm³|m³|mL|ml|cm|mm|km|kg|grams?|g|metres?|litres?|seconds|L|m)(?![A-Za-z])/g;
const UNIT_SUFFIX = /\s*(km\/h|m\/s|cm²|m²|km²|cm³|m³|mL|cm|mm|km|kg|g|m|L|s)\s*$/;

/** The one unit a clue names outside its maths (canonical form), or null when it names none or several. */
export function clueUnit(clue) {
    const runs = [];
    const plain = clue.replace(/\\text\{([^}]*)\}/g, (_, t) => { runs.push(t); return ' '; })
        .replace(/\$[^$]*\$/g, ' ');
    const found = new Set();
    for (const hay of [plain, ...runs]) {
        for (const m of hay.matchAll(UNIT_RE)) found.add(UNIT_CANON[m[1]] || m[1]);
    }
    return found.size === 1 ? [...found][0] : null;
}

// Settles the unit on a bold answer: appends the clue's unit to a bare number, or strips it
// from a scalar unknown. `display` is the printed answer; the answer value itself is unchanged.
export function settleAnswerUnit(clue, display) {
    const bare = display.replace(/\$/g, '').trim();
    const scalarX = /\bFind (the value of )?\$?x\$?(\s|\.|,|\?|:|$)/.test(clue);
    if (scalarX) return display.replace(UNIT_SUFFIX, '');
    // Measured data: a value read from data labelled with its unit ("temperatures (°C)",
    // "times (s)", "prices (in dollars)") carries that unit. A count does not.
    const dataUnit = /\s\((°C|in dollars|s|mm|cm|m|km|kg|g|L|mL|km\/h)\)/.exec(clue);
    if (dataUnit && !/how many/i.test(clue) && /^-?\d+(\.\d+)?$/.test(display.replace(/\$/g, '').trim())) {
        const num = display.replace(/\$/g, '').trim();
        if (dataUnit[1] === '°C') return `$${num}$°C`;
        if (dataUnit[1] === 'in dollars') return `$\\$${num}$`;
        return `${display.trim()} ${dataUnit[1]}`;
    }
    if (/\$\\?\\\$|\\\$|dollar|\bcents?\b|%|°|\bper\b|\bratio\b|\bangle|\bYes\b|\bNo\b|\bdirected\b|\bEstimate\b|\bsolve\b|\bsimplify\b|\bexpand\b|\bfactor|\bindex\b|standard form|scientific/i.test(clue)) return display;
    if (!/^-?\d+(\.\d+)?$/.test(bare)) return display;
    const unit = clueUnit(clue);
    if (!unit) return display;
    // "How many X" takes the unit only when X is that unit: a count of rectangles is not in cm.
    const asked = /how many\s+(?:more\s+)?([A-Za-z²³]+)/i.exec(clue);
    if (asked && (UNIT_CANON[asked[1]] || UNIT_CANON[asked[1].toLowerCase()]) !== unit) return display;
    return `${display} ${unit}`;
}

// "$1$ hours" reads "$1$ hour": counts are built from variables. Only a 1 that stands alone or ends
// a sum ("= 1$ hours"), so "$x + 1$ units" keeps its plural.
const ONE_OF = /((?:(?<![\d$])\$|=\s*)1\$) (minutes|hours|days|weeks|years|seconds|units|books)\b/g;
export const oneOfOne = (text) => (typeof text === 'string' ? text.replace(ONE_OF, (_, one, word) => `${one} ${word.slice(0, -1)}`) : text);

// Tidy maths spans so generated expressions read the way a teacher would write them:
// no leading coefficient of 1 ("1x" → "x", "1\sqrt{5}" → "\sqrt{5}") and no "+ -3" ("x + -3" → "x - 3").
export function tidyMath(str) {
    if (!str || str.indexOf('$') === -1) return str;
    return str.replace(/\$([^$]*)\$/g, (_, inner) => '$' + inner
        .replace(/(^|[^0-9A-Za-z.\\_^])1(?=[a-zA-Z](?![a-zA-Z])|\\(?:sqrt|pi|theta)\b)/g, '$1')
        .replace(/\+\s*-\s*(?=\d)/g, '- ')
        .replace(/-\s*-(\d+(?:\.\d+)?)/g, '- (-$1)')
        .replace(/(^|[=+\-]\s*|\s)1(?=\()/g, '$1')
        + '$');
}

// Prose clues end like sentences: "Round $4.7$ to the nearest whole number" → "… number.".
// Left alone: anything that already ends in . ? : ! ) or a quote, and clues that end on a maths
// expression (a full stop right after "$-10 + 8$" would read as part of it).
export function endPunct(clue) {
    if (!clue) return clue;
    const lines = clue.split('\n');
    const t = lines[lines.length - 1].trimEnd();
    if (!t.trim()) return clue;
    if (/^\s*\$[^$]*\$\s*$/.test(t)) return clue;
    if (/\(\d\u00a0marks?\)$/.test(t)) return clue;  // the marks of a part (generators/shared/long.js)
    if (/^\([A-D]\) /.test(t)) return clue;  // multiple-choice option line (genUtils mcq): a full stop would join the option
    // A closing bracket ends a parenthetical aside, not the sentence: "(round to the nearest
    // litre)" still needs its full stop (MCQ option lines are caught above).
    // A closing tag holds its own words: "Round to {{constraint:2 d.p.}}" already ends in a
    // full stop, so another would print "d.p..".
    const words = t.replace(/\{\{[a-z]+:([^{}]*)\}\}/g, '$1');
    if (/[.?:!"'…]$/.test(words)) return clue;
    // A clue that ends on a maths span still takes its full stop ("Find the sum of $5.4$ and $3.17$.").
    lines[lines.length - 1] = t + '.';
    return lines.join('\n');
}

// ── Stated rounding ─────────────────────────────────────────────────────────
// Topics whose answers are often rounded (money, rates, trig, statistics and the like) pass
// through stateRounding(): when the answer is a decimal and the clue states no accuracy,
// the clue gets "Give your answer to the nearest cent." (money) or
// "Give your answer to n decimal place(s)." (n = the key's decimal places).
// Clue-specific wording (a whole-number rounding, a trig reverse calculation)
// is written in its generator instead.
const STATED_ROUNDING = /nearest|decimal place|d\.p\.|significant figure|s\.f\.|correct to|whole number/i;
export const ROUNDING_TOPICS = ['Financial Maths', 'Trigonometry', 'Ratios & Rates', 'Statistics',
    'Volume', "Pythagoras' Theorem", 'Equations', 'Linear Relationships',
    'Variation & Rates of Change', 'Logarithms'];

const endsRounded = (worked) => /\\approx[^=]*\$\.?$/.test(String(worked ?? ''));

export function stateRounding(q) {
    if (!q || typeof q.clue !== 'string' || q.answer == null) return q;
    const dp = String(q.answer).match(/\d\.(\d+)/);
    if (!dp || STATED_ROUNDING.test(q.clue) || /\n\([A-D]\) /.test(q.clue)) return q;
    if (/\\sqrt|surd/.test(String(q.answerDisplay || ''))) return q;       // an exact surd, not a rounded value
    // A median, mode, range or quartile of listed data is exact (x.5 is not a rounding), so it gets no note.
    if (/\b(median|mode|range|quartile|interquartile)\b/i.test(q.clue) && !/\bmean\b/i.test(q.clue)) return q;
    // Money is a currency sign written \$ in the maths. Every answer display has $ delimiters, so $ alone
    // is not a currency test (it made "57.5 km" and "32.5" read as money). Cents: AUD, USD, NZD, EUR.
    // GBP gets 2 decimal places, and yen has no cents.
    const shown = `${q.clue} ${q.answerDisplay || ''}`;
    const money = /\\\$/.test(shown) || /\b(AUD|USD|NZD|EUR|GBP|JPY)\b/.test(shown);
    let note;
    if (/\bJPY\b|yen|¥/i.test(shown)) note = 'Give your answer to the nearest yen.';
    else if (/\bGBP\b/.test(shown)) note = 'Give your answer to 2 decimal places.';
    else if (money && dp[1].length <= 2) note = 'Give your answer to the nearest cent.';
    else note = `Give your answer to ${dp[1].length} decimal place${dp[1].length === 1 ? '' : 's'}.`;
    const base = q.clue.replace(/\s+$/, '');
    return { ...q, clue: `${/[.?!:]$/.test(base) ? base : base + '.'} ${note}` };
}

// A precision stated in the clue ("to 1 d.p.", "correct to 2 decimal places") fixes the
// decimals every number in the displayed answer must show, trailing zeros included:
// 16 cm -> 16.0 cm, 3.5 -> 3.50. Numbers inside maths powers, subscripts or braces
// (x^2, \frac{3}{4}) are left alone.
export function applyStatedDp(clue, display) {
    const m = String(clue).match(/\b(\d+)\s*(?:d\.p\.|decimal places?)/i);
    if (!m || display == null) return display;
    const dp = Number(m[1]);
    return String(display).replace(/(?<![A-Za-z_^{\\.\d])-?\d+(?:\.\d+)?(?!\d)/g,
        (tok) => fixedHU(Number(tok), dp));
}

// The same for a Stage 6 answer, which writes its own rounding: an answer that came out short of the places
// asked for gains its zeros, 0.352 → 0.3520 and 20% → 20.0%. Only a lone number, or ones that already have
// a decimal point, and never an exact fraction or surd.
const PLACES = { one: 1, two: 2, three: 3, four: 4, five: 5 };
export function padStatedDp(clue, display) {
    const all = [...String(clue).replace(/\{\{\w+:([^{}]*)\}\}/g, '$1').matchAll(/\bto \$?(\d|one|two|three|four|five)\$? decimal places?/gi)];
    const dp = PLACES[all[0]?.[1].toLowerCase()] ?? Number(all[0]?.[1]);
    const plain = String(display).replace(/\\,/g, '');
    if (all.length !== 1 || !dp || /frac|sqrt|\\pi|\^(?!\{?\\circ)|\([A-D]\)/.test(plain)) return display;
    const lone = (plain.match(/\d+(?:\.\d+)?/g) || []).length === 1;
    return String(display).replace(/(?<![\d.,])(\d+(?:\\,\d{3})*)(?:\.(\d+))?(?![\d.])/g, (tok, whole, dec) => (
        dec === undefined && !lone ? tok : (dec ?? '').length < dp ? `${whole}.${(dec ?? '').padEnd(dp, '0')}` : tok));
}

// The working's final value prints with the answer's decimal places: the answer 87.50 and the
// working "= 87.5" are one value, so the working ends with 87.50 too.
export function alignWorkedDp(worked, display) {
    if (!worked) return worked;
    const plain = (t) => t.replace(/\\,/g, ''), num = (whole) => new RegExp(`\\d+(?:\\\\,\\d{3})*${whole ? '(?:\\.\\d+)?' : '\\.\\d+'}`, 'g');
    const ans = [...String(display).matchAll(num(false))];
    if (!ans.length) return worked;
    const a = plain(ans[ans.length - 1][0]), av = Number(a), dp = a.split('.')[1].length;
    const last = [...String(worked).matchAll(num(true))].at(-1);
    if (!last) return worked;
    const shown = plain(last[0]), got = (shown.split('.')[1] ?? '').length;
    if (Number(shown) !== av || got >= dp) return worked;
    // A whole number is the answer only where the working arrives at it: "= 20", and not "(7 < 20)".
    if (!got && !/(?:=|≈|\\approx|\\to)\s*(?:\\\$)?-?$/.test(worked.slice(0, last.index))) return worked;
    return worked.slice(0, last.index) + a + worked.slice(last.index + last[0].length);
}

// ── Constraint tags ─────────────────────────────────────────────────────────
// Constraint phrases that a clue should show in bold on Easy and Medium (the constraint tag).
// Only plain text is tagged: not a phrase already inside a tag or a maths span, and not when the
// clue would break the markup limits (two tags, short spans, and with two tags under 30% of the words).
// Answer-form requirements the answer must respect. Each is a short phrase (at most four words,
// so it passes validateSemantic); a phrase inside maths is never tagged (see tagConstraints).
const CONSTRAINT_PHRASES = [
    /\bin terms of\b/,
    /\byes or no\b/,
    /\bpre-GST\b/,
    /\bthe nearest (?:cent|yen)\b/,
    // how finely the data was measured is not an instruction to round
    /(?<!\b(?:measured|recorded) to )\bthe nearest (?:whole number|tenth|hundredth|degree|metre|centimetre|millimetre|kilometre|minute|hour|dollar|unit)\b/,
    /\bto \d+ decimal places?\b/,
    /\bto \d+ d\.p\.?/,   // the abbreviation's full stop goes inside the tag (the tests read \"d.p.\")
    /\bto \d+ significant figures?\b/,
    /\bto \d+ s\.f\.?/,
    /\bin simplest form\b/,
    /\bin index form\b/,
    /\bin (?:standard|scientific) (?:form|notation)\b/,
    /\bas a (?:fraction|decimal(?: number)?|percentage|mixed number)\b/,   // \"as a decimal number\" is tagged whole
    /\$\\pi \\approx [\d.]+\$/,   // the given value of pi: only the maths span, so a short prompt keeps its share
];
export function tagConstraints(clue) {
    let out = clue;
    for (const re of CONSTRAINT_PHRASES) {
        const m = re.exec(out);
        if (!m) continue;
        const before = out.slice(0, m.index);
        if (before.lastIndexOf('{{') > before.lastIndexOf('}}')) continue;   // inside a tag
        if ((before.match(/(?<!\\)\$/g) || []).length % 2 === 1) continue;  // inside a maths span (an escaped \$ is a dollar sign)
        const cand = before + `{{constraint:${m[0]}}}` + out.slice(m.index + m[0].length);
        // The markup rules are checked on the line the tag sits on (a multi-line stem checks line by line).
        const lineStart = cand.lastIndexOf('\n', before.length - 1) + 1;
        const lineEnd = cand.indexOf('\n', lineStart);
        const line = cand.slice(lineStart, lineEnd === -1 ? cand.length : lineEnd);
        if (validateSemantic(line).length === 0) out = cand;
    }
    return out;
}

// "a" becomes "an" before a number said with a vowel sound: eight (8, 80, 82, 800, 8.5, 8-sided),
// eleven (11) and eighteen (18). Not 110 or 180, which start with "one".
export function anArticles(clue) {
    // "$\\$80$" reads "eighty dollars" too, so "A $80 item" → "An $80 item".
    return clue.replace(/\b([Aa])(\s+\$?(?:\\\$)?)(8\d*|11|18|80\d*)\b/g,
        (m, a, sp, n) => (a === 'A' ? 'An' : 'an') + sp + n)
        // A word that opens with a vowel sound, from a list the question draws on: "A exam" → "An exam". A letter
        // that names something ("Town A is", "A and B") is left alone.
        .replace(/(^|[.?!]\s+)A(?= [aeio][a-z]{2,})(?! (?:and|are|only|once|one|euro|also|into)\b)/g, '$1An')
        .replace(/(^|[^\w$\\])a(?= [aeio][a-z]{2,})(?! (?:and|are|only|once|one|euro|also|into)\b)/g, '$1an');
}

// Diagrams that label lengths take the clue's length unit, so a figure reads "l = 7 cm",
// not a bare "l = 7". Only a clue that names one length unit (cm² and cm³ count as cm) sets
// it; a diagram that already has its own unit keeps it.
const UNIT_DIAGRAMS = new Set(['rectangle', 'right-triangle', 'general-triangle', 'composite-prism',
    'triangle-area', 'circle', 'right-triangle-trig', 'parallelogram', 'trapezium', 'solid', 'cuboid-diag']);
const LENGTH_BASE = { mm: 'mm', cm: 'cm', m: 'm', km: 'km', 'cm²': 'cm', 'm²': 'm', 'km²': 'km', 'cm³': 'cm', 'm³': 'm' };
export function settleDiagramUnit(diagram, clue) {
    if (!diagram || diagram.unit != null || !UNIT_DIAGRAMS.has(diagram.type)) return diagram;
    const runs = [];
    const plain = String(clue || '').replace(/\\text\{([^}]*)\}/g, (_, t) => { runs.push(t); return ' '; })
        .replace(/\$[^$]*\$/g, ' ');
    const found = new Set();
    for (const hay of [plain, ...runs]) {
        for (const m of hay.matchAll(UNIT_RE)) {
            const base = LENGTH_BASE[UNIT_CANON[m[1]] || m[1]];
            if (base) found.add(base);
        }
    }
    if (found.size === 1) diagram.unit = [...found][0];
    return diagram;
}

// "Write as a single fraction:" only fits when the answer is a fraction. When dividing
// every term leaves a plain expression ((24b − 20y) ÷ 4 = 6b − 5y), the instruction
// reads "Simplify" instead.
const SINGLE_FRACTION_VERB = /^(?:Write|Express|Give)(?: it)? as a single (?:simplified )?fraction(?:,? (?:in simplest form|simplified))?:?(?=\s*\n)/;
export function fitFractionVerb(clue, display) {
    if (typeof clue !== 'string' || !SINGLE_FRACTION_VERB.test(clue)) return clue;
    if (/\\[dt]?frac|\//.test(String(display ?? ''))) return clue;
    return clue.replace(SINGLE_FRACTION_VERB, 'Simplify:');
}

// A unit after a sum or difference needs brackets: "(350 − 5π) cm³", not "350 − 5π cm³",
// which reads as 350 minus 5π cubic centimetres.
const UNIT_TAIL = /^\$(.+?)\s*\\text\{\s*(mm|cm|m|km|mL|L|kg|g|s)\s*\}(\^\{?[23]\}?)?\$$/;
export function bracketCompoundUnit(display) {
    const s = String(display ?? '');
    const m = UNIT_TAIL.exec(s);
    if (!m) return s;
    const body = m[1].trim();
    // A + or − between terms at the top level (not a leading sign, not inside brackets or braces).
    let depth = 0, binary = false;
    for (let i = 0; i < body.length; i++) {
        const ch = body[i];
        if (ch === '(' || ch === '{' || ch === '[') depth++;
        else if (ch === ')' || ch === '}' || ch === ']') depth--;
        else if ((ch === '+' || ch === '-') && depth === 0 && i > 0 && /\s/.test(body[i - 1]) && /\s/.test(body[i + 1] || '')) binary = true;
    }
    if (!binary || /^\(.*\)$/.test(body)) return s;
    return `$(${body})\\text{ ${m[2]}}${m[3] || ''}$`;
}

/**
 * The whole finishing pass, in the order the dispatcher has always applied it.
 * `q` is a generator's raw question; it may be mutated (as before) and is returned with
 * `ans` (the answer as a string) and `displayStr` (the printed answer, unit settled).
 */
export function finishQuestion(q, topic, opKey, diff, showFormulas) {
    // The hint comes first, so a rounding note added after it stays the clue's last sentence.
    // The clue is finished both with and without its hint: the sheet prints the one the switch
    // asks for and keeps the other, so the switch can change the questions already on screen.
    const group = formulaHintGroup(q, topic, opKey);
    const both = group ? [true, false].map(on => withFormulaHint(q, topic, opKey, diff, { [group]: { [String(diff).toLowerCase()]: on } })) : [];
    const hintOn = !!(group && showFormulas?.[group]?.[String(diff).toLowerCase()]);
    q = withFormulaHint(q, topic, opKey, diff, showFormulas);
    // A generator marks an exact decimal (a unit conversion, say) with `exact`: there is nothing to round.
    const rounds = ROUNDING_TOPICS.includes(topic) && !q.exact;
    const finishClue = (raw) => tagConstraints(anArticles(endPunct(tidyMath((rounds ? stateRounding(raw) : raw).clue))));
    const other = both.length ? finishClue(both[hintOn ? 1 : 0]) : null;
    if (rounds) q = stateRounding(q);
    delete q.exact;
    // `final`: the answer already carries its unit and decimal places (the Stage 6 topics), so neither is guessed.
    const { final } = q;
    delete q.final;
    const statedDp = (shown) => (final ? padStatedDp(q.clue, shown) : applyStatedDp(q.clue, shown));

    // Normalise how maths reads (no "1x", no "+ -3") before duplicate / shape checks.
    q.clue = tagConstraints(anArticles(endPunct(tidyMath(q.clue))));
    if (q.answerDisplay) q.answerDisplay = statedDp(tidyMath(String(q.answerDisplay)));
    if (q.worked) q.worked = dropRepeatedSteps(tidyMath(q.worked));
    if (typeof q.answer === 'string' && q.answer.includes('$')) q.answer = tidyMath(q.answer);

    for (const d of [q.diagram, q.answerDiagram, ...(q.diagram?.type === 'choices' ? q.diagram.options : [])]) if (d) settleDiagramUnit(d, q.clue);

    const ans = String(q.answer);
    const shown = statedDp(String(q.answerDisplay || ans));
    const displayStr = final ? shown : bracketCompoundUnit(settleAnswerUnit(q.clue, shown));
    q.clue = fitFractionVerb(q.clue, displayStr);
    // { group, on, other }: see applyFormulaHints() (generators/formulaHints.js).
    if (other !== null && other !== q.clue) q.hintSwap = { group, on: hintOn, other: fitFractionVerb(other, displayStr) };
    if (q.worked) q.worked = alignWorkedDp(q.worked, displayStr);
    if (q.worked) q.worked = honestEquals(oneOfOne(q.worked));
    q.clue = oneOfOne(q.clue);
    // A money answer the working only reaches with "≈" says so in the question, even when it lands on whole dollars.
    if (rounds && endsRounded(q.worked) && /\\\$/.test(q.clue) && !STATED_ROUNDING.test(q.clue) && !/(whole|complete) years|\n\([A-D]\) /.test(q.clue)) {
        const cents = (s) => tagConstraints(`${/[.?!:]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`} Give your answer to the nearest cent.`);
        q.clue = cents(q.clue);
        if (q.hintSwap) q.hintSwap.other = cents(q.hintSwap.other);
    }
    if (YEAR_TOPICS.includes(topic)) return { q, ans, displayStr, final };
    if (q.worked) q.worked = unitAtEnd(groupThousands(wholeCents(q.worked, displayStr)), groupThousands(displayStr));
    q.clue = groupThousands(q.clue);
    if (q.hintSwap) q.hintSwap.other = groupThousands(q.hintSwap.other);
    return { q, ans, displayStr: groupThousands(displayStr), final };
}

/** How many characters a maths answer prints: \frac{\pi}{3} is two, not its source's fourteen. */
const printedLength = (s) => s.replace(/\\(?:frac|utilde|left|right|mathbb|operatorname|overrightarrow|sqrt)(?![a-z])/g, '').replace(/\\[a-zA-Z]+|\\[,;]/g, '#').replace(/[$\\{}^_]/g, '').length;
const MAX_ANSWER = 60, MAX_ROW = 110;

/**
 * An answer the page can print: present, a real number if numeric, and short enough for the key. A Stage 6
 * answer (`final`) is measured as it prints, row by row: the key wraps it, and gives each part its own row.
 */
export function isPrintableAnswer(ans, displayStr, final = false) {
    if (!ans || ans === 'NaN' || ans === 'Infinity' || ans === '-Infinity') return false;
    if (!final) return displayStr.replace(/\\,/g, '').length <= MAX_ANSWER;
    return displayStr.split('\n').every(r => printedLength(r) <= MAX_ROW);
}

// ── Thousands spacing ───────────────────────────────────────────────────────
// Whole parts of four digits or more print grouped everywhere: 420 324, $4 500. Only the printed strings
// change; the answer value stays plain. A year stays whole: in words, 1800 to 2100 with no $ before it.
// Spreadsheet formulas ("=1200+15*A2") stay as they are typed.
const LONG_WHOLE = /(?<![\d.])\d{4,}/g;
const YEAR_TOPICS = ['Primary Data'];     // timelines: the years are in the maths
const isYear = (d) => d.length === 4 && d >= '1800' && d <= '2100';
const grouped = (digits, gap) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, gap);

export function groupThousands(text) {
    if (typeof text !== 'string') return text;
    if (/^-?\d{4,}(\.\d+)?$/.test(text)) return `$${text.replace(LONG_WHOLE, (d) => grouped(d, '\\,'))}$`;
    return text.split(/(\$(?:\\.|[^\\$])*\$)/).map((part, i) => part.replace(LONG_WHOLE, (d, at) => {
        if (i % 2) return grouped(d, '\\,');
        const typed = d[0] === '0' || /=[^ ]*$/.test(part.slice(0, at)) || (isYear(d) && part[at - 1] !== '$');
        return typed ? d : grouped(d, ' ');
    })).join('');
}

// The working ends with the answer as it is written, unit and all: "= 33.4 m", "= 85%", not a bare number.
function unitAtEnd(worked, display) {
    const d = /^\$((?:-|\\,|[\d.])+)((?:[^$]|\\\$)*)\$(\s?(?:%|°C|[a-zA-Z][^$=]*))?$/.exec(display);
    const inside = d?.[2] ?? '', outside = d?.[3] ?? '';
    if (!d || (!inside && !outside) || !/^(?:\s*(?:\\text\{[^{}]*\}|\^\{?\\circ\}?)(?:\^\{?[23]\}?)?)?$/.test(inside)) return worked;
    const end = /((?:=|\\approx)\s*)((?:-|\\,|[\d.])+)\$(\.?)$/.exec(worked);
    return end && end[2] === d[1] ? `${worked.slice(0, end.index)}${end[1]}${d[1]}${inside}$${outside}${end[3]}` : worked;
}

// Dollars in the working keep both decimal places, 23 749.20 and not 23 749.2, in a sum or difference that holds a $ sign.
function wholeCents(worked, display) {
    if (!/\$/.test(display.replace(/(?<!\\)\$/g, '')) && !/^\$\d/.test(display)) return worked;
    return worked.replace(/(?<!\\)\$((?:\\.|[^\\$])*)\$/g, (span, inner) => (
        /\\\$/.test(inner) && !/\\(?:times|div|d?frac|approx)|\^/.test(inner) ? `$${inner.replace(/(?<![\d.])(\d+\.\d)(?![\d.])/g, '$10')}$` : span));
}
