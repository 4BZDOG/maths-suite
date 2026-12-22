#!/usr/bin/env bash
# stripe-worker/deploy-ci.sh — deploy the payment worker from GitHub Actions.
#
# Run from the repo root by .github/workflows/deploy-worker.yml. It does the
# one-time Cloudflare setup itself, so nothing needs a terminal:
#   • finds or creates the SUBSCRIPTIONS KV namespace and writes its id into
#     wrangler.toml (in the CI checkout only; nothing is committed);
#   • passes APP_URL and the Pro price ids (read from payments/config.js) as vars;
#   • deploys, then creates JWT_SECRET once (kept on later deploys, so sessions
#     survive) and uploads the Stripe keys given as GitHub secrets;
#   • checks the live worker answers /api/identity and prints its address.
#
# Inputs (environment):
#   CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID — read by wrangler
#   STRIPE_SECRET_KEY      — sk_test_… or sk_live_… (optional until checkout)
#   STRIPE_WEBHOOK_SECRET  — whsec_… (optional until the webhook exists)
#   GOOGLE_CLIENT_ID, MICROSOFT_CLIENT_ID, AUTH_FROM_EMAIL — sign-in settings
#                            (not secret; passed on every deploy, so a deploy
#                            cannot silently drop them)
#   GOOGLE_CLIENT_SECRET, MICROSOFT_CLIENT_SECRET, RESEND_API_KEY — sign-in
#                            secrets, uploaded whenever given
#   ANTHROPIC_API_KEY      — the AI drafting key, uploaded whenever given
#   AI_ENABLED             — "1" turns AI drafting on; anything else (or unset) is off.
#                            Passed on every deploy, so a dashboard value cannot leave it on.
#   AI_MONTHLY_BUDGET_USD  — the most the worker may spend on AI in a Sydney month (optional;
#                            unset means no AI calls)
#   AI_MODEL               — optional; must be priced in AI_CONFIG.models (payments/config.js)
#   APP_URL                — the app's folder URL, no trailing slash
#                            (defaults to https://<owner>.github.io/<repo>)
#   REPO                   — owner/repo, for the APP_URL default
#   WRANGLER               — command to run wrangler (tests pass a stub)
#   SKIP_SMOKE=1           — skip the live /api/identity check (tests)
# Secret values are only ever piped into wrangler, never printed.
set -euo pipefail

W=${WRANGLER:-"npx --yes wrangler@3"}
TOML=stripe-worker/wrangler.toml
KV_TITLE=maths-suite-payments-SUBSCRIPTIONS
SUMMARY=${GITHUB_STEP_SUMMARY:-/dev/null}

wr() { (cd stripe-worker && $W "$@"); }

