// The payment worker's CI deploy script (stripe-worker/deploy-ci.sh), run
// against a stub wrangler in a temp copy of the repo files it touches. Checks
// that it creates or reuses the KV namespace, passes APP_URL and the price ids,
// makes JWT_SECRET only once, uploads Stripe keys only when given, and never
// prints a secret.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, cpSync, writeFileSync, readFileSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const KV_ID = 'abcdef0123456789abcdef0123456789';

// A fake wrangler: answers the commands the script uses and logs each call
// (with any piped-in value) to calls.log, so the test can read what happened.
function stubWrangler(dir, { haveKv, haveJwt }) {
    const stub = join(dir, 'wrangler-stub.sh');
    writeFileSync(stub, `#!/usr/bin/env bash
in=""; if [ ! -t 0 ]; then in=$(cat || true); fi
echo "$* | stdin=$in" >> "${dir}/calls.log"
case "$*" in
  "kv namespace list") ${haveKv
        ? `echo '[{"id":"${KV_ID}","title":"maths-suite-payments-SUBSCRIPTIONS"}]'`
        : `echo '[{"id":"ffffffffffffffffffffffffffffffff","title":"other"}]'`} ;;
  "kv namespace create SUBSCRIPTIONS") echo 'kv_namespaces = [ { binding = "SUBSCRIPTIONS", id = "${KV_ID}" } ]' ;;
  deploy*) echo "Deployed maths-suite-payments https://maths-suite-payments.example.workers.dev" ;;
  "secret list") ${haveJwt ? `echo '[{"name":"JWT_SECRET","type":"secret_text"}]'` : `echo '[]'`} ;;
  "secret put"*) : ;;
esac
`);
    chmodSync(stub, 0o755);
    return stub;
}

function run({ haveKv = false, haveJwt = false, env = {} } = {}) {
    const dir = mkdtempSync(join(tmpdir(), 'deploy-ci-'));
    mkdirSync(join(dir, 'stripe-worker'));
    mkdirSync(join(dir, 'payments'));
    cpSync(join(ROOT, 'stripe-worker/deploy-ci.sh'), join(dir, 'stripe-worker/deploy-ci.sh'));
    cpSync(join(ROOT, 'stripe-worker/wrangler.toml'), join(dir, 'stripe-worker/wrangler.toml'));
    cpSync(join(ROOT, 'payments'), join(dir, 'payments'), { recursive: true });
    writeFileSync(join(dir, 'calls.log'), '');
    const out = execFileSync('bash', ['stripe-worker/deploy-ci.sh'], {
        cwd: dir,
        encoding: 'utf8',
        env: { PATH: process.env.PATH, HOME: process.env.HOME, REPO: '4BZDOG/maths-suite',
            WRANGLER: stubWrangler(dir, { haveKv, haveJwt }), SKIP_SMOKE: '1', ...env },
    });
    return {
        out,
        calls: readFileSync(join(dir, 'calls.log'), 'utf8').trim().split('\n'),
        toml: readFileSync(join(dir, 'stripe-worker/wrangler.toml'), 'utf8'),
    };
}

test('deploy-ci: first deploy creates the KV namespace and JWT_SECRET, and passes the vars', () => {
    const { out, calls, toml } = run();
    assert.ok(calls.some(c => c.startsWith('kv namespace create SUBSCRIPTIONS')));
    assert.match(toml, new RegExp(`^id\\s*= "${KV_ID}"`, 'm'));
    const deploy = calls.find(c => c.startsWith('deploy'));
    assert.match(deploy, /--var APP_URL:https:\/\/4bzdog\.github\.io\/maths-suite /);
    assert.match(deploy, /--var PRICE_PRO_MONTHLY:price_\w+/);
    assert.match(deploy, /--var PRICE_PRO_YEARLY:price_\w+/);
    const jwt = calls.find(c => c.startsWith('secret put JWT_SECRET'));
    assert.match(jwt, /stdin=[0-9a-f]{64}$/, 'a 32-byte random key');
    assert.ok(!calls.some(c => c.startsWith('secret put STRIPE')), 'no Stripe keys given, none uploaded');
    assert.match(out, /WORKER_URL=https:\/\/maths-suite-payments\.example\.workers\.dev/);
});

test('deploy-ci: a later deploy reuses the KV namespace and keeps JWT_SECRET', () => {
    const { calls } = run({ haveKv: true, haveJwt: true });
    assert.ok(!calls.some(c => c.startsWith('kv namespace create')));
    assert.ok(!calls.some(c => c.startsWith('secret put JWT_SECRET')), 'sessions survive a redeploy');
});

test('deploy-ci: Stripe keys are uploaded when given, and never printed', () => {
    const sk = 'sk_test_DO_NOT_PRINT_123';
    const wh = 'whsec_DO_NOT_PRINT_456';
    const { out, calls } = run({ haveKv: true, haveJwt: true,
        env: { STRIPE_SECRET_KEY: sk, STRIPE_WEBHOOK_SECRET: wh, APP_URL: 'https://mathssuite.example/' } });
    assert.ok(calls.includes(`secret put STRIPE_SECRET_KEY | stdin=${sk}`));
    assert.ok(calls.includes(`secret put STRIPE_WEBHOOK_SECRET | stdin=${wh}`));
    assert.ok(!out.includes(sk) && !out.includes(wh));
    assert.match(calls.find(c => c.startsWith('deploy')), /--var APP_URL:https:\/\/mathssuite\.example /, 'trailing slash dropped');
});

test('deploy-ci: sign-in settings go on every deploy, and their secrets are uploaded when given, never printed', () => {
    const secrets = {
        RESEND_API_KEY: 're_DO_NOT_PRINT_789',
        GOOGLE_CLIENT_SECRET: 'gsec_DO_NOT_PRINT_012',
        MICROSOFT_CLIENT_SECRET: 'msec_DO_NOT_PRINT_345',
    };
    const { out, calls } = run({ haveKv: true, haveJwt: true, env: {
        GOOGLE_CLIENT_ID: 'g-client-test.apps.example',
        MICROSOFT_CLIENT_ID: 'ms-client-test',
        AUTH_FROM_EMAIL: 'Maths Suite <login@mathssuite.example>',
        ...secrets,
    } });
    const deploy = calls.find(c => c.startsWith('deploy'));
    assert.match(deploy, /--var GOOGLE_CLIENT_ID:g-client-test\.apps\.example /);
    assert.match(deploy, /--var MICROSOFT_CLIENT_ID:ms-client-test /);
    assert.match(deploy, /--var AUTH_FROM_EMAIL:Maths Suite <login@mathssuite\.example>/);
    for (const [name, value] of Object.entries(secrets)) {
        assert.ok(calls.includes(`secret put ${name} | stdin=${value}`), `${name} is uploaded`);
    }
    assert.ok(!out.includes('DO_NOT_PRINT'), 'no secret is printed');
});

test('deploy-ci: sign-in settings are left out, and no sign-in secret is uploaded, when not given', () => {
    const { calls } = run({ haveKv: true, haveJwt: true });
    const deploy = calls.find(c => c.startsWith('deploy'));
    assert.ok(!/GOOGLE_CLIENT_ID|MICROSOFT_CLIENT_ID|AUTH_FROM_EMAIL/.test(deploy));
    assert.ok(!calls.some(c => /RESEND_API_KEY|GOOGLE_CLIENT_SECRET|MICROSOFT_CLIENT_SECRET/.test(c)));
});
