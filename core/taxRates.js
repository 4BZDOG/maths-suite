// =============================================================
// core/taxRates.js — Australian resident income tax rates: the one place they are kept.
//
// Source: Australian Taxation Office, "Tax rates – Australian residents", read 29 December 2026.
// To move to a new financial year, change TAX_YEAR and the `rate` of each band. The base tax and
// the printed table follow from them, and test/taxRates.test.mjs checks the published base amounts.
// Pure data (no DOM, no jsPDF).
// =============================================================

export const TAX_YEAR = '2026–27';

/** The Medicare levy, as a share of taxable income. */
export const MEDICARE_RATE = 0.02;

// Tax in a band = base + rate × (income − thr), where thr is the figure just below the band.
const RATES = [
    { thr: 18200,  rate: 0.15 },
    { thr: 45000,  rate: 0.30 },
    { thr: 135000, rate: 0.37 },
    { thr: 190000, rate: 0.45 },
];

/** The taxed bands, lowest first: { from, thr, base, rate }. */
export const TAX_BRACKETS = [];
for (const { thr, rate } of RATES) {
    const below = TAX_BRACKETS[TAX_BRACKETS.length - 1];
    const base = below ? Math.round((below.base + below.rate * (thr - below.thr)) * 100) / 100 : 0;
    TAX_BRACKETS.push({ from: thr + 1, thr, base, rate });
}

// Thousands are set off with a space, as in the rest of the suite's tables.
const spaced = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/** The printed table's rows: band as the ATO labels it, base tax, cents per $1 over `thr`. */
export const TAX_ROWS = [
    [`0 – ${spaced(TAX_BRACKETS[0].thr)}`, '0', '0'],
    ...TAX_BRACKETS.map(({ from, base, rate }, i) => [
        TAX_BRACKETS[i + 1] ? `${spaced(from)} – ${spaced(TAX_BRACKETS[i + 1].thr)}` : `${spaced(from)} and over`,
        spaced(base), String(Math.round(rate * 100)),
    ]),
];
