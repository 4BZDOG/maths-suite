// Worker unit tests — mocked KV/env and a stubbed global fetch (no network).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import worker, { signJwt, verifyJwt, verifyWebhookSignature, weekKey, sydneyMonthKey, copyWindowResets,
    normaliseEmail, findOrCreateAccount, claimAnonymous, issueSession }
    from '../stripe-worker/index.js';
import { COPY_ALLOWANCE, FREE_LIMITS, TIER } from '../payments/config.js';

const APP = 'https://app.example.test';

function mockKV() {
    const m = new Map();
    return {
        m,
        async get(k) { return m.has(k) ? m.get(k) : null; },
        async put(k, v) { m.set(k, v); },
    };
}

function mkEnv(over = {}) {
    return {
        JWT_SECRET: 'test-secret-not-real-0123456789abcdef',
        STRIPE_SECRET_KEY: 'sk_test_placeholder',
        STRIPE_WEBHOOK_SECRET: 'whsec_placeholder',
        PRICE_PRO_MONTHLY: 'price_m',
        PRICE_PRO_YEARLY: 'price_y',
        APP_URL: APP,
        SUBSCRIPTIONS: mockKV(),
        ...over,
    };
}

function call(env, method, path, { token, body, ip } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (ip) headers['CF-Connecting-IP'] = ip;
    return worker.fetch(new Request(`https://worker.test${path}`, {
        method, headers, body: body ? JSON.stringify(body) : undefined,
    }), env);
}

const realFetch = globalThis.fetch;
let stripeCalls;
beforeEach(() => {
    stripeCalls = [];
    globalThis.fetch = async (url, init) => {
        stripeCalls.push({ url: String(url), body: init?.body });
        return new Response(JSON.stringify({ url: 'https://checkout.stripe.test/s' }), { status: 200 });
    };
});
afterEach(() => { globalThis.fetch = realFetch; });

async function newIdentity(env, ip = '1.1.1.1') {
    const r = await call(env, 'POST', '/api/identity', { ip });
    assert.equal(r.status, 200);
    return r.json();
}

test('identity: issues a signed anonymous token and re-issues the same id', async () => {
    const env = mkEnv();
    const a = await newIdentity(env);
    assert.match(a.userId, /^anon:[0-9a-f-]{36}$/);
    assert.equal(a.tier, 'free');
    const payload = await verifyJwt(a.token, env.JWT_SECRET);
    assert.equal(payload.userId, a.userId);
    const again = await (await call(env, 'POST', '/api/identity', { token: a.token })).json();
    assert.equal(again.userId, a.userId);
});

test('identity: rate-limited per IP', async () => {
    const env = mkEnv({ IDENTITY_PER_IP_DAILY: '2' });
    await newIdentity(env, '9.9.9.9');
    await newIdentity(env, '9.9.9.9');
    const r = await call(env, 'POST', '/api/identity', { ip: '9.9.9.9' });
    assert.equal(r.status, 429);
    assert.equal((await call(env, 'POST', '/api/identity', { ip: '8.8.8.8' })).status, 200);
});

test('checkout: rejects unauthenticated and forged tokens', async () => {
    const env = mkEnv();
    const body = { priceId: 'price_m', successUrl: `${APP}/ok`, cancelUrl: `${APP}/no` };
    assert.equal((await call(env, 'POST', '/api/checkout', { body })).status, 401);
    const forged = await signJwt({ userId: 'anon:x', tier: 'free' }, Date.now() + 1e6, 'some-other-secret');
    assert.equal((await call(env, 'POST', '/api/checkout', { token: forged, body })).status, 401);
    assert.equal(stripeCalls.length, 0);
});

test('checkout: rejects a client userId that differs from the verified identity', async () => {
    const env = mkEnv();
    const id = await newIdentity(env);
    const body = { priceId: 'price_m', successUrl: `${APP}/ok`, cancelUrl: `${APP}/no`, userId: 'anon:someone-else' };
    const r = await call(env, 'POST', '/api/checkout', { token: id.token, body });
    assert.equal(r.status, 403);
    assert.equal(stripeCalls.length, 0);
});

