import test from 'node:test';
import assert from 'node:assert/strict';
import { TAX_YEAR, TAX_BRACKETS, TAX_ROWS } from '../core/taxRates.js';
import { residentTax } from '../generators/exam/finance.js';

// The figures as the ATO publishes them for the year named on the table.
test('resident tax table matches the published 2026–27 rates', () => {
    assert.equal(TAX_YEAR, '2026–27');
    assert.deepEqual(TAX_ROWS, [
        ['0 – 18 200', '0', '0'],
        ['18 201 – 45 000', '0', '15'],
        ['45 001 – 135 000', '4 020', '30'],
        ['135 001 – 190 000', '31 020', '37'],
        ['190 001 and over', '51 370', '45'],
    ]);
});

test('tax at the top of each band equals the base tax of the next band', () => {
    assert.equal(residentTax(18200), 0);
    for (const b of TAX_BRACKETS.slice(1)) assert.equal(residentTax(b.thr), b.base);
    assert.equal(residentTax(200000), 55870);
});
