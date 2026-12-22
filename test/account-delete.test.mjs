// Account deletion: POST /api/account/delete, with mocked KV and a stubbed Stripe.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import worker, { signJwt, weekKey, sydneyMonthKey, findOrCreateAccount } from '../stripe-worker/index.js';

const SECRET         = 'test-secret-not-real-0123456789abcdef';
const WEBHOOK_SECRET = 'whsec_placeholder';
const ACCT           = 'acct:11111111-1111-4111-8111-111111111111';
const ANON           = 'anon:22222222-2222-4222-8222-222222222222';
const CUS            = 'cus_test_1';
const EMAIL          = 'teacher@example.test';

function mockKV() {
    const m = new Map();
    return {
        m,
        async get(k) { return m.has(k) ? m.get(k) : null; },
        async put(k, v) { m.set(k, v); },
        async delete(k) { m.delete(k); },
    };
}

// The worker stores JSON strings in KV, so the fixtures are written the same way.
function seed(kv, key, value) { kv.m.set(key, JSON.stringify(value)); }

function mkEnv(kv = mockKV()) {
    return {
        JWT_SECRET: SECRET,
        STRIPE_SECRET_KEY: 'sk_test_placeholder',
        STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
        PRICE_PRO_MONTHLY: 'price_m',
        PRICE_PRO_YEARLY: 'price_y',
        APP_URL: 'https://app.example.test',
        SUBSCRIPTIONS: kv,
    };
}

function call(env, method, path, { token, body, headers: extra = {} } = {}) {
    const headers = { 'Content-Type': 'application/json', ...extra };
    if (token) headers.Authorization = `Bearer ${token}`;
    return worker.fetch(new Request(`https://worker.test${path}`, {
        method, headers, body: body === undefined ? undefined : JSON.stringify(body),
    }), env);
}

async function tokenFor(userId, tier = 'pro') {
    return signJwt({ userId, tier, customerId: CUS }, Date.now() + 60 * 60 * 1000, SECRET);
}

function ownSub(id = 'sub_own', status = 'active') {
    return { id, object: 'subscription', status, customer: CUS, metadata: { app: 'maths-suite' }, items: { data: [] } };
}

// An account with a Pro subscription, a Google identity, an anonymous browser
// that signed in, and this week's and month's copy counts.
function seedAccount(kv) {
    const now = new Date();
    seed(kv, `account:${ACCT}`, { email: EMAIL, providers: ['google'], createdAt: 1 });
    seed(kv, `email:${EMAIL}`, { userId: ACCT });
    seed(kv, 'ident:google:sub-123', { userId: ACCT });
    seed(kv, `user:${ACCT}`, { customerId: CUS, tier: 'pro' });
    seed(kv, `customer:${CUS}`, { userId: ACCT, customerId: CUS, tier: 'pro', subscriptionId: 'sub_own', status: 'active' });
    seed(kv, `links:${ACCT}`, { idents: ['google:sub-123'], aliases: [ANON] });
    seed(kv, `alias:${ANON}`, { to: ACCT });
    seed(kv, `user:${ANON}`, { customerId: CUS, tier: 'pro' });
    seed(kv, `copies:${ACCT}:w:${weekKey(now)}`, { count: 4 });
    seed(kv, `copies:${ACCT}:m:${sydneyMonthKey(now)}`, { count: 9 });
    seed(kv, `worked:${ACCT}:w:${weekKey(now)}`, { count: 2 });
    return now;
}

function accountKeys(now) {
    return [
        `account:${ACCT}`, `email:${EMAIL}`, 'ident:google:sub-123', `user:${ACCT}`,
        `customer:${CUS}`, `links:${ACCT}`, `alias:${ANON}`, `user:${ANON}`,
        `copies:${ACCT}:w:${weekKey(now)}`, `copies:${ACCT}:m:${sydneyMonthKey(now)}`,
        `worked:${ACCT}:w:${weekKey(now)}`,
    ];
}