test('checkout: binds Stripe metadata to the verified userId', async () => {
    const env = mkEnv();
    const id = await newIdentity(env);
    const body = { priceId: 'price_m', successUrl: `${APP}/ok`, cancelUrl: `${APP}/no`, userId: id.userId };
    const r = await call(env, 'POST', '/api/checkout', { token: id.token, body });
    assert.equal(r.status, 200);
    const sent = new URLSearchParams(stripeCalls[0].body);
    assert.equal(sent.get('metadata[userId]'), id.userId);
    assert.equal(sent.get('subscription_data[metadata][userId]'), id.userId);
    assert.equal(sent.get('client_reference_id'), id.userId);
});

test('checkout: still validates price and redirect origin', async () => {
    const env = mkEnv();
    const id = await newIdentity(env);
    const ok = { successUrl: `${APP}/ok`, cancelUrl: `${APP}/no` };
    assert.equal((await call(env, 'POST', '/api/checkout', { token: id.token, body: { ...ok, priceId: 'price_evil' } })).status, 400);
    assert.equal((await call(env, 'POST', '/api/checkout', {
        token: id.token, body: { priceId: 'price_m', successUrl: 'https://evil.test/', cancelUrl: `${APP}/no` },
    })).status, 400);
});

// ---- Copy allowances (/api/copies) --------------------------

function reserve(env, token, copies) {
    return call(env, 'POST', '/api/copies/reserve', { token, body: { copies } });
}

function setTier(env, userId, tier) {
    env.SUBSCRIPTIONS.m.set(`user:${userId}`, JSON.stringify({ customerId: 'cus_1', tier }));
}

test('copies: every route requires auth', async () => {
    const env = mkEnv();
    assert.equal((await call(env, 'GET', '/api/copies')).status, 401);
    assert.equal((await call(env, 'POST', '/api/copies/reserve', { body: { copies: 1 } })).status, 401);
    assert.equal((await call(env, 'POST', '/api/copies/release', { body: { token: 'x' } })).status, 401);
});

test('copies: reserve rejects a count that is not a whole number from 1 to the per-export cap', async () => {
    const env = mkEnv();
    const id = await newIdentity(env);
    for (const copies of [0, FREE_LIMITS.BULK_EXPORT_MAX + 1, 1.5, '3', undefined]) {
        assert.equal((await reserve(env, id.token, copies)).status, 400, `copies=${copies}`);
    }
});

test('copies: free reserves up to the weekly allowance, then 429 names the week', async () => {
    const env = mkEnv();
    const id = await newIdentity(env);
    const free = COPY_ALLOWANCE[TIER.FREE];
    const ok = await reserve(env, id.token, free.week);
    assert.equal(ok.status, 200);
    const j = await ok.json();
    assert.match(j.token, /^[\w-]+\.[\w-]+\.[\w-]+$/);
    assert.equal(j.remaining.week, 0);
    assert.equal(j.remaining.month, free.month - free.week);

    const blocked = await reserve(env, id.token, 1);
    assert.equal(blocked.status, 429);
    const b = await blocked.json();
    assert.equal(b.error, 'allowance_exceeded');
    assert.equal(b.window, 'week');
    assert.equal(b.resetsOn.week, copyWindowResets().week);
});

test('copies: the monthly allowance binds when the weekly one has room', async () => {
    const env = mkEnv();
    const id = await newIdentity(env);
    env.SUBSCRIPTIONS.m.set(`copies:${id.userId}:m:${sydneyMonthKey()}`,
        JSON.stringify({ count: COPY_ALLOWANCE[TIER.FREE].month }));
    const r = await reserve(env, id.token, 1);
    assert.equal(r.status, 429);
    const b = await r.json();
    assert.equal(b.window, 'month');
    assert.equal(b.resetsOn.month, copyWindowResets().month);
});

