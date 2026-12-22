// The Workers runtime only accepts functions, classes and handler objects as the
// named exports of the worker's entry module. A plain value such as a string
// stops the worker from starting ("Incorrect type for map entry"), so every
// named export of stripe-worker/index.js must be a function.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as workerModule from '../stripe-worker/index.js';

test('worker entry module: every named export is a function (the Workers runtime rejects other values)', () => {
    const names = Object.keys(workerModule).filter(name => name !== 'default');
    assert.ok(names.length > 0, 'the module exports some helpers for the unit tests');
    for (const name of names) {
        assert.equal(typeof workerModule[name], 'function', `export ${name} must be a function, not ${typeof workerModule[name]}`);
    }
});
