// =============================================================
// generators/formulaHints.js — the one-line formula hint for each sub-op
// that the Formulas & Hints card can switch on.
//
// A hint is appended to the clue (before any multiple-choice options, so the
// 2×2 grid still reads them) only when the card's switch for its group is on,
// for that difficulty. Off by default, so the questions are unchanged unless a
// teacher asks for hints. Keyed by "Topic|sub-op key" because keys are only
// unique within a topic.
// =============================================================

const SOHCAHTOA = ' Use $\\sin\\theta = \\frac{\\text{opp}}{\\text{hyp}}$, $\\cos\\theta = \\frac{\\text{adj}}{\\text{hyp}}$, $\\tan\\theta = \\frac{\\text{opp}}{\\text{adj}}$.';

/** Hint groups, in the order the card lists them. */
export const FORMULA_HINT_GROUPS = ['volume', 'surface-area', 'trigonometry', 'probability', 'iqr'];

/**
 * "Topic|key" → { group, text }. Ops not listed here get no hint (on purpose: see bearings).
 * A generator whose op covers several shapes (area of a parallelogram, a trapezium …) returns its
 * own `formulaHint: { group, text }` instead; withFormulaHint() applies both the same way.
 */
export const FORMULA_HINTS = {
    'Volume|prism':            { group: 'volume', text: ' Use $V = Ah$, where $A$ is the cross-section area.' },
    'Volume|cylinder':         { group: 'volume', text: ' Use $V = \\pi r^2 h$.' },
    'Volume|pyramid':          { group: 'volume', text: ' Use $V = \\frac{1}{3}Ah$, where $A$ is the base area.' },
    'Volume|cone':             { group: 'volume', text: ' Use $V = \\frac{1}{3}\\pi r^2 h$.' },
    'Volume|sphere':           { group: 'volume', text: ' Use $V = \\frac{4}{3}\\pi r^3$.' },
    // Cylinders, prisms and open-top solids all appear here, so the hint is the idea, not one formula.
    'Geometry|surface-area':   { group: 'surface-area', text: ' Add the area of every face the question includes.' },
    'Trigonometry|trig-ratios':      { group: 'trigonometry', text: SOHCAHTOA },
    'Trigonometry|find-side':        { group: 'trigonometry', text: SOHCAHTOA },
    'Trigonometry|find-angle':       { group: 'trigonometry', text: SOHCAHTOA },
    'Trigonometry|applications':     { group: 'trigonometry', text: SOHCAHTOA },
    'Trigonometry|elevation-depression': { group: 'trigonometry', text: SOHCAHTOA },
    'Trigonometry|sine-rule':   { group: 'trigonometry', text: ' Use $\\frac{a}{\\sin A} = \\frac{b}{\\sin B}$.' },
    'Trigonometry|cosine-rule': { group: 'trigonometry', text: ' Use $a^2 = b^2 + c^2 - 2bc\\cos A$.' },
    'Trigonometry|area-rule':   { group: 'trigonometry', text: ' Use $A = \\frac{1}{2}ab\\sin C$.' },
    'Probability|theoretical':  { group: 'probability', text: ' Use $P(\\text{event}) = \\frac{\\text{favourable outcomes}}{\\text{total outcomes}}$.' },
    'Probability|experimental': { group: 'probability', text: ' Use $P(\\text{event}) \\approx \\frac{\\text{frequency}}{\\text{number of trials}}$.' },
    'Probability|complementary':{ group: 'probability', text: ' Use $P(\\text{not }A) = 1 - P(A)$.' },
    'Statistics|iqr':           { group: 'iqr', text: ' Use $\\text{IQR} = Q_3 - Q_1$.' },
};

/**
 * The hint text for one question, or '' when its op has none or its group is off
 * at this difficulty.
 * @param {string} topic
 * @param {string} key          sub-op key
 * @param {string} difficulty   'Easy' | 'Medium' | 'Hard'
 * @param {object} showFormulas state.settings.showFormulas (per-group { easy, medium, hard })
 */