# ---- KV namespace: reuse the one this worker made before, else create it ----
kv_json=$(wr kv namespace list)
kv_id=$(node -e '
  const s = process.argv[1], t = process.argv[2];
  const a = s.indexOf("["), b = s.lastIndexOf("]");
  const list = a >= 0 && b > a ? JSON.parse(s.slice(a, b + 1)) : [];
  const hit = list.find(n => n.title === t);
  process.stdout.write(hit ? hit.id : "");
' "$kv_json" "$KV_TITLE")
if [ -z "$kv_id" ]; then
  echo "Creating KV namespace $KV_TITLE"
  kv_id=$(wr kv namespace create SUBSCRIPTIONS | grep -oE '[0-9a-f]{32}' | head -n 1 || true)
fi
if [ -z "$kv_id" ]; then
  echo "::error::Could not find or create the KV namespace $KV_TITLE"
  exit 1
fi
sed -i -E "s/^id( *)= \"[^\"]*\"/id\\1= \"$kv_id\"/" "$TOML"
grep -q "\"$kv_id\"" "$TOML" || { echo "::error::Could not write the KV id into wrangler.toml"; exit 1; }

# ---- Vars: app address and the Pro price ids (not secret) ------------------
if [ -z "${APP_URL:-}" ]; then
  owner=${REPO%%/*}; name=${REPO#*/}
  APP_URL="https://$(echo "$owner" | tr '[:upper:]' '[:lower:]').github.io/$name"
fi
APP_URL=${APP_URL%/}
read -r PRICE_M PRICE_Y < <(node --input-type=module -e '
  const { STRIPE_CONFIG: c } = await import(process.cwd() + "/payments/config.js");
  console.log(c.prices.proMonthly || "-", c.prices.proYearly || "-");
')
vars=(--var "APP_URL:$APP_URL")
[ "$PRICE_M" != "-" ] && vars+=(--var "PRICE_PRO_MONTHLY:$PRICE_M")
[ "$PRICE_Y" != "-" ] && vars+=(--var "PRICE_PRO_YEARLY:$PRICE_Y")
if [ "$PRICE_M" = "-" ] || [ "$PRICE_Y" = "-" ]; then
  echo "::warning::A Pro price ID is blank in payments/config.js. Checkout answers 503 until both are set."
fi
# Sign-in settings go on every deploy: a deploy can overwrite vars that are
# only set in the Cloudflare dashboard, so they are passed from GitHub instead.
[ -n "${GOOGLE_CLIENT_ID:-}" ] && vars+=(--var "GOOGLE_CLIENT_ID:$GOOGLE_CLIENT_ID")
[ -n "${MICROSOFT_CLIENT_ID:-}" ] && vars+=(--var "MICROSOFT_CLIENT_ID:$MICROSOFT_CLIENT_ID")
[ -n "${AUTH_FROM_EMAIL:-}" ] && vars+=(--var "AUTH_FROM_EMAIL:$AUTH_FROM_EMAIL")

# AI drafting: off unless AI_ENABLED is exactly "1". The switch is always passed,
# so a deploy with no variable set turns AI off rather than leaving an old value.
ai_switch=0
[ "${AI_ENABLED:-}" = "1" ] && ai_switch=1
vars+=(--var "AI_ENABLED:$ai_switch")
[ -n "${AI_MONTHLY_BUDGET_USD:-}" ] && vars+=(--var "AI_MONTHLY_BUDGET_USD:$AI_MONTHLY_BUDGET_USD")
[ -n "${AI_MODEL:-}" ] && vars+=(--var "AI_MODEL:$AI_MODEL")

# ---- Deploy -----------------------------------------------------------------
deploy_out=$(wr deploy "${vars[@]}" 2>&1) || { echo "$deploy_out"; exit 1; }
echo "$deploy_out"
url=$(echo "$deploy_out" | grep -oE 'https://[A-Za-z0-9.-]+\.workers\.dev' | head -n 1 || true)

# ---- Secrets: JWT_SECRET once; Stripe keys whenever given -------------------
existing=$(wr secret list 2>/dev/null || echo "[]")
if ! echo "$existing" | grep -q '"JWT_SECRET"'; then
  echo "Creating JWT_SECRET (first deploy)"
  openssl rand -hex 32 | wr secret put JWT_SECRET >/dev/null
fi
if [ -n "${STRIPE_SECRET_KEY:-}" ]; then
  printf '%s' "$STRIPE_SECRET_KEY" | wr secret put STRIPE_SECRET_KEY >/dev/null
  echo "Uploaded STRIPE_SECRET_KEY"
fi
if [ -n "${STRIPE_WEBHOOK_SECRET:-}" ]; then
  printf '%s' "$STRIPE_WEBHOOK_SECRET" | wr secret put STRIPE_WEBHOOK_SECRET >/dev/null
  echo "Uploaded STRIPE_WEBHOOK_SECRET"
fi
for name in RESEND_API_KEY GOOGLE_CLIENT_SECRET MICROSOFT_CLIENT_SECRET ANTHROPIC_API_KEY; do
  value=${!name:-}
  if [ -n "$value" ]; then
    printf '%s' "$value" | wr secret put "$name" >/dev/null
    echo "Uploaded $name"
  fi
done

# ---- Report -----------------------------------------------------------------
{
  echo "### Payment server deployed"
  echo ""
  echo "- Worker address: ${url:-not found in wrangler output}"
  echo "- App address (APP_URL): $APP_URL"
  echo "- KV namespace: $KV_TITLE"
  echo "- Stripe secret key: $([ -n "${STRIPE_SECRET_KEY:-}" ] && echo set || echo 'not set yet')"
  echo "- Webhook signing secret: $([ -n "${STRIPE_WEBHOOK_SECRET:-}" ] && echo set || echo 'not set yet')"
  echo "- Email sign-in: $([ -n "${RESEND_API_KEY:-}" ] && [ -n "${AUTH_FROM_EMAIL:-}" ] && echo set || echo 'not set yet')"
  echo "- Google sign-in: $([ -n "${GOOGLE_CLIENT_ID:-}" ] && [ -n "${GOOGLE_CLIENT_SECRET:-}" ] && echo set || echo 'not set yet')"
  echo "- Microsoft sign-in: $([ -n "${MICROSOFT_CLIENT_ID:-}" ] && [ -n "${MICROSOFT_CLIENT_SECRET:-}" ] && echo set || echo 'not set yet')"
  echo "- AI drafting: switch $([ "$ai_switch" = 1 ] && echo on || echo off), key $([ -n "${ANTHROPIC_API_KEY:-}" ] && echo set || echo 'not set'), monthly budget ${AI_MONTHLY_BUDGET_USD:-not set}"
} >> "$SUMMARY"
echo "WORKER_URL=${url:-}"

if [ -z "${SKIP_SMOKE:-}" ] && [ -n "$url" ]; then
  sleep 5
  code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$url/api/identity")
  echo "POST /api/identity -> $code"
  [ "$code" = "200" ] || { echo "::error::The worker did not answer /api/identity with 200"; exit 1; }
fi