let stripe;
const realFetch = globalThis.fetch;
beforeEach(() => {
    stripe = { subs: [], failDelete: false, hasMore: false, calls: [] };
    globalThis.fetch = async (url, init = {}) => {
        const u = String(url);
        const method = init.method ?? 'GET';
        stripe.calls.push({ method, url: u });
        if (method === 'GET' && u.includes('/v1/subscriptions?')) {
            return new Response(JSON.stringify({ object: 'list', data: stripe.subs, has_more: stripe.hasMore }), { status: 200 });
        }
        if (method === 'DELETE' && u.includes('/v1/subscriptions/')) {
            if (stripe.failDelete) return new Response(JSON.stringify({ error: { message: 'Stripe is down' } }), { status: 500 });
            const id = u.split('/').pop();
            return new Response(JSON.stringify({ id, object: 'subscription', status: 'canceled' }), { status: 200 });
        }
        return new Response(JSON.stringify({ error: { message: `unexpected ${method} ${u}` } }), { status: 500 });
    };
});
afterEach(() => { globalThis.fetch = realFetch; });

test('delete: needs a signed-in token', async () => {
    const kv = mockKV(); seedAccount(kv); const env = mkEnv(kv);
    const r = await call(env, 'POST', '/api/account/delete', { body: { confirm: 'DELETE' } });
    assert.equal(r.status, 401);
    assert.ok(kv.m.has(`account:${ACCT}`), 'nothing is removed');
});

test('delete: an anonymous browser that never signed in has no account to delete', async () => {
    const kv = mockKV(); seedAccount(kv); const env = mkEnv(kv);
    const neverSignedIn = 'anon:33333333-3333-4333-8333-333333333333';
    const r = await call(env, 'POST', '/api/account/delete', { token: await tokenFor(neverSignedIn, 'free'), body: { confirm: 'DELETE' } });
    assert.equal(r.status, 400);
    assert.equal(stripe.calls.length, 0, 'Stripe is not called');
});

test('delete: refuses unless the body says DELETE, and then changes nothing', async () => {
    const kv = mockKV(); const now = seedAccount(kv); const env = mkEnv(kv);
    const token = await tokenFor(ACCT);
    for (const body of [undefined, {}, { confirm: 'delete' }, { confirm: 'yes' }]) {
        const r = await call(env, 'POST', '/api/account/delete', { token, body });
        assert.equal(r.status, 400, `body ${JSON.stringify(body)} is refused`);
    }
    assert.equal(stripe.calls.length, 0, 'Stripe is not called');
    for (const key of accountKeys(now)) assert.ok(kv.m.has(key), `${key} is kept`);
});

test('delete: cancels the Pro subscription, removes the account and its data, and leaves other apps alone', async () => {
    const kv = mockKV(); const now = seedAccount(kv); const env = mkEnv(kv);
    stripe.subs = [
        ownSub('sub_own', 'active'),
        { id: 'sub_puzzle', object: 'subscription', status: 'active', customer: CUS, metadata: { app: 'puzzle-suite' }, items: { data: [] } },
    ];
    const r = await call(env, 'POST', '/api/account/delete', { token: await tokenFor(ACCT), body: { confirm: 'DELETE' } });
    assert.equal(r.status, 200);
    const body = await r.json();
    assert.equal(body.deleted, true);
    assert.equal(body.cancelledSubscriptions, 1);
    assert.equal(body.stripeRecordsKept, true, 'Stripe keeps its own records, and the response says so');

    const deletes = stripe.calls.filter(c => c.method === 'DELETE');
    assert.equal(deletes.length, 1, 'only one subscription is cancelled');
    assert.ok(deletes[0].url.endsWith('/v1/subscriptions/sub_own'));

    for (const key of accountKeys(now)) assert.ok(!kv.m.has(key), `${key} is removed`);
    assert.ok(kv.m.has(`deleted:${ACCT}`), 'the account is marked deleted');
});

test('delete: the old token stops working straight away', async () => {
    const kv = mockKV(); seedAccount(kv); const env = mkEnv(kv);
    const token = await tokenFor(ACCT);
    const r = await call(env, 'POST', '/api/account/delete', { token, body: { confirm: 'DELETE' } });
    assert.equal(r.status, 200);
    assert.equal((await call(env, 'GET', '/api/me', { token })).status, 401);
    assert.equal((await call(env, 'GET', '/api/copies', { token })).status, 401);
    assert.equal((await call(env, 'POST', '/api/portal', { token, body: {} })).status, 401);
});