export function formulaHintFor(topic, key, difficulty, showFormulas, own = null) {
    const h = own || FORMULA_HINTS[`${topic}|${key}`];
    if (!h) return '';
    return showFormulas?.[h.group]?.[String(difficulty || '').toLowerCase()] ? h.text : '';
}

/**
 * Return the question with its hint added to the stem. A multiple-choice clue
 * keeps its "(A) …" lines last, so the hint goes in before them. The question's
 * own `formulaHint` (if any) wins over the table, and is never left on the output.
 */
// The table gives one formula per op, but some wordings already hand over part of it: a
// cylinder given by its base area is V = Ah, not V = πr²h, and a rectangular prism or cube
// is worked as length × width × height (the diagram's own label). Read the clue for those.
export function hintForClue(topic, key, clue) {
    const c = String(clue || '');
    if (topic === 'Volume' && key === 'cone' && /(Find its|Calculate the) (\{\{concept:)?slant height/i.test(c)) {
        return { group: 'volume', text: ' Use $l^2 = r^2 + h^2$.' };
    }
    if (topic === 'Volume' && (key === 'cylinder' || key === 'prism') && /base area|cross-sectional area|cross-section area/i.test(c)) {
        return { group: 'volume', text: key === 'cylinder' ? ' Use $V = Ah$, where $A$ is the base area.' : ' Use $V = Ah$, where $A$ is the cross-section area.' };
    }
    if (topic === 'Volume' && key === 'prism' && /rectangular prism|\bcube\b|\bbox\b|cuboid/i.test(c)) {
        return { group: 'volume', text: ' Use $V = l \\times w \\times h$.' };
    }
    return null;
}

export function withFormulaHint(q, topic, key, difficulty, showFormulas) {
    let own = null;
    if (q && q.formulaHint) {
        own = q.formulaHint;
        q = { ...q };
        delete q.formulaHint;
    }
    if (!own) own = hintForClue(topic, key, q?.clue);
    const hint = formulaHintFor(topic, key, difficulty, showFormulas, own);
    if (!hint || typeof q?.clue !== 'string' || q.clue.includes(hint.trim())) return q;
    const at = q.clue.indexOf('\n(A) ');
    const stem = (at >= 0 ? q.clue.slice(0, at) : q.clue).replace(/\s+$/, '');
    const ended = /[.?!:]$/.test(stem) ? stem : `${stem}.`;      // the hint is a sentence of its own
    const clue = ended + hint + (at >= 0 ? q.clue.slice(at) : '');
    return { ...q, clue };
}

/** The switch group of the hint this raw question can carry, or null when it has none. */
export function formulaHintGroup(q, topic, key) {
    const h = q?.formulaHint || hintForClue(topic, key, q?.clue) || FORMULA_HINTS[`${topic}|${key}`];
    return h?.group ?? null;
}

/**
 * Bring the questions already on the sheet into line with the hint switches: each one that can
 * carry a hint holds its clue both ways (finishQuestion sets `hintSwap: { group, on, other }`), so
 * turning a switch changes the wording and nothing else. Returns true if any clue changed.
 * @param {{ easy?: object[], medium?: object[], hard?: object[] }} sets
 * @param {object} showFormulas state.settings.showFormulas
 */
export function applyFormulaHints(sets, showFormulas) {
    let changed = false;
    for (const band of ['easy', 'medium', 'hard']) {
        for (const q of sets?.[band] || []) {
            if (!q?.hintSwap) continue;
            const on = !!showFormulas?.[q.hintSwap.group]?.[band];
            if (on === q.hintSwap.on) continue;
            const { group, other } = q.hintSwap;
            q.hintSwap = { group, on, other: q.clue };
            q.clue = other;
            changed = true;
        }
    }
    return changed;
}