test('copies: when both windows are full, it names the one that resets last', async () => {
    const env = mkEnv();
    const id = await newIdentity(env);
    const free = COPY_ALLOWANCE[TIER.FREE];
    env.SUBSCRIPTIONS.m.set(`copies:${id.userId}:w:${weekKey()}`, JSON.stringify({ count: free.week }));
    env.SUBSCRIPTIONS.m.set(`copies:${id.userId}:m:${sydneyMonthKey()}`, JSON.stringify({ count: free.month }));
    const b = await (await reserve(env, id.token, 1)).json();
    const resets = copyWindowResets();
    assert.equal(b.window, resets.week > resets.month ? 'week' : 'month');
});

test('copies: a receipt refunds unused copies once, from the window it was taken from', async () => {
    const env = mkEnv();
    const id = await newIdentity(env);
    const { token: receipt } = await (await reserve(env, id.token, 5)).json();

    const rel = await call(env, 'POST', '/api/copies/release', { token: id.token, body: { token: receipt, used: 2 } });
    assert.equal(rel.status, 200);
    assert.equal((await rel.json()).refunded, 3);

    const status = await (await call(env, 'GET', '/api/copies', { token: id.token })).json();
    assert.equal(status.used.week, 2);
    assert.equal(status.remaining.week, COPY_ALLOWANCE[TIER.FREE].week - 2);
    assert.equal(status.remaining.month, COPY_ALLOWANCE[TIER.FREE].month - 2);

    const again = await (await call(env, 'POST', '/api/copies/release', { token: id.token, body: { token: receipt, used: 0 } })).json();
    assert.equal(again.refunded, 0);
    assert.equal(again.alreadyReleased, true);
    const after = await (await call(env, 'GET', '/api/copies', { token: id.token })).json();
    assert.equal(after.used.week, 2);
});

test('copies: a receipt belongs to its user and cannot be forged with the session key', async () => {
    const env = mkEnv();
    const a = await newIdentity(env, '4.4.4.4');
    const b = await newIdentity(env, '5.5.5.5');
    const { token: receipt } = await (await reserve(env, a.token, 2)).json();

    const other = await call(env, 'POST', '/api/copies/release', { token: b.token, body: { token: receipt, used: 0 } });
    assert.equal(other.status, 400);

    const forged = await signJwt({ typ: 'copies', userId: a.userId, copies: 50, wk: 'x', mo: 'y', jti: 'z' },
        Date.now() + 60_000, env.JWT_SECRET);
    assert.equal((await call(env, 'POST', '/api/copies/release', { token: a.token, body: { token: forged, used: 0 } })).status, 400);

    // A session token is not a receipt either.
    assert.equal((await call(env, 'POST', '/api/copies/release', { token: a.token, body: { token: a.token, used: 0 } })).status, 400);
});

test('copies: pro (from KV) reserves up to the pro weekly allowance', async () => {
    const env = mkEnv();
    const id = await newIdentity(env);
    setTier(env, id.userId, 'pro');
    const pro = COPY_ALLOWANCE[TIER.PRO];
    for (let left = pro.week; left > 0;) {
        const n = Math.min(left, FREE_LIMITS.BULK_EXPORT_MAX);
        assert.equal((await reserve(env, id.token, n)).status, 200);
        left -= n;
    }
    const over = await reserve(env, id.token, 1);
    assert.equal(over.status, 429);
    assert.equal((await over.json()).window, 'week');
});

test('copies: admin is uncapped, gets no receipt and writes no counters', async () => {
    const env = mkEnv();
    const id = await newIdentity(env);
    setTier(env, id.userId, 'admin');
    const j = await (await reserve(env, id.token, FREE_LIMITS.BULK_EXPORT_MAX)).json();
    assert.equal(j.unlimited, true);
    assert.equal(j.token, null);
    assert.ok(![...env.SUBSCRIPTIONS.m.keys()].some(k => k.startsWith('copies:')));
});

test('copies: GET reports usage without reserving', async () => {
    const env = mkEnv();
    const id = await newIdentity(env);
    await reserve(env, id.token, 2);
    for (let i = 0; i < 2; i++) {
        const s = await (await call(env, 'GET', '/api/copies', { token: id.token })).json();
        assert.equal(s.used.week, 2);
        assert.equal(s.remaining.week, COPY_ALLOWANCE[TIER.FREE].week - 2);
    }
});

