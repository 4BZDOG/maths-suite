# stripe-worker — Cloudflare Worker for Stripe billing

A small, stateless Cloudflare Worker that mediates between a static
front-end (e.g. GitHub Pages) and Stripe. It issues short-lived JWTs after
a verified Stripe Checkout, validates webhook signatures, and stores
subscription state in a single KV namespace.

**Setting this up?** Follow [SETUP.md](SETUP.md), the click-by-click guide.
This file is the reference.

This worker is intentionally portable. Drop the directory into another
project, change the names in `wrangler.toml`, and the endpoints work
unchanged.

---

## Architecture

```
Browser  ─────────────────────►  Cloudflare Worker  ─────────►  Stripe
   │  /api/checkout (priceId)         (this code)              (Checkout / Portal)
   │  /api/verify   (sessionId) ────► verify session ─────► JWT (30 d)
   │  /api/me       (Bearer)         validate JWT
   │  /api/portal   (Bearer)    ────► create portal session
   │                                  ◄──── webhooks ─────  Stripe events
   ▼                                  KV: customer / user / verified
localStorage session
   { tier, userId, token, expiresAt, featureOverrides }
```

The browser never talks to Stripe directly except for the Checkout/Portal
redirects. The server is the only thing that holds Stripe secrets.

### Endpoints

