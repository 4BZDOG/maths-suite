// payments/aiClient.js: the request the app sends and the replies it reads. The
// fetch is stubbed; no network. And the dialog's element ids match the markup, so
// a renamed id fails here rather than silently doing nothing in the browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { requestAiDrafts } from '../payments/aiClient.js';

const REQUEST = { stage: 'Stage 4', includePath: false, difficulty: 'Easy', count: 3, subOps: [{ topic: 'Integers', key: 'add' }] };

test('requestAiDrafts posts the request with the Bearer token to the worker route', async () => {
    let seen;
    const fetchImpl = async (url, init) => { seen = { url, init }; return new Response(JSON.stringify({ questions: [], rejected: [] }), { status: 200 }); };
    const out = await requestAiDrafts({ workerUrl: 'https://worker.example', token: 'tok.en', request: REQUEST, fetchImpl });
    assert.equal(out.ok, true);
    assert.equal(seen.url, 'https://worker.example/api/ai/questions');
    assert.equal(seen.init.method, 'POST');
    assert.equal(seen.init.headers.Authorization, 'Bearer tok.en');
    assert.deepEqual(JSON.parse(seen.init.body), REQUEST);
});

test('a refusal is returned with its status and the worker code, not thrown', async () => {
    const fetchImpl = async () => new Response(JSON.stringify({ error: 'ai_limit', window: 'day' }), { status: 429 });
    const out = await requestAiDrafts({ workerUrl: 'https://w', token: 't', request: REQUEST, fetchImpl });
    assert.deepEqual(out, { ok: false, status: 429, body: { error: 'ai_limit', window: 'day' } });
});

test('a reply that is not JSON gives a null body', async () => {
    const fetchImpl = async () => new Response('<html>', { status: 502 });
    const out = await requestAiDrafts({ workerUrl: 'https://w', token: 't', request: REQUEST, fetchImpl });
    assert.equal(out.status, 502);
    assert.equal(out.body, null);
});

test('a network failure resolves with status 0', async () => {
    const fetchImpl = async () => { throw new TypeError('fetch failed'); };
    const out = await requestAiDrafts({ workerUrl: 'https://w', token: 't', request: REQUEST, fetchImpl });
    assert.equal(out.status, 0);
    assert.equal(out.ok, false);
});

test('nothing is sent without a worker URL or a token', async () => {
    let calls = 0;
    const fetchImpl = async () => { calls++; return new Response('{}'); };
    const noUrl = await requestAiDrafts({ workerUrl: '', token: 't', request: REQUEST, fetchImpl });
    const noToken = await requestAiDrafts({ workerUrl: 'https://w', token: null, request: REQUEST, fetchImpl });
    assert.equal(noUrl.status, 0);
    assert.equal(noToken.status, 401);
    assert.equal(calls, 0);
});

test('every element id the dialog looks up exists in the page', () => {
    const js = readFileSync(new URL('../ui/aiDialog.js', import.meta.url), 'utf8');
    const html = readFileSync(new URL('../puzzle-suite.html', import.meta.url), 'utf8');
    const ids = new Set([...js.matchAll(/\$\('([^']+)'\)/g)].map(m => m[1]));
    ids.add('btn-ai-generate');
    assert.ok(ids.size >= 10, 'the dialog looks up its elements');
    for (const id of ids) {
        assert.ok(html.includes(`id="${id}"`), `puzzle-suite.html has id="${id}"`);
    }
});
