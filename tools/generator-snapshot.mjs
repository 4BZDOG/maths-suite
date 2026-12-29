// =============================================================
// tools/generator-snapshot.mjs — a fingerprint of the question generators' output.
//
// Every sub-op is generated at Easy, Medium and Hard, in each stage mode where
// it is allowed (Stage 4, Stage 5, Stage 5 with Path), for two seeds, twelve
// questions each. Each sub-op × mode gets one hash of every question it made.
// A few mixed-topic worksheets (generateSetBands across many topics) are hashed
// too, so the dispatcher's topic plan and variety rules are covered.
//
// test/generator-snapshot.test.mjs compares this against
// test/fixtures/generator-snapshot.json, so a refactor that only moves code can
// prove it changed no question. When you mean to change output (new wording,
// new sub-op, a fix), rewrite the fixture:
//   npm run snapshot:update
// =============================================================
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { generateMathsQuestions, generateSetBands, SUB_OPS } from '../generators/mathsQuestionGen.js';
import { isSubOpAllowed } from '../generators/subOps.js';

export const FIXTURE_URL = new URL('../test/fixtures/generator-snapshot.json', import.meta.url);

const DIFFS = ['Easy', 'Medium', 'Hard'];
const SEEDS = [1, 2];
const COUNT = 12;
const MODES = [
    { id: 'S4', stage: 'Stage 4', includePath: false },
    { id: 'S5', stage: 'Stage 5', includePath: false },
    { id: 'S5P', stage: 'Stage 5', includePath: true },
    { id: 'S1', stage: 'Stage 1', includePath: false },
    { id: 'S2', stage: 'Stage 2', includePath: false },
    { id: 'S3', stage: 'Stage 3', includePath: false },
    { id: 'S6', stage: 'Stage 6', includePath: false },
];
const MIXED = [
    { id: 'mixed:S4', stage: 'Stage 4', includePath: false, seeds: [101, 202] },
    { id: 'mixed:S5P', stage: 'Stage 5', includePath: true, seeds: [303, 404] },
];

// `hintSwap` holds the same clue with its formula hint switched on, so it is not part of the output compared here.
const text = (sets) => JSON.stringify(sets, (key, value) => (key === 'hintSwap' ? undefined : value));
const digest = (h) => h.digest('hex').slice(0, 16);

/** { "Topic|op|mode": hash, …, "mixed:…": hash } for the current generator code. */
export function snapshotHashes() {
    const out = {};
    for (const [topic, ops] of Object.entries(SUB_OPS)) {
        for (const op of ops) {
            for (const mode of MODES) {
                // A Stage 4 review op is allowed in Stage 5 when named, as the sidebar does.
                if (!isSubOpAllowed(op, mode.stage, mode.includePath, true)) continue;
                const h = createHash('sha256');
                for (const difficulty of DIFFS) {
                    for (const seed of SEEDS) {
                        const qs = generateMathsQuestions({
                            subTopics: [topic], subOpsFilter: { [topic]: [op.key] },
                            difficulty, count: COUNT, seed, stage: mode.stage, includePath: mode.includePath,
                        });
                        h.update(text(qs));
                    }
                }
                out[`${topic}|${op.key}|${mode.id}`] = digest(h);
            }
        }
    }
    for (const mix of MIXED) {
        const topics = Object.keys(SUB_OPS);
        const h = createHash('sha256');
        for (const seed of mix.seeds) {
            const { easy, medium, hard } = generateSetBands({
                subTopics: topics, subOpsFilter: null, count: 24, seed,
                stage: mix.stage, includePath: mix.includePath,
            });
            h.update(text([easy, medium, hard]));
        }
        out[mix.id] = digest(h);
    }
    return out;
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
    const hashes = snapshotHashes();
    if (process.argv.includes('--update')) {
        writeFileSync(FIXTURE_URL, JSON.stringify(hashes, null, 1) + '\n');
        console.log(`Wrote ${Object.keys(hashes).length} hashes to test/fixtures/generator-snapshot.json`);
    } else {
        console.log(JSON.stringify(hashes, null, 1));
    }
}