test('delete: a Stripe failure changes nothing, and a retry finishes the job', async () => {
    const kv = mockKV(); const now = seedAccount(kv); const env = mkEnv(kv);
    const token = await tokenFor(ACCT);
    stripe.subs = [ownSub('sub_own', 'active')];
    stripe.failDelete = true;
    const failed = await call(env, 'POST', '/api/account/delete', { token, body: { confirm: 'DELETE' } });
    assert.equal(failed.status, 502);
    assert.ok((await failed.json()).error.includes('Nothing was deleted'));
    for (const key of accountKeys(now)) assert.ok(kv.m.has(key), `${key} is kept after a failure`);
    assert.ok(!kv.m.has(`deleted:${ACCT}`));

    stripe.failDelete = false;
    const retry = await call(env, 'POST', '/api/account/delete', { token, body: { confirm: 'DELETE' } });
    assert.equal(retry.status, 200);
    for (const key of accountKeys(now)) assert.ok(!kv.m.has(key), `${key} is removed on retry`);
});

test('delete: if stored data cannot be removed after Stripe is cancelled, the account stays closed and a retry finishes it without Stripe', async () => {
    const kv = mockKV(); const now = seedAccount(kv); const env = mkEnv(kv);
    const token = await tokenFor(ACCT);
    stripe.subs = [ownSub('sub_own', 'active')];
    const realDelete = kv.delete;
    kv.delete = async key => {
        if (key === `links:${ACCT}`) throw new Error('KV unavailable');
        return realDelete(key);
    };
    const failed = await call(env, 'POST', '/api/account/delete', { token, body: { confirm: 'DELETE' } });
    assert.equal(failed.status, 500);
    assert.ok((await failed.json()).error.includes('subscription is cancelled'), 'says Stripe was cancelled');
    assert.ok(kv.m.has(`deleted:${ACCT}`), 'the account is closed');
    assert.equal((await call(env, 'GET', '/api/me', { token })).status, 401, 'the old token no longer works');

    kv.delete = realDelete;
    stripe.failDelete = true;   // a retry must not depend on Stripe
    stripe.calls = [];
    const retry = await call(env, 'POST', '/api/account/delete', { token, body: { confirm: 'DELETE' } });
    assert.equal(retry.status, 200);
    assert.equal(stripe.calls.length, 0, 'Stripe is not called again');
    for (const key of accountKeys(now)) assert.ok(!kv.m.has(key), `${key} is removed on retry`);
});

test('delete: a customer with more subscriptions than one page is refused, not half-deleted', async () => {
    const kv = mockKV(); const now = seedAccount(kv); const env = mkEnv(kv);
    stripe.subs = [ownSub('sub_own', 'active')];
    stripe.hasMore = true;
    const r = await call(env, 'POST', '/api/account/delete', { token: await tokenFor(ACCT), body: { confirm: 'DELETE' } });
    assert.equal(r.status, 502);
    assert.equal(stripe.calls.filter(c => c.method === 'DELETE').length, 0);
    for (const key of accountKeys(now)) assert.ok(kv.m.has(key), `${key} is kept`);
});

test('delete: signing in again with the same address or Google identity starts a new account', async () => {
    const kv = mockKV(); seedAccount(kv); const env = mkEnv(kv);
    await call(env, 'POST', '/api/account/delete', { token: await tokenFor(ACCT), body: { confirm: 'DELETE' } });

    const byEmail = await findOrCreateAccount(env, { email: EMAIL, provider: null, subject: null });
    assert.notEqual(byEmail, ACCT, 'the address does not reopen the deleted account');
    const byIdent = await findOrCreateAccount(env, { email: EMAIL, provider: 'google', subject: 'sub-123' });
    assert.notEqual(byIdent, ACCT, 'the Google identity does not reopen the deleted account');
});

test('delete: a Stripe webhook that arrives afterwards does not bring the account back', async () => {
    const kv = mockKV(); seedAccount(kv); const env = mkEnv(kv);
    await call(env, 'POST', '/api/account/delete', { token: await tokenFor(ACCT), body: { confirm: 'DELETE' } });

    const event = {
        id: 'evt_late_1', object: 'event', type: 'customer.subscription.updated',
        data: { object: { ...ownSub('sub_own', 'canceled'), metadata: { app: 'maths-suite', userId: ACCT } } },
    };
    const payload = JSON.stringify(event);
    const t = Math.floor(Date.now() / 1000);
    const v1 = createHmac('sha256', WEBHOOK_SECRET).update(`${t}.${payload}`).digest('hex');
    const r = await worker.fetch(new Request('https://worker.test/api/webhooks', {
        method: 'POST', headers: { 'stripe-signature': `t=${t},v1=${v1}` }, body: payload,
    }), env);
    assert.equal(r.status, 200);
    assert.ok(!kv.m.has(`user:${ACCT}`), 'no account record is written back');
    assert.ok(!kv.m.has(`customer:${CUS}`), 'no customer record is written back');
});
