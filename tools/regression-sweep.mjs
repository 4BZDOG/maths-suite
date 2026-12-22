#!/usr/bin/env node
// =============================================================
// tools/regression-sweep.mjs — report on the output regression sweep.
//
//   npm run check:regression
//
// Prints what the sweep checked, every known failure and how often it still
// occurs, and any finding that no known-failure entry covers. Exits 1 on an
// unexpected finding or an entry that no longer matches (the same rules as
// test/pdf-regression.test.mjs). Pass --verbose to list every finding.
// =============================================================
import { readFileSync } from 'node:fs';
import { sweep, matches, unexpectedFindings, unusedAllowances, MODES } from '../test/regression/sweep.mjs';

const verbose = process.argv.includes('--verbose');
const known = JSON.parse(readFileSync(new URL('../test/regression/known-failures.json', import.meta.url), 'utf8'));

const t0 = Date.now();
const runs = sweep();
const findings = runs.flatMap(r => r.findings);
const totals = runs.reduce((a, r) => { for (const k of Object.keys(r.stats)) a[k] = (a[k] || 0) + r.stats[k]; return a; }, {});

console.log(`Output regression sweep: ${runs.length} exports in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
console.log(`  modes: ${Object.keys(MODES).join(', ')} (20 seeds each), plus fixed single-topic review exports`);
console.log(`  checked: ${totals.pages} pages, ${totals.copies} sets, ${totals.questions} questions, ${totals.diagrams} diagrams, ${totals.triangles} triangles, ${totals.centNotes} "nearest cent" notes, ${totals.previews} previews compared with the PDF`);

console.log('\nKnown failures (still occurring / entry):');
for (const a of known) {
    const n = findings.filter(f => matches(a, f)).length;
    const label = `${a.check}${a.match ? ` "${a.match}"` : ''}`;
    console.log(`  ${String(n).padStart(5)}  ${label}`);
    if (verbose) console.log(`         ${a.issue}`);
}

const unexpected = unexpectedFindings(findings, known);
const unused = unusedAllowances(findings, known);
console.log(`\nUnexpected findings: ${unexpected.length}`);
for (const f of (verbose ? unexpected : unexpected.slice(0, 30))) console.log(`  - [${f.check}] ${f.where}: ${f.detail}`);
if (!verbose && unexpected.length > 30) console.log(`  … ${unexpected.length - 30} more (use --verbose)`);

if (unused.length) {
    console.log(`\nKnown failures that no longer occur (delete them from test/regression/known-failures.json):`);
    for (const a of unused) console.log(`  - ${a.check}${a.match ? ` "${a.match}"` : ''}`);
}

const failed = unexpected.length > 0 || unused.length > 0;
console.log(failed ? '\nFAILED' : '\nOK');
process.exitCode = failed ? 1 : 0;
