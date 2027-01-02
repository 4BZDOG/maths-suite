// =============================================================
// pdf/pdfWrap.js — where a line of printed text may break.
//
// A wrap never separates a number from its unit ("100 km"), the groups of one number
// ("26 000"), the parts of a ratio ("3 : 4") or a coordinate pair, and a line never ends with an
// operator: "P = 10n − 50" goes to the next line whole, or breaks before its "−".
//
// glue() marks the spaces that must hold; callers split on real spaces, measure and draw with
// ungluedText(), and call pieces() on a part that is wider than the whole line.
// =============================================================

const HOLD = '\x05';    // never broken unless nothing else fits: a number and its unit
const SOFT = '\x06';    // after an operator
const WHOLE = '\x07';   // every space of one expression
const UNIT = String.raw`(?:hours?|years?|days?|weeks?|months?|minutes?|seconds?|km\/h|m\/s|km|cm|mm|m|kg|mg|g|t|L|mL|kL|ML|ha|h|min|s|ms|kWh|kW|W|kB|MB|GB|TB|Mbps|am|pm|p\.a\.|%|°C)[²³]?(?![A-Za-z0-9])`;
// \x03 and \x04 open and close a maths run in a worksheet clue; * is its bold or italic mark.
const NUMBER_UNIT = new RegExp(String.raw`(\d[\x04*]*) (?=[\x03*]*${UNIT})`, 'g');

/** The text with the spaces that must not break marked. */
export function glue(text) {
    return String(text)
        .replace(/(^|[^\d.])(\d{1,3})((?: \d{3})+)(?!\d)/g, (_, a, b, c) => a + b + c.replace(/ /g, HOLD))
        .replace(NUMBER_UNIT, `$1${HOLD}`)
        .replace(/([\d\w?□]) : (?=[\d\w?□])/g, `$1${HOLD}:${HOLD}`)
        .replace(/(^|[ \x05])([=≈≠<>≤≥+−×÷±-]) (?=\S)/g, `$1$2${SOFT}`)
        .replace(/(^|[ (])([A-Za-zα-ωµ][^ \x05\x06]{0,7}) (?=[=≈]\x06)/g, `$1$2${SOFT}`);
}
/** One expression, kept whole when it fits on a line. */
export const gluedWhole = (text) => String(text).replace(/ /g, WHOLE);
export const ungluedText = (text) => String(text).replace(/[\x05-\x07]/g, ' ');

/** `text` split at each `mark` outside brackets. */
function splitOutside(text, mark) {
    const out = [''];
    let depth = 0;
    for (const ch of text) {
        if ('([{'.includes(ch)) depth++;
        else if (')]}'.includes(ch)) depth = Math.max(0, depth - 1);
        if (ch === mark && !depth) out.push(''); else out[out.length - 1] += ch;
    }
    return out;
}
/**
 * The parts of a marked piece, each as long as `fits` allows, broken at the weakest marks first.
 * A bracket is opened only with `deep`, for text that has to stay inside its column.
 */
export function pieces(piece, fits, { deep = false } = {}) {
    const again = (list) => list.flatMap(p => pieces(p, fits, { deep }));
    if (fits(ungluedText(piece))) return [piece];
    if (piece.includes(WHOLE)) return again(splitOutside(glue(piece.replaceAll(WHOLE, ' ')), ' '));
    for (const mark of [SOFT, HOLD]) { const parts = splitOutside(piece, mark); if (parts.length > 1) return again(parts); }
    return deep && /[ \x05\x06]/.test(piece) ? again(piece.split(/[ \x05\x06]/)) : [piece];
}
