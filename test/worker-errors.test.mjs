import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../stripe-worker/index.js';

test('a storage failure inside a route answers 500 with CORS headers', async t => {
    t.mock.method(console, 'error', () => {});
    const down = async () => { throw new Error('storage down'); };
    const env = { JWT_SECRET: 'x'.repeat(32), APP_URL: 'https://app.example', SUBSCRIPTIONS: { get: down, put: down, delete: down } };
    const res = await worker.fetch(new Request('https://w.example/api/identity', {
        method: 'POST', headers: { Origin: 'https://app.example', 'CF-Connecting-IP': '203.0.113.1' },
    }), env);
    assert.equal(res.status, 500);
    assert.equal(res.headers.get('Access-Control-Allow-Origin'), 'https://app.example');
    assert.deepEqual(await res.json(), { error: 'Internal server error' });
});
