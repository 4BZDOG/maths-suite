// =============================================================
// core/aiDrafts.js — which skills a draft request asks for, where kept drafts
// go on the worksheet, and what a failed request says to the teacher.
//
// Pure: the dialog (ui/aiDialog.js) calls these, and the tests run them under
// Node. A kept draft is locked to the current stage, Path setting and skills
// (core/locks.js), so the next Generate keeps it, as it keeps a locked question.
// =============================================================

import { SUB_OPS, defaultSubOpKeys, isSubOpActive } from '../generators/subOps.js';
import { lockScopeOf } from './locks.js';
import { AI_MAX_SKILLS } from './aiQuestions.js';

/**
 * Every skill the teacher has ticked that is offered at this stage and Path setting,
 * in sidebar order. A review skill (Stage 4 content in Stage 5) is left out, as the
 * worker would refuse it anyway.
 * @returns {{topic: string, key: string}[]}
 */
export function aiSkillsAll({ selectedTopics = {}, selectedSubOps = {}, stage, includePath }) {
    const out = [];
    for (const topic of Object.keys(selectedTopics)) {
        if (!selectedTopics[topic] || !SUB_OPS[topic]) continue;
        const keys = selectedSubOps[topic] ?? defaultSubOpKeys(topic, stage, includePath);
        for (const key of keys) {
            const op = SUB_OPS[topic].find(o => o.key === key);
            if (op && isSubOpActive(op, stage, includePath)) out.push({ topic, key });
        }
    }
    return out;
}

/** The skills a request sends: the first AI_MAX_SKILLS of aiSkillsAll(). */
export function aiSkillsFor(args) {
    return aiSkillsAll(args).slice(0, AI_MAX_SKILLS);
}

/**
 * Put kept drafts for one level into the sets. Each draft takes the next unlocked
 * slot in order; any left over are added to the end. Each draft is locked to the
 * current scope, so Generate keeps it. Returns new arrays: the input is not changed.
 * @param {object} sets         - { easy, medium, hard } as in state.generatedSets
 * @param {string} difficulty   - 'Easy' | 'Medium' | 'Hard'
 * @param {object[]} drafts     - worksheet-shape questions from the worker
 * @param {{stage: string, includePath: boolean, category?: (topic: string) => (string|null)}} opts
 * @returns {{sets: object, replaced: number, added: number}}
 */
export function placeDrafts(sets, difficulty, drafts, { stage, includePath, category = () => null }) {
    const key = difficulty.toLowerCase();
    const next = (sets[key] ?? []).slice();
    const scope = lockScopeOf({ stage, includePath });
    const placed = drafts.map(d => ({ ...d, category: category(d.topic), _locked: true, _lockScope: scope }));
    let replaced = 0;
    let added = 0;
    let k = 0;
    for (let i = 0; i < next.length && k < placed.length; i++) {
        if (next[i]?._locked) continue;
        next[i] = placed[k++];
        replaced++;
    }
    while (k < placed.length) {
        next.push(placed[k++]);
        added++;
    }
    return { sets: { ...sets, [key]: next }, replaced, added };
}

/** What the teacher reads when a draft request fails, from the HTTP status and the worker's error code. */
export function aiErrorMessage(status, body) {
    const code = body?.error;
    if (status === 403) return 'Generate with AI is a Pro feature. Plan and usage shows what Pro includes.';
    if (status === 401) return 'Sign in again to use Generate with AI.';
    if (status === 429 && code === 'ai_limit') {
        return body.window === 'month'
            ? "You have used this month's AI requests. The allowance resets on the 1st, Sydney time."
            : "You have used today's AI requests. The allowance resets at midnight, Sydney time.";
    }
    if (status === 429 && code === 'budget_exhausted') return 'AI drafting is paused for this month. It starts again next month.';
    if (status === 503) return 'AI drafting is not available yet.';
    if (status === 400) return 'The skills or level could not be sent. Check the ticked skills and try again.';
    if (status === 504) return 'The AI service took too long to answer. Try again.';
    return 'The AI service did not answer. Try again.';
}