test('copies: weeks, months and resets follow the Sydney calendar, not UTC', () => {
    // Sunday 23:59 in Sydney (AEDT, UTC+11) is still the week that began Monday 7 December.
    assert.equal(weekKey(new Date('2026-12-13T12:59:00Z')), '2026-12-07');
    // Monday 00:00 in Sydney opens the week of 14 December.
    assert.equal(weekKey(new Date('2026-12-13T13:00:00Z')), '2026-12-14');
    assert.deepEqual(copyWindowResets(new Date('2026-12-13T12:59:00Z')), { week: '2026-12-14', month: '2027-01-01' });
    assert.equal(copyWindowResets(new Date('2026-12-13T13:00:00Z')).week, '2026-12-21');
    // 1 January 00:00 in Sydney is still 31 December in UTC.
    assert.equal(sydneyMonthKey(new Date('2026-12-31T12:59:00Z')), '2026-12');
    assert.equal(sydneyMonthKey(new Date('2026-12-31T13:00:00Z')), '2027-01');
});

test('fails closed when JWT_SECRET is unset', async () => {
    const env = mkEnv({ JWT_SECRET: undefined });
    assert.equal((await call(env, 'POST', '/api/identity')).status, 500);
});

// ---- Webhook signature (constant-time compare retained) -----
async function sign(payload, secret, t) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret),
        { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${payload}`));
    return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
}

test('webhook signature: accepts valid, rejects tampered / stale / wrong secret', async () => {
    const payload = JSON.stringify({ type: 'invoice.payment_failed', data: { object: {} } });
    const t = Math.floor(Date.now() / 1000);
    const good = await sign(payload, 'whsec_placeholder', t);
    assert.deepEqual((await verifyWebhookSignature(payload, `t=${t},v1=${good}`, 'whsec_placeholder')).type, 'invoice.payment_failed');
    assert.equal(await verifyWebhookSignature(payload + ' ', `t=${t},v1=${good}`, 'whsec_placeholder'), null);
    assert.equal(await verifyWebhookSignature(payload, `t=${t},v1=${good}`, 'whsec_other'), null);
    // Change the last hex digit to a DIFFERENT one. Overwriting it with a fixed
    // '0' was a no-op whenever the signature already ended in '0' (1 second in
    // 16, since t is the wall clock), which made this test fail intermittently.
    const tampered = good.slice(0, -1) + (good.endsWith('0') ? '1' : '0');
    assert.notEqual(tampered, good);
    assert.equal(await verifyWebhookSignature(payload, `t=${t},v1=${tampered}`, 'whsec_placeholder'), null);
    const old = t - 3600;
    assert.equal(await verifyWebhookSignature(payload, `t=${old},v1=${await sign(payload, 'whsec_placeholder', old)}`, 'whsec_placeholder'), null);
});

test('webhook route: bad signature -> 400, good signature -> 200', async () => {
    const env = mkEnv();
    const payload = JSON.stringify({ type: 'invoice.payment_failed', data: { object: {} } });
    const t = Math.floor(Date.now() / 1000);
    const bad = await worker.fetch(new Request('https://worker.test/api/webhooks', {
        method: 'POST', headers: { 'stripe-signature': `t=${t},v1=deadbeef` }, body: payload }), env);
    assert.equal(bad.status, 400);
    const ok = await worker.fetch(new Request('https://worker.test/api/webhooks', {
        method: 'POST', headers: { 'stripe-signature': `t=${t},v1=${await sign(payload, env.STRIPE_WEBHOOK_SECRET, t)}` }, body: payload }), env);
    assert.equal(ok.status, 200);
});

// ---- /api/me token renewal (sliding session) ----------------
// Bug this guards: the 30-day token was never renewed, so a subscriber who
// came back after a month lost Pro without cancelling anything.
const DAY = 24 * 60 * 60 * 1000;

test('me: renews a token that is close to expiry, keeping customer and tier', async () => {
    const env = mkEnv();
    await env.SUBSCRIPTIONS.put('user:user_pro', JSON.stringify({ customerId: 'cus_1', tier: 'pro' }));
    const nearlyExpired = Date.now() + 3 * DAY;
    const token = await signJwt({ userId: 'user_pro', tier: 'pro', customerId: 'cus_1' }, nearlyExpired, env.JWT_SECRET);
    const r = await call(env, 'GET', '/api/me', { token });
    assert.equal(r.status, 200);
    const body = await r.json();
    assert.equal(body.tier, 'pro');
    assert.ok(body.token, 'a renewed token is returned');
    const claims = await verifyJwt(body.token, env.JWT_SECRET);
    assert.equal(claims.userId, 'user_pro');
    assert.equal(claims.customerId, 'cus_1', 'the Stripe customer survives renewal, so the portal still works');
    assert.ok(claims.exp * 1000 > Date.now() + 25 * DAY, 'renewed for about 30 days');
    assert.equal(body.expiresAt, claims.exp * 1000);
});

test('me: a renewed token carries the current KV tier, so a cancelled subscriber renews as free', async () => {
    const env = mkEnv();
    await env.SUBSCRIPTIONS.put('user:user_gone', JSON.stringify({ customerId: 'cus_2', tier: 'free' }));
    const token = await signJwt({ userId: 'user_gone', tier: 'pro', customerId: 'cus_2' }, Date.now() + 2 * DAY, env.JWT_SECRET);
    const body = await (await call(env, 'GET', '/api/me', { token })).json();
    assert.equal(body.tier, 'free');
    assert.equal((await verifyJwt(body.token, env.JWT_SECRET)).tier, 'free');
});

test('me: does not renew a token with plenty of time left', async () => {
    const env = mkEnv();
    const token = await signJwt({ userId: 'user_fresh', tier: 'pro', customerId: 'cus_3' }, Date.now() + 25 * DAY, env.JWT_SECRET);
    const body = await (await call(env, 'GET', '/api/me', { token })).json();
    assert.equal(body.token, undefined, 'no new token when the current one is still fresh');
    assert.equal(body.tier, 'pro');
});

// ---- Accounts ------------------------------------------------

test('accounts: emails are normalised, and malformed ones are refused', () => {
    assert.equal(normaliseEmail('  Teacher@School.Edu.AU '), 'teacher@school.edu.au');
    assert.equal(normaliseEmail('no-at-sign'), null);
    assert.equal(normaliseEmail('a b@x.test'), null);
    assert.equal(normaliseEmail(undefined), null);
});

test('accounts: an email and a provider identity link to one account', async () => {
    const env = mkEnv();
    const viaGoogle = await findOrCreateAccount(env, { email: 'a@x.test', provider: 'google', subject: 'g-1' });
    assert.match(viaGoogle, /^acct:/);
    assert.equal(await findOrCreateAccount(env, { email: 'a@x.test' }), viaGoogle);
    assert.equal(await findOrCreateAccount(env, { provider: 'google', subject: 'g-1' }), viaGoogle);
    const account = JSON.parse(env.SUBSCRIPTIONS.m.get(`account:${viaGoogle}`));
    assert.equal(account.email, 'a@x.test');
    assert.deepEqual(account.providers, ['google']);
});

test('accounts: a browser that signs in keeps its allowance, and its old token resolves to the account', async () => {
    const env = mkEnv();
    const anon = await newIdentity(env);
    await reserve(env, anon.token, 3);
    const acct = await findOrCreateAccount(env, { email: 'b@x.test' });
    assert.equal(await claimAnonymous(env, anon.userId, acct), 'claimed');
    const status = await (await call(env, 'GET', '/api/copies', { token: anon.token })).json();
    assert.equal(status.used.week, 3);
    assert.equal(await claimAnonymous(env, anon.userId, acct), 'already');
});

test('accounts: a Pro subscription moves to the account, and later webhooks follow it', async () => {
    const env = mkEnv();
    const anon = await newIdentity(env);
    env.SUBSCRIPTIONS.m.set(`user:${anon.userId}`, JSON.stringify({ customerId: 'cus_9', tier: 'pro' }));
    env.SUBSCRIPTIONS.m.set('customer:cus_9', JSON.stringify({ userId: anon.userId, tier: 'pro', customerId: 'cus_9', subscriptionId: 'sub_9', status: 'active' }));
    const acct = await findOrCreateAccount(env, { email: 'c@x.test' });
    assert.equal(await claimAnonymous(env, anon.userId, acct), 'claimed');

    const me = await (await call(env, 'GET', '/api/me', { token: anon.token })).json();
    assert.equal(me.tier, 'pro');
    assert.equal(me.userId, acct);

    const event = JSON.stringify({ type: 'customer.subscription.updated',
        data: { object: { id: 'sub_9', customer: 'cus_9', status: 'canceled' } } });
    const t = Math.floor(Date.now() / 1000);
    const hook = await worker.fetch(new Request('https://worker.test/api/webhooks', {
        method: 'POST', headers: { 'stripe-signature': `t=${t},v1=${await sign(event, env.STRIPE_WEBHOOK_SECRET, t)}` }, body: event,
    }), env);
    assert.equal(hook.status, 200);
    const after = await (await call(env, 'GET', '/api/me', { token: anon.token })).json();
    assert.equal(after.tier, 'free');
});

test('accounts: two subscriptions are never merged; the anonymous id stays separate', async () => {
    const env = mkEnv();
    const anon = await newIdentity(env);
    env.SUBSCRIPTIONS.m.set(`user:${anon.userId}`, JSON.stringify({ customerId: 'cus_a', tier: 'pro' }));
    const acct = await findOrCreateAccount(env, { email: 'd@x.test' });
    env.SUBSCRIPTIONS.m.set(`user:${acct}`, JSON.stringify({ customerId: 'cus_b', tier: 'pro' }));
    assert.equal(await claimAnonymous(env, anon.userId, acct), 'conflict');
    const me = await (await call(env, 'GET', '/api/me', { token: anon.token })).json();
    assert.equal(me.userId, anon.userId);
});

test('accounts: a session carries the account id, its tier and its email', async () => {
    const env = mkEnv();
    const acct = await findOrCreateAccount(env, { email: 'e@x.test' });
    const s = await issueSession(env, acct, 'claimed');
    const payload = await verifyJwt(s.token, env.JWT_SECRET);
    assert.equal(payload.userId, acct);
    assert.equal(s.email, 'e@x.test');
    assert.equal(s.tier, 'free');
    assert.equal(s.claim, 'claimed');
});

// ---- Email sign-in ------------------------------------------

const MAIL = { RESEND_API_KEY: 're_test_placeholder', AUTH_FROM_EMAIL: 'Maths Suite <login@example.test>' };

// Replaces fetch for this test: the mail API is captured, everything else gets the Stripe stub.
function captureMail() {
    const sent = [];
    globalThis.fetch = async (url, init) => {
        if (String(url).startsWith('https://api.resend.com/')) {
            sent.push({ url: String(url), auth: init.headers.Authorization, body: JSON.parse(init.body) });
            return new Response('{}', { status: 200 });
        }
        return new Response(JSON.stringify({ url: 'https://checkout.stripe.test/s' }), { status: 200 });
    };
    return sent;
}
const tokenFrom = mail => /signin=([\w-]+)/.exec(mail.body.text)[1];

test('email sign-in: needs the mail service configured', async () => {
    const env = mkEnv();
    assert.equal((await call(env, 'POST', '/api/auth/email/start', { body: { email: 'a@x.test' } })).status, 503);
});

test('email sign-in: sends one link to the normalised address, pointing at the app', async () => {
    const env = mkEnv(MAIL);
    const sent = captureMail();
    const r = await call(env, 'POST', '/api/auth/email/start', { body: { email: 'Teacher@School.test' } });
    assert.equal(r.status, 200);
    assert.deepEqual(await r.json(), { sent: true });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].url, 'https://api.resend.com/emails');
    assert.equal(sent[0].auth, `Bearer ${MAIL.RESEND_API_KEY}`);
    assert.deepEqual(sent[0].body.to, ['teacher@school.test']);
    assert.ok(sent[0].body.text.includes(`${APP}/puzzle-suite.html?signin=`));
});

test('email sign-in: refuses a malformed address', async () => {
    const env = mkEnv(MAIL);
    captureMail();
    assert.equal((await call(env, 'POST', '/api/auth/email/start', { body: { email: 'not an address' } })).status, 400);
});

test('email sign-in: at most three links an hour to one address', async () => {
    const env = mkEnv(MAIL);
    const sent = captureMail();
    for (let i = 0; i < 3; i++) {
        assert.equal((await call(env, 'POST', '/api/auth/email/start', { body: { email: 't@x.test' } })).status, 200);
    }
    assert.equal((await call(env, 'POST', '/api/auth/email/start', { body: { email: 't@x.test' } })).status, 429);
    assert.equal(sent.length, 3);
});

test('email sign-in: a link signs in once, creates the account, and is then refused', async () => {
    const env = mkEnv(MAIL);
    const sent = captureMail();
    await call(env, 'POST', '/api/auth/email/start', { body: { email: 'f@x.test' } });
    const token = tokenFrom(sent[0]);
    // Only a hash of the token is stored.
    assert.ok(![...env.SUBSCRIPTIONS.m.keys()].some(k => k.includes(token)));
    assert.ok(![...env.SUBSCRIPTIONS.m.values()].some(v => String(v).includes(token)));

    const ok = await call(env, 'POST', '/api/auth/complete', { body: { token } });
    assert.equal(ok.status, 200);
    const s = await ok.json();
    assert.match(s.userId, /^acct:/);
    assert.equal(s.email, 'f@x.test');
    assert.equal(s.tier, 'free');
    assert.equal(s.claim, 'none');
    assert.equal((await call(env, 'POST', '/api/auth/complete', { body: { token } })).status, 400);
});

test('email sign-in: an expired link is refused', async () => {
    const env = mkEnv(MAIL);
    const sent = captureMail();
    await call(env, 'POST', '/api/auth/email/start', { body: { email: 'g@x.test' } });
    const token = tokenFrom(sent[0]);
    const key = [...env.SUBSCRIPTIONS.m.keys()].find(k => k.startsWith('signin:'));
    const rec = JSON.parse(env.SUBSCRIPTIONS.m.get(key));
    env.SUBSCRIPTIONS.m.set(key, JSON.stringify({ ...rec, expiresAt: Date.now() - 1 }));
    assert.equal((await call(env, 'POST', '/api/auth/complete', { body: { token } })).status, 400);
});

test('email sign-in: a link requested by a signed-in anonymous browser carries its Pro onto the account', async () => {
    const env = mkEnv(MAIL);
    const sent = captureMail();
    const anon = await newIdentity(env);
    env.SUBSCRIPTIONS.m.set(`user:${anon.userId}`, JSON.stringify({ customerId: 'cus_77', tier: 'pro' }));
    env.SUBSCRIPTIONS.m.set('customer:cus_77', JSON.stringify({ userId: anon.userId, tier: 'pro', customerId: 'cus_77', subscriptionId: 'sub_77', status: 'active' }));
    await call(env, 'POST', '/api/auth/email/start', { token: anon.token, body: { email: 'h@x.test' } });
    const s = await (await call(env, 'POST', '/api/auth/complete', { body: { token: tokenFrom(sent[0]) } })).json();
    assert.equal(s.claim, 'claimed');
    assert.equal(s.tier, 'pro');
    const me = await (await call(env, 'GET', '/api/me', { token: anon.token })).json();
    assert.equal(me.userId, s.userId);
    assert.equal(me.tier, 'pro');
});

test('email sign-in: a made-up token is refused', async () => {
    const env = mkEnv(MAIL);
    assert.equal((await call(env, 'POST', '/api/auth/complete', { body: { token: 'x'.repeat(40) } })).status, 400);
});
