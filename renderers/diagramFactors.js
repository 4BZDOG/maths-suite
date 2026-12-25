// renderers/diagramFactors.js
// Factors and multiples: factor trees, Venn diagrams that hold lists of numbers, and rows of equal blocks.
//
// diagram: { type:'factor-tree', trees:[node, …], essential:true }
//   node : 7 (the end of a branch, circled because it is prime) or [84, node, node]
//   A value may be '?' or a capital letter for a number to find.
// diagram: { type:'number-venn', labels:[a, b], in:{ a:[…], ab:[…], b:[…], out:[…] }, letters?:true, essential:true }
//   The numbers in each part. '?' marks one to find, and `letters` names the four parts A, B, C and D.
// diagram: { type:'block-rows', rows:[{ each, n, s }], total?, essential:true }
//   Each row is `n` blocks of length `each`, end to end, drawn to one scale and labelled `s`; `total` labels the
//   whole length under them.
import { circle, dashG, dimTicks, fitPrims, line, lbl, poly, text } from './diagramKit.js';

const isGap = (s) => s === '?' || /^[A-Z]$/.test(s);

// ── Factor trees ─────────────────────────────────────────────────────────────
const LEVEL = 37, R = 12.5;
const ends = (node) => (Array.isArray(node) ? ends(node[1]) + ends(node[2]) : 1);

export function factorTreePrims({ trees }) {
    const items = [], LEAF = trees.length > 1 ? 33 : 36;
    const branch = (node, left, y) => {
        if (!Array.isArray(node)) return { x: left + LEAF / 2, y, end: true, s: String(node) };
        const [v, a, b] = node, A = branch(a, left, y + LEVEL), B = branch(b, left + ends(a) * LEAF, y + LEVEL), x = (A.x + B.x) / 2;
        for (const K of [A, B]) {
            const d = Math.hypot(K.x - x, LEVEL), ux = (K.x - x) / d * (R + 0.5), uy = LEVEL / d * (R + 0.5);
            items.push(line([x + ux, y + uy], [K.x - ux, K.y - uy], { sw: 1.5 }));
            draw(K);
        }
        return { x, y, s: String(v) };
    };
    const draw = ({ x, y, end, s }) => {
        const asked = s === '?';
        if (end) items.push(circle(x, y, R, { fill: 'gtint', sw: 1.5 }));
        else if (isGap(s)) items.push(poly([[x - R, y - 10], [x + R, y - 10], [x + R, y + 10], [x - R, y + 10]], { fill: 'none', sw: 1.2 }));
        items.push(text(x, y + 4.4, s, { size: s.length > 3 ? 11 : 13, bold: asked || isGap(s), ...(asked && { color: 'm' }) }));
    };
    let left = 0;
    trees.forEach((tree) => {
        draw(branch(tree, left, 0));
        left += ends(tree) * LEAF + 18;
    });
    return fitPrims(items, 6);
}

// ── A Venn diagram of numbers ────────────────────────────────────────────────
const CIRCLE = 62, APART = 72, CY = 82;
// Where the numbers go in a part that holds n of them: rows from top to bottom, with at most `wide` in a row.
function rowsOf(list = [], wide) {
    const k = Math.max(1, Math.ceil(list.length / (list.some(v => v > 99) ? 1 : wide))), rows = Array.from({ length: k }, () => []);
    list.forEach((v, i) => rows[Math.floor(i * k / list.length)].push(v));
    return rows;
}

export function numberVennPrims({ labels, in: parts, letters }) {
    const out = parts.out || [], box = letters || out.length > 0, W = box ? 292 : 2 * CIRCLE + APART, x0 = (W - APART) / 2, H = box ? 176 : CY + CIRCLE;
    const ax = x0, bx = x0 + APART, items = [];
    if (box) items.push(poly([[0, 0], [W, 0], [W, H], [0, H]], { fill: 'none', sw: 1.4 }));
    items.push(circle(ax, CY, CIRCLE, { fill: 'gtint' }), circle(bx, CY, CIRCLE, { fill: 'mtint', stroke: 'm' }));
    items.push(text(ax - 24, 14, labels[0], { size: 10.5, bold: true }), text(bx + 24, 14, labels[1], { size: 10.5, bold: true }));
    const fill = (list, cx, wide) => rowsOf(list, wide).forEach((row, r, all) => row.forEach((v, i) => {
        const x = cx + (i - (row.length - 1) / 2) * 25, y = CY + (r - (all.length - 1) / 2) * 23 + 4.4;
        items.push(lbl(x, y, String(v), { size: 13, missing: v === '?' }));
    }));
    if (letters) {
        [['A', ax - 26, CY], ['B', (ax + bx) / 2, CY], ['C', bx + 26, CY], ['D', W - 17, H - 17]].forEach(([s, x, y]) => items.push(text(x, y + 5, s, { size: 15, bold: true })));
    } else {
        fill(parts.a, ax - 27, 2);
        fill(parts.ab, (ax + bx) / 2, parts.ab?.length > 4 ? 2 : 1);
        fill(parts.b, bx + 27, 2);
        out.forEach((v, i) => items.push(lbl(W - 20 - 30 * (out.length - 1 - i), H - 10, String(v), { size: 13, missing: v === '?' })));
    }
    return fitPrims(items, 4);
}

// ── Rows of equal blocks ─────────────────────────────────────────────────────
export function blockRowsPrims({ rows, total }) {
    const long = Math.max(...rows.map(({ each, n }) => each * n)), k = 290 / long, H = 26, GAP = 12, items = [];
    rows.forEach(({ each, n, s }, r) => {
        const y = r * (H + GAP), w = each * k;
        for (let i = 0; i < n; i++) {
            items.push(poly([[i * w, y], [(i + 1) * w, y], [(i + 1) * w, y + H], [i * w, y + H]], { fill: r % 2 ? 'gshade' : 'gtint', sw: 1.4 }));
            if (s && (i === 0 || w > String(s).length * 6.2 + 8)) items.push(text((i + 0.5) * w, y + H / 2 + 3.8, s, { size: Math.min(10.5, (w - 5) / (String(s).length * 0.56)) }));
        }
    });
    const foot = rows.length * (H + GAP) - GAP;
    if (total) {
        const y = foot + 14;
        items.push(line([0, foot], [0, y + 4], dashG), line([290, foot], [290, y + 4], dashG), line([0, y], [290, y], { sw: 1 }), ...dimTicks([0, y], [290, y], 4));
        items.push(lbl(145, y + 14, String(total), { missing: /\?/.test(total) }));
    }
    return fitPrims(items, 5);
}
