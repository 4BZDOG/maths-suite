// =============================================================
// core/ink.js — print-safe text colours for the worksheet
// =============================================================
// The bright accents (emerald, amber, red, blue, violet…) identify a difficulty
// or a topic at a glance, but as small TEXT on white paper they are 2–3.8:1 and
// print as pale grey on the greyscale printers most schools use. Text drawn on
// the sheet goes through ink(): the same hue, dark enough for >= 4.5:1 on white
// and on the ~15 % tints the chips use. Contrast is a luminance ratio, so text
// that passes here stays legible when printed in greyscale.
//
// Bars, rules, fills and other non-text accents keep the bright colour: only
// lettering changes. DOM-free (imported by the PDF drawers, the diagram
// primitives and the Node test harness).

/** Bright accent (#rrggbb, lower case) → its text shade (Tailwind 700). */
const INK = {
    '#10b981': '#047857',   // emerald  → 5.5:1
    '#22c55e': '#15803d',   // green
    '#16a34a': '#15803d',
    '#f59e0b': '#b45309',   // amber    → 5.0:1
    '#d97706': '#b45309',
    '#ef4444': '#b91c1c',   // red      → 6.5:1
    '#3b82f6': '#1d4ed8',   // blue
    '#8b5cf6': '#6d28d9',   // violet
    '#a855f7': '#7e22ce',   // purple
    '#06b6d4': '#0e7490',   // cyan
    '#0ea5e9': '#0369a1',   // sky
    '#6366f1': '#4338ca',   // indigo
    '#0d9488': '#0f766e',   // teal (italic keywords in fonts without an italic)
};

/** Neutral greys for secondary print text (labels, metadata, chip text). */
export const INK_MUTED = '#64748b';   // 4.8:1 on white
export const INK_SOFT  = '#475569';   // 7.6:1 on white, 7:1 on a light chip

export const EMERALD_INK = INK['#10b981'];
export const RED_INK     = INK['#ef4444'];
export const TEAL_INK    = INK['#0d9488'];

const toHex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function luminance([r, g, b]) {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
/** WCAG contrast ratio of an RGB triple against white paper. */
export function contrastOnWhite(rgb) { return 1.05 / (luminance(rgb) + 0.05); }

/**
 * Text shade for an accent colour. Accepts '#rgb', '#rrggbb' or [r, g, b]
 * (channels clamped to 0–255) and returns the same form; anything else throws. Known accents map to their 700 shade; anything else already
 * >= 4.7:1 is returned unchanged, and the rest is darkened in its own hue until
 * it reaches 4.7:1 (a little over 4.5 so it still passes on a light tint).
 */
export function ink(colour) {
    const asArray = Array.isArray(colour);
    let hex;
    if (asArray && colour.length === 3 && colour.every((v) => Number.isFinite(v))) {
        hex = toHex(colour.map((v) => Math.max(0, Math.min(255, v))));
    } else if (!asArray && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(colour)) {
        hex = colour.length === 4 ? '#' + [...colour.slice(1)].map((c) => c + c).join('') : colour;
        hex = hex.toLowerCase();
    } else {
        throw new TypeError(`ink(): expected '#rgb', '#rrggbb' or [r, g, b], got ${JSON.stringify(colour)}`);
    }
    let out = Object.hasOwn(INK, hex) ? INK[hex] : undefined;
    if (!out) {
        let rgb = toRgb(hex);
        for (let i = 0; i < 40 && contrastOnWhite(rgb) < 4.7; i++) rgb = rgb.map((v) => v * 0.92);
        out = toHex(rgb);
    }
    return asArray ? toRgb(out) : out;
}
