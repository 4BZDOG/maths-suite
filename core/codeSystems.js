// =============================================================
// core/codeSystems.js — the curriculum code systems shown beside each NESA
// focus area, on the worksheet (preview, answer key and PDF) and in the sidebar.
//
// Each system maps a NESA focus-area code to its own codes. NESA is the
// identity map; the Australian Curriculum uses core/acara.js. To add another
// state's codes, add one entry to CODE_SYSTEMS with its own `codesFor`. The
// sidebar switches, the worksheet chips, the key and the PDF all read this list.
//
// Visibility is per system and per scope: 'worksheet' (preview, key and PDF)
// and 'sidebar' (outcome list and topic chips). settings.codeVisibility holds
// the saved choices. A missing choice counts as on. The old NESA-mode switch
// (settings.nesaMode === false) still turns NESA off until a choice is saved.
// =============================================================
import { acCodesFor, acLabelFor, acTitleFor } from './acara.js';

export const CODE_SCOPES = ['worksheet', 'sidebar'];

/**
 * One entry per code system.
 *   id           key in settings.codeVisibility (persisted; never rename)
 *   name         switch label
 *   prefix       sidebar line prefix, e.g. "ACARA v9.0: AC9M7N04"
 *   chipClass    modifier class on each chip ('' for NESA; '--ac' for ACARA,
 *                matching the existing `.q-outcome-chip--ac` styles)
 *   codesFor     NESA focus-area code → this system's codes ([] when none)
 *   label        codes → chip text
 *   title        (codes, nesaTitle) → hover text
 */
export const CODE_SYSTEMS = [
    {
        id: 'nesa',
        name: 'NESA',
        prefix: 'NESA',
        chipClass: '',
        codesFor: code => (code ? [code] : []),
        label: codes => codes.join(' '),
        title: (_codes, nesaTitle) => nesaTitle,
    },
    {
        id: 'acara',
        name: 'Australian Curriculum',
        prefix: 'ACARA v9.0',
        chipClass: '--ac',
        codesFor: code => acCodesFor(code),
        label: acLabelFor,
        title: codes => acTitleFor(codes),
    },
];

/** Is a code system switched on for a scope? Defaults to on. */
export function codeVisible(settings, systemId, scope) {
    const saved = settings?.codeVisibility?.[systemId]?.[scope];
    if (typeof saved === 'boolean') return saved;
    if (systemId === 'nesa' && settings?.nesaMode === false) return false;
    return true;
}

/** True when at least one code system is switched on for a scope. */
export function anyCodeVisible(settings, scope, systems = CODE_SYSTEMS) {
    return systems.some(s => codeVisible(settings, s.id, scope));
}

/**
 * The chips to draw for one NESA focus-area code in a scope, in system order.
 * Each chip: { systemId, prefix, chipClass, text, title }. A system with no codes for
 * this focus area draws nothing; an uncoded area still shows its NESA chip.
 *
 * @param {string} nesaCode
 * @param {object} settings  state.settings (or the PDF's cfg)
 * @param {'worksheet'|'sidebar'} scope
 * @param {{ systems?: object[], nesaTitle?: string }} [opts]
 */
export function codeChipsFor(nesaCode, settings, scope, { systems = CODE_SYSTEMS, nesaTitle = '' } = {}) {
    const chips = [];
    for (const sys of systems) {
        if (!codeVisible(settings, sys.id, scope)) continue;
        const codes = sys.codesFor(nesaCode);
        if (!codes.length) continue;
        chips.push({
            systemId: sys.id,
            prefix: sys.prefix,
            chipClass: sys.chipClass,
            text: sys.label(codes),
            title: sys.title(codes, nesaTitle),
        });
    }
    return chips;
}
