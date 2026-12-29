// =============================================================
// core/savedSetups.js — A teacher's own named selections, kept in this browser
//
// A saved setup is a name plus the selection it held: stage, Path switch,
// topics, question types and outcome filter (the undo snapshot, minus the
// pages-per-difficulty setting). No account or billing is involved, so this
// works for everyone, and it is not Pro-gated.
//
// Stored under SETUPS_KEY in localStorage, separate from the main app state so
// the Reset button and config imports never touch it. Everything read back is
// checked the way sanitizeImportedState() checks an imported config: an entry
// that does not validate is dropped, not repaired.
//
// Pure logic: the storage object is passed in, so the module runs under Node
// (test/saved-setups.test.mjs).
// =============================================================
import { ALL_SUBTOPICS, SUB_OPS } from '../generators/mathsQuestionGen.js';
import { snapshotFrom } from './historyCore.js';
import { isSubOpAllowed } from '../generators/subOps.js';
import { STAGE_IDS, stageHasPath, stageHasCourses } from './stages.js';
import { validCourse } from './senior.js';

export const SETUPS_KEY = 'mathsSuiteSetupsV1';
export const MAX_SETUPS = 20;
export const SETUP_NAME_MAX = 60;

const ID_RE = /^[a-z0-9-]{1,40}$/i;
const STAGES = STAGE_IDS;
// Focus-area codes: MA4-INT-C-01, MA5-IND-P-02, Stage 1 to 3's MA1-RWN-01, MA2-RN-01, MA3-2DS-03, … and the shared MAO-WM-01.
const CODE_RE = /^(MA[45]-[A-Z]{2,4}-[CP]-\d{2}|MA[1-3]-[A-Z0-9]{2,4}-\d{2}|MAO-WM-01|(MST|MAV|ME1|ME2)-1[12]-(S[12]-)?\d{2}|MA-LS-\d{2}|N6-\d\.\d)$/;

const isPlainObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);

/** A selection snapshot from the live state, without pages per difficulty. */
export function setupSnapshotFrom(st) {
    const selection = snapshotFrom(st);
    delete selection.questionsPerSet;
    return selection;
}

/**
 * Check one stored selection. Returns the cleaned snapshot, or null when the
 * stage, a topic, an op key or a code is not one the app knows.
 */
export function sanitiseSelection(raw) {
    if (!isPlainObject(raw)) return null;
    if (!STAGES.includes(raw.stage)) return null;

    const selectedTopics = {};
    if (!isPlainObject(raw.selectedTopics)) return null;
    for (const [topic, on] of Object.entries(raw.selectedTopics)) {
        if (!ALL_SUBTOPICS.includes(topic) || typeof on !== 'boolean') continue;
        selectedTopics[topic] = on;
    }

    const selectedSubOps = {};
    if (raw.selectedSubOps !== undefined && !isPlainObject(raw.selectedSubOps)) return null;
    for (const [topic, keys] of Object.entries(raw.selectedSubOps ?? {})) {
        const known = (SUB_OPS[topic] ?? []).map(op => op.key);
        if (!known.length || !Array.isArray(keys)) continue;
        selectedSubOps[topic] = keys.filter(k => typeof k === 'string' && known.includes(k));
    }

    const selectedOutcomes = {};
    if (raw.selectedOutcomes !== undefined && !isPlainObject(raw.selectedOutcomes)) return null;
    for (const [code, on] of Object.entries(raw.selectedOutcomes ?? {})) {
        if (CODE_RE.test(code) && typeof on === 'boolean') selectedOutcomes[code] = on;
    }

    return {
        selectedTopics,
        selectedSubOps,
        stage: raw.stage,
        // Only a stage with courses keeps one, so other setups leave it alone.
        ...(stageHasCourses(raw.stage) && { course: validCourse(raw.course) }),
        includePath: stageHasPath(raw.stage) && raw.includePath === true,
        selectedOutcomes,
    };
}

