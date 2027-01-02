// core/checked.js — the "Programmatically checked" note on an answer key (preview and PDF).

/**
 * The teacher's note: how the answers were reached, and the sheet they belong to. '' when any
 * question is an AI draft, which these words would not describe, or when there is no question.
 * It says nothing about NESA or syllabus approval.
 */
export function checkedNote(questions, exportId = '') {
    if (!questions.length || questions.some(q => q.source === 'ai')) return '';
    return `Programmatically checked${exportId ? ` · Sheet ID ${exportId}` : ''}. Answers come from maths rules; check before use.`;
}
