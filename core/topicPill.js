// =============================================================
// core/topicPill.js — the topic name printed on one question's pill.
//
// A sidebar topic can hold more than one syllabus idea ("Length and Perimeter" holds
// position and angles too, because NESA groups them as Geometric measure), so the pill
// names the question's own skill where the topic name would mislead.
// =============================================================

const BY_OP = {
    'Algebra': { solve: 'Equations' },
    'Length and Perimeter': { position: 'Position', angles: 'Angles', 'fraction-length': 'Fractions of Length' },
    'Whole Numbers': { decimals: 'Decimals', negatives: 'Negative Numbers', percentages: 'Percentages', factors: 'Factors and Primes' },
    'Primary 3D Shapes': { capacity: 'Volume and Capacity', volume: 'Volume and Capacity' },
};

/** The pill's text for a question ({ topic, subOp }). */
export function topicPill(item) {
    return BY_OP[item.topic]?.[item.subOp] ?? String(item.topic || '').replace(/^(Primary|(?:Std|Adv|Ext|Num) \d+|Life) /, '');
}