/**
 * The question types a selection ticks that its stage does not offer, as
 * "Topic: label (reason)" strings. Only topics the selection ticks count. A Stage 4
 * review op ticked in Stage 5 is offered, so it is not listed.
 */
export function hiddenSubOpsIn(selection) {
    const out = [];
    const stage = selection?.stage;
    const includePath = selection?.includePath === true;
    for (const [topic, keys] of Object.entries(selection?.selectedSubOps ?? {})) {
        if (!selection?.selectedTopics?.[topic] || !Array.isArray(keys)) continue;
        for (const key of keys) {
            const op = (SUB_OPS[topic] ?? []).find(o => o.key === key);
            if (!op || isSubOpAllowed(op, stage, includePath, true)) continue;
            const reason = op.pathway === 'path' && !includePath ? 'Path only'
                : op.stages?.length === 1 && op.stages[0] === 'Stage 5' ? 'Stage 5 only'
                : 'not offered at this stage';
            out.push(`${topic}: ${op.label} (${reason})`);
        }
    }
    return out;
}

/** Check one stored setup entry. Returns the cleaned setup, or null. */
export function sanitiseSetup(raw) {
    if (!isPlainObject(raw)) return null;
    if (typeof raw.id !== 'string' || !ID_RE.test(raw.id)) return null;
    if (typeof raw.name !== 'string') return null;
    const name = raw.name.trim().slice(0, SETUP_NAME_MAX);
    if (!name) return null;
    const selection = sanitiseSelection(raw.selection);
    if (!selection) return null;
    const savedAt = Number.isFinite(raw.savedAt) ? raw.savedAt : 0;
    return { id: raw.id, name, savedAt, selection };
}

/** Check a whole stored list: invalid entries are dropped, the newest MAX_SETUPS kept. */
export function sanitiseSetups(raw) {
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    const out = [];
    for (const entry of raw) {
        const setup = sanitiseSetup(entry);
        if (!setup || seen.has(setup.id)) continue;
        seen.add(setup.id);
        out.push(setup);
    }
    out.sort((a, b) => b.savedAt - a.savedAt);
    return out.slice(0, MAX_SETUPS);
}

/** Read the saved list from storage. A missing, blocked or corrupt entry reads as an empty list. */
export function readSetups(storage) {
    try {
        const raw = storage?.getItem(SETUPS_KEY);
        return raw ? sanitiseSetups(JSON.parse(raw)) : [];
    } catch {
        return [];
    }
}

/** Write the list to storage. Returns false when the browser refuses (full, blocked). */
export function writeSetups(storage, list) {
    try {
        storage.setItem(SETUPS_KEY, JSON.stringify(sanitiseSetups(list)));
        return true;
    } catch {
        return false;
    }
}

function newId(now, existing) {
    let id;
    do {
        id = now.toString(36) + Math.random().toString(36).slice(2, 8);
    } while (existing.some(s => s.id === id));
    return id;
}

/**
 * Save a selection under `name`. A name already in use (ignoring case and
 * spaces at the ends) is overwritten in place. Returns the new list, the saved
 * setup and whether an existing one was replaced.
 */
export function saveSetup(list, name, selection, now = Date.now()) {
    const clean = sanitiseSetups(list);
    const trimmed = String(name ?? '').trim().slice(0, SETUP_NAME_MAX);
    const selectionClean = sanitiseSelection(selection);
    if (!trimmed || !selectionClean) return { list: clean, setup: null, replaced: false };

    const key = trimmed.toLowerCase();
    const match = clean.find(s => s.name.toLowerCase() === key);
    const setup = { id: match ? match.id : newId(now, clean), name: trimmed, savedAt: now, selection: selectionClean };
    const others = clean.filter(s => s !== match);
    return { list: sanitiseSetups([setup, ...others]), setup, replaced: !!match };
}

/** The list without the setup with this id. */
export function deleteSetup(list, id) {
    return sanitiseSetups(list).filter(s => s.id !== id);
}
