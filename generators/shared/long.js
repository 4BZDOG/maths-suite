// =============================================================
// generators/shared/long.js — the long questions of a Year 12 course: several parts on one situation,
// each with its marks, its working and a marking guide with one line for each mark.
// =============================================================

const plural = (m) => `(${m}\u00a0mark${m === 1 ? '' : 's'})`;

/**
 * A question in parts. Each part is [ask, answer, work, guide]: `work` is a list of lines, `guide` a list with
 * one entry for each mark. An answer of null is a proof or an explanation that is complete in the working.
 * partMarks tells core/marks.js which lines of the working the marks of each part belong to.
 */
export function long(stem, parts, more = {}) {
    const label = (i) => `(${'abcde'[i]}) `, partMarks = parts.map(p => p[3].length);
    const shownAs = parts.map(([, a], i) => label(i) + (a ?? 'See the working'));
    return {
        clue: [stem, ...parts.map(([ask], i) => `${label(i)}${ask} ${plural(partMarks[i])}`)].join('\n'),
        answer: shownAs.join('; ').replace(/\$/g, ''), answerDisplay: shownAs.join('\n'),
        worked: parts.map(([, , work], i) => label(i) + [].concat(work).join('\n')).join('\n'),
        marks: partMarks.reduce((a, b) => a + b, 0), partMarks,
        guide: parts.flatMap(([, , , g], i) => g.map(line => label(i) + line)),
        ...more,
    };
}

/** A sub-topic's table with the named Hard kinds moved down to Medium, and with long questions added to Hard. `Long` names them for seniorTopic(). */
export function levelled(table, down = [], more = []) {
    const moved = table.Hard.filter(k => down.includes(k.name));
    if (moved.length !== down.length) throw new Error(`no Hard kind called ${down.filter(d => !moved.some(k => k.name === d)).join(', ')}`);
    return { ...table, Medium: [...table.Medium, ...moved], Hard: [...table.Hard.filter(k => !moved.includes(k)), ...more], ...(more.length && { Long: more }) };
}