| Method | Path             | Purpose                                          | Auth                    |
| ------ | ---------------- | ------------------------------------------------ | ----------------------- |
| POST   | `/api/identity`  | Issue (or re-issue) a signed anonymous-user token| None (rate-limited per IP)|
| POST   | `/api/checkout`  | Create a Stripe Checkout Session (409 `already_subscribed` if the user already pays; the client opens the billing portal instead) | Bearer token (userId taken from it; mismatch -> 403) |
| POST   | `/api/verify`    | Validate finished Checkout, issue JWT (the token opens the billing portal, so only the buyer's browser gets it; another gets 403) | Bearer token (the buyer's) |
| GET    | `/api/me`        | Validate Bearer JWT, return current tier         | Bearer token            |
| POST   | `/api/portal`    | Create a Stripe Customer Portal session          | Bearer token            |
| POST   | `/api/account/delete` | Delete the signed-in account: cancel its Pro subscription in Stripe, then remove its records here. Body `{"confirm":"DELETE"}`. Stripe keeps the customer and invoices. | Bearer token |
| POST   | `/api/copies/reserve` | Reserve copies against this week's and month's allowance; returns a receipt; 429 over it | Bearer token |
| POST   | `/api/copies/release` | Refund the unused copies of a receipt (once)  | Bearer token           |
| GET    | `/api/copies`    | This week's and month's usage and remaining (no reserve) | Bearer token   |
| POST   | `/api/auth/email/start` | Email a one-time sign-in link (same answer for any address) | Bearer token (optional; moves an anonymous browser's Pro and allowance) |
| POST   | `/api/auth/complete` | Use a sign-in token once; returns a session for the account. A Google or Microsoft sign-in completes only in the browser that started it (400 in any other) | Bearer token of the browser that started it (required for Google and Microsoft) |
| POST   | `/api/auth/oauth/start` | Body `{provider}` (`google` or `microsoft`); returns the provider's sign-in URL (PKCE, state and nonce) | Bearer token (optional; as for email sign-in) |
| GET    | `/api/auth/oauth/callback/:provider` | Where the provider sends the browser back; redirects to the app with `?signin=` or `?signin_error=` | None (the provider's code and state) |
| POST   | `/api/webhooks`  | Receive Stripe webhook events                    | `Stripe-Signature`      |

### Webhook events handled

- `checkout.session.completed` — give Pro to the user who started checkout,
  even if they close the tab before `/api/verify` runs
- `customer.subscription.created` / `customer.subscription.updated` — sync tier
- `customer.subscription.deleted` — downgrade to free
- `invoice.payment_succeeded` — re-sync after renewal

Register the endpoint as a **Snapshot** event destination (not Thin), with API
version `2025-04-30.basil` (the same as `STRIPE_API_VERSION`). The worker reads
the full event object, so event payloads need the snapshot shape.

Other events return 200 (Stripe convention) and are ignored.

The Stripe account is shared with Puzzle Suite, whose subscriptions reach this
webhook too. The worker only acts on its own: checkout tags the session and
subscription with `metadata.app = "maths-suite"`, and `isOwnSubscription()`
accepts a subscription with that tag, or with no tag and one of this worker's
prices. If one plan comes to cover both apps, widen that check.

### KV schema (binding `SUBSCRIPTIONS`)

| Key                       | Value                              | TTL      |
| ------------------------- | ---------------------------------- | -------- |
| `customer:{customerId}`   | `{ subscriptionId, tier, status }` | none     |
| `user:{userId}`           | `{ customerId, tier }`             | none     |
| `verified:{sessionId}`    | `1` (idempotency guard)            | 24 hours |
| `exports:{userId}:{YYYY-MM}` | `{ count }` (free-tier exports) | ~40 days |
| `idrl:{sha256(ip)}:{YYYY-MM-DD}` | `{ count }` (identity rate limit) | 2 days |
| `links:{acct}`            | `{ idents, aliases }` (what deleting the account removes) | none |
| `deleted:{acct}`          | `{ at, customerId }` (account closed; its tokens and late webhooks are refused) | none |

### Identity and export limits

- **Identity.** The browser calls `POST /api/identity` once and stores the
  returned signed token (`userId: anon:<uuid>`, tier `free`, 1-year expiry).
  `/api/checkout` derives the user id from that verified token only; a
  client-supplied `userId` that differs is rejected with 403, and requests
  without a valid token get 401. After purchase `/api/verify` re-issues a
  token for the same `userId` with the paid tier.
- **Worksheet quota.** `copies` counts the different worksheets in an export, and
  `each` (default 1) the copies of each one. A different worksheet uses 1; extra
  copies use 1 for every `SAME_COPIES.PER_UNIT` (`quotaUnits()` in
  `payments/config.js`, Pro only: other tiers are charged in full). Each tier's weekly
  and monthly allowance is `COPY_ALLOWANCE` in `payments/config.js`, which the
  worker imports, so there is no second copy to keep in step. Weeks start on
  Monday and months on the 1st, both in Australia/Sydney time.
  `POST /api/copies/reserve` debits the week and the month together and returns
  a receipt token (valid 2 hours). Over either allowance it returns 429 with
  the full `window` and `resetsOn`. `POST /api/copies/release` refunds the
  unused copies of a receipt, once, from the window it was taken from.
  Receipts are signed with a key derived from `JWT_SECRET`, so a session token
  cannot pass as one. KV has no atomic increment, so this is a soft cap, and
  anonymous ids are limited to `IDENTITY_PER_IP_DAILY` (default 200) new
  identities per IP per day to blunt id-minting. The daily caps (identities 200,
  sign-in links 100, OAuth starts 200 per IP) are set high because a school shares
  one public address; they still stop a single address from minting ids or sending
  mail without limit. Optional vars go in `wrangler.toml [vars]`.
- The client (`payments/stripe.js`) reserves before each export and releases
  the copies if the export fails. An unconfigured or unreachable worker never
  blocks an export; only an explicit 429 does.

---

## Prerequisites

- A [Stripe](https://stripe.com) account (test mode is fine to start)
- A [Cloudflare](https://dash.cloudflare.com) account
- Node 18+ and `wrangler` CLI: `npm install -g wrangler`

---

## One-time Stripe setup

1. **Create products + prices** — Stripe Dashboard → Products. For each plan
   create one product with a recurring price (monthly and/or yearly). Copy
   the price IDs (`price_…`); they go into worker secrets later.
2. **Configure the Customer Portal** — Stripe Dashboard → Settings → Billing
   → Customer portal. Enable "Cancel subscriptions" and "Switch plans" for
   the products you just created.
3. **Register the webhook endpoint** — *after* the worker is deployed. In the
   Stripe Dashboard open **Workbench → Webhooks** and choose **Create an event
   destination**: scope **Your account**, payload **Snapshot**, API version
   `2025-04-30.basil`, and the endpoint destination
   `https://<your-worker>.workers.dev/api/webhooks`. Subscribe to these five
   events, and no others:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`

   The worker ignores `invoice.payment_failed`, so it is not needed. Open the
   endpoint and reveal the signing secret (`whsec_…`). [SETUP.md](SETUP.md)
   walks through this with the same steps.

---

## Deploy from GitHub (no terminal)

`.github/workflows/deploy-worker.yml` deploys this worker whenever it or
`payments/config.js` changes on `main`, and by hand from the Actions tab. It
passes (and does nothing) until the Cloudflare secrets exist.
`deploy-ci.sh` creates the KV namespace and `JWT_SECRET` itself, and passes
`APP_URL` and the Pro price ids (from `payments/config.js`) as vars.

[SETUP.md](SETUP.md) has the full click-by-click version, including the sign-in
providers. In short:

1. Create a free Cloudflare account and open **Workers & Pages** once, so the
   account gets its `workers.dev` address.
2. Cloudflare → My Profile → API Tokens → Create Token → template
   **Edit Cloudflare Workers**. Copy the token.
3. GitHub → this repo → Settings → Secrets and variables → Actions. Add these
   repository secrets:
   - `CLOUDFLARE_API_TOKEN` — the token from step 2
   - `CLOUDFLARE_ACCOUNT_ID` — Workers & Pages → Account ID
   - `STRIPE_SECRET_KEY` — Stripe → Developers → API keys → Secret key
   - `STRIPE_WEBHOOK_SECRET` — later, once the webhook endpoint exists
   - `RESEND_API_KEY`, `GOOGLE_CLIENT_SECRET`, `MICROSOFT_CLIENT_SECRET` —
     sign-in, optional
   Add these repository variables: `GOOGLE_CLIENT_ID`, `MICROSOFT_CLIENT_ID`,
   `AUTH_FROM_EMAIL` (sign-in, optional), and `APP_URL` if the app isn't at
   `https://<owner>.github.io/<repo>`.
4. Actions → **Deploy payment server** → Run workflow. The run's summary shows
   the worker address; put it in `payments/config.js → STRIPE_CONFIG.workerUrl`
   and register the webhook (above) at `<worker address>/api/webhooks`. After you
   change any variable or secret, run the workflow again: it does not run by
   itself for those changes.

The manual steps below do the same from a terminal.

## Cloudflare setup

1. **Create a KV namespace**

   ```sh
   cd stripe-worker
   npm install
   wrangler kv:namespace create SUBSCRIPTIONS
   ```

   Paste the returned ID into `wrangler.toml` under `[[kv_namespaces]]`.

2. **Set the public vars** in `wrangler.toml`:

   ```toml
   [vars]
   APP_URL            = "https://your-site.example.com"   # no trailing slash
   STRIPE_API_VERSION = "2025-04-30.basil"
   ```

   `APP_URL` is used for CORS and validating return URLs.

3. **Set the secrets** (one command per secret):

   ```sh
   wrangler secret put STRIPE_SECRET_KEY       # sk_test_... or sk_live_...
   wrangler secret put STRIPE_WEBHOOK_SECRET   # whsec_... (from One-time Stripe setup, step 3)
   wrangler secret put JWT_SECRET              # 32+ random chars; openssl rand -hex 32
   wrangler secret put RESEND_API_KEY          # sign-in email, optional
   wrangler secret put GOOGLE_CLIENT_SECRET    # sign-in, optional
   wrangler secret put MICROSOFT_CLIENT_SECRET # sign-in, optional
   ```

   Put the Pro price IDs in `[vars]` as `PRICE_PRO_MONTHLY` and
   `PRICE_PRO_YEARLY`. The CI deploy passes them from `payments/config.js`.

4. **Deploy**

   ```sh
   wrangler deploy
   ```

   Wrangler prints the public URL. Register that URL with Stripe (step 3 of
   "One-time Stripe setup") and put it into the front-end at
   `payments/config.js → STRIPE_CONFIG.workerUrl`.

---

## Sign-in

Three ways to sign in, all through this worker. Setup is in [SETUP.md](SETUP.md).

- **Email link** (`/api/auth/email/start`, then `/api/auth/complete`). It sends a
  one-time link through Resend (`RESEND_API_KEY`, sender `AUTH_FROM_EMAIL`). The
  link works once and expires after 15 minutes. The reply is the same for any
  address, and requests are limited per address and per IP.
- **Google and Microsoft** (`/api/auth/oauth/start`, then the provider, then
  `/api/auth/oauth/callback/<provider>`). The flow uses PKCE, and its state and
  nonce are single-use. The callback redirects to the app with `?signin=`, or
  with `?signin_error=` if it fails.
- The redirect URI registered with each provider must be exactly
  `<worker>/api/auth/oauth/callback/google` (or `/microsoft`). The worker builds
  that URI from the address it is called at, so a changed address means the
  registrations change too.

Google joins an existing account with the same verified email. Microsoft does
not. A Microsoft sign-in keeps its own account, found by its identity on later
sign-ins. Signing in moves an anonymous browser's Pro and copy counts to the
account only when the browser that started the sign-in completes it, with its own
token (see `_claimIfSameBrowser` in `index.js`). A link opened on another device
signs in but leaves that browser's Pro where it is.

## Deleting an account

`POST /api/account/delete` with `{"confirm":"DELETE"}` and the account's token.
The order is deliberate, so nobody keeps being billed and a failure leaves nothing
half-deleted:

1. Cancel this app's live subscriptions in Stripe. A failure stops here, and
   nothing is changed. Subscriptions for other apps on the same Stripe account
   are left alone.
2. Mark the account closed (`deleted:{acct}`). Its tokens stop working, and a
   late Stripe webhook cannot bring its records back.
3. Remove its KV records: the account, its sign-in identities, the anonymous
   browsers that signed in to it, and this week's and month's copy counts.
   Earlier counts expire on their own.

If step 3 fails, the account is closed and the answer says so. Repeating the
request with the same token finishes the job and does not call Stripe again.

Stripe keeps the customer and invoice records for tax and accounting. Setups
saved in the browser are not on the server, so they are not removed.

---

## Unit tests

`npm test` (repo root) runs `test/stripe-worker.test.mjs`, which drives the
worker's `fetch` handler with a mocked KV namespace and a stubbed `fetch`
(no network, no real keys).

---

## Smoke test

```sh
# Should respond with 404 (GET not routed) — proves the worker is live:
curl -i https://<worker>.workers.dev/api/checkout

# Get an anonymous identity token (needed as Bearer for /api/checkout):
curl -X POST https://<worker>.workers.dev/api/identity

# Use a Stripe test card: 4242 4242 4242 4242 / any future date / any CVC.
# After checkout, verify a session from the browser that bought it (its Bearer token):
curl -X POST https://<worker>.workers.dev/api/verify \
  -H 'content-type: application/json' -H 'authorization: Bearer <token from /api/identity>' \
  -d '{"sessionId":"cs_test_..."}'
```

---

## Local testing

Run the worker locally and forward Stripe webhooks to it with the Stripe CLI:

```sh
# Terminal 1
wrangler dev

# Terminal 2
stripe listen --all-snapshot --forward-to http://127.0.0.1:8787/api/webhooks
```

`--all-snapshot` needs Stripe CLI 1.51 or later. The CLI prints a `whsec_…` for the listener — set that as
`STRIPE_WEBHOOK_SECRET` for the local run only (`wrangler secret put` in dev,
or use `.dev.vars`).

---

## Troubleshooting

- **400 from `/api/webhooks`** — signature check failed. Confirm
  `STRIPE_WEBHOOK_SECRET` matches the endpoint you registered. The worker
  also rejects events older than 5 minutes; check your machine clock if
  using `stripe listen`.
- **`/api/me` returns 401** — JWT expired (30 day TTL) or `JWT_SECRET`
  changed since the token was issued. Have the front-end re-run the verify
  flow or sign out.
- **Checkout creates session but tier never updates** — Stripe webhook isn't
  reaching the worker. Check Workbench → Webhooks → the endpoint's event
  deliveries for 4xx/5xx responses.
- **CORS error from the browser** — `APP_URL` doesn't match the page
  origin. Set the `APP_URL` repository variable to the app's address (no
  trailing slash) and run the deploy workflow again.

---

## Related front-end files

| File                     | Role                                                          |
| ------------------------ | ------------------------------------------------------------- |
| `payments/config.js`     | `STRIPE_CONFIG` (publishable key, worker URL, price IDs)      |
| `payments/stripe.js`     | Browser-side checkout + portal flow, `?stripe_session=` handler |
| `payments/session.js`    | localStorage token cache + `refreshFromServer()`              |
| `payments/access.js`     | Tier + per-feature gating used everywhere in the app          |

For a generic, project-agnostic walkthrough see
[`STRIPE_INTEGRATION.md`](../STRIPE_INTEGRATION.md) at the repo root.
