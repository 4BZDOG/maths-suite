// =============================================================
// pdf/pdfIcons.js — the app's difficulty icons (Font Awesome Free 6 solid:
// seedling, bolt, fire; CC BY 4.0) as vector paths, so the PDF shows the same
// icons as the preview instead of system-dependent emoji.
//
// Coordinates are in icon-height units (0..1, y down) and use only m / l / c
// / h, the operators jsPDF's path() accepts (arcs were converted to cubics).
// =============================================================

export const DIFF_ICON_PATHS = {
    easy: {
        w: 1,
        d: 'm 1 0.063 c 1 0.284 0.835 0.468 0.621 0.496 c 0.607 0.392 0.561 0.298 0.493 0.224 c 0.568 0.09 0.711 0 0.875 0 l 0.938 0 c 0.972 0 1 0.028 1 0.063 h m 0 0.188 c 0 0.153 0.028 0.125 0.063 0.125 l 0.125 0.125 c 0.367 0.125 0.563 0.321 0.563 0.563 l 0.563 0.625 l 0.563 0.938 c 0.563 0.972 0.535 1 0.5 1 c 0.465 1 0.438 0.972 0.438 0.938 l 0.438 0.625 c 0.196 0.625 0 0.429 0 0.188 h',
    },
    medium: {
        w: 0.875,
        d: 'm 0.682 0.087 c 0.694 0.06 0.685 0.029 0.662 0.012 c 0.638 -0.005 0.606 -0.004 0.584 0.015 l 0.084 0.453 c 0.064 0.47 0.057 0.498 0.066 0.522 c 0.076 0.546 0.099 0.563 0.125 0.563 l 0.343 0.563 l 0.193 0.913 c 0.181 0.94 0.19 0.971 0.213 0.988 c 0.237 1.005 0.269 1.004 0.291 0.985 l 0.791 0.547 c 0.811 0.53 0.818 0.502 0.809 0.478 c 0.799 0.454 0.776 0.438 0.75 0.438 l 0.532 0.438 l 0.682 0.087 h',
    },
    hard: {
        w: 0.875,
        d: 'm 0.311 0.011 c 0.326 -0.004 0.35 -0.004 0.365 0.011 c 0.419 0.061 0.47 0.116 0.517 0.175 c 0.538 0.147 0.563 0.116 0.589 0.091 c 0.605 0.077 0.629 0.077 0.644 0.091 c 0.712 0.156 0.769 0.241 0.809 0.322 c 0.849 0.401 0.875 0.483 0.875 0.54 c 0.875 0.789 0.68 1 0.438 1 c 0.192 1 0 0.789 0 0.54 c 0 0.465 0.035 0.373 0.089 0.283 c 0.143 0.191 0.22 0.095 0.311 0.011 h m 0.441 0.813 c 0.49 0.813 0.534 0.799 0.575 0.771 c 0.657 0.714 0.679 0.599 0.63 0.509 c 0.621 0.491 0.599 0.49 0.586 0.505 l 0.537 0.562 c 0.524 0.577 0.501 0.577 0.489 0.561 c 0.456 0.52 0.399 0.447 0.366 0.405 c 0.354 0.39 0.33 0.39 0.318 0.405 c 0.252 0.488 0.219 0.541 0.219 0.599 c 0.219 0.733 0.318 0.813 0.441 0.813 h',
    },
};

const _ARGS = { m: 2, l: 2, c: 6, h: 0 };
const _parsed = {};

/** Parse a path string once into jsPDF path() legs (unit coordinates). */
function _legs(key) {
    if (_parsed[key]) return _parsed[key];
    const tok = DIFF_ICON_PATHS[key].d.split(' ');
    const legs = [];
    for (let i = 0; i < tok.length;) {
        const op = tok[i++];
        const n = _ARGS[op];
        legs.push({ op, c: tok.slice(i, i + n).map(Number) });
        i += n;
    }
    return (_parsed[key] = legs);
}

/**
 * Draw a difficulty icon filled with rgb. (x, yTop) is the top-left corner and
 * size the icon height in mm. Returns the drawn width in mm (0 for an unknown
 * key, so callers can lay text out after it either way).
 */
export function drawDiffIcon(doc, key, x, yTop, size, rgb) {
    const icon = DIFF_ICON_PATHS[String(key).toLowerCase()];
    if (!icon) return 0;
    const legs = _legs(String(key).toLowerCase()).map(({ op, c }) => ({
        op, c: c.map((v, i) => (i % 2 === 0 ? x : yTop) + v * size),
    }));
    doc.setFillColor(...rgb);
    doc.path(legs);
    doc.fill();
    return icon.w * size;
}
