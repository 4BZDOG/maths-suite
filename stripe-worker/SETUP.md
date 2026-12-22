# Payments and sign-in: setup guide

This takes the payment server (`stripe-worker/`) from nothing to working in
Stripe test mode, with email, Google and Microsoft sign-in. Work through it
top to bottom. Nothing here changes what the app charges or what a copy
allowance is; those numbers live in `payments/config.js`.

The steps match the code on `main` after #306. Provider consoles change
their labels from time to time. Where a label may differ on your screen, the
step says what you are looking for.

You will need a Cloudflare account, admin access to the GitHub repository, a
Stripe account, a Resend account with a domain you control, and a Google and a
Microsoft account for the sign-in registrations.

---

## 1. Cloudflare and the first deploy

1. Sign in to Cloudflare. Open **Workers & Pages** once. This gives the account
   its `workers.dev` address.
2. Copy the **Account ID**. It is on the **Workers & Pages** overview page.
3. Create an API token: **My Profile → API Tokens → Create Token**, then the
   template **Edit Cloudflare Workers**. Continue to the summary and create the
   token. Copy it now. Cloudflare shows it once only.
4. In GitHub, open the repository, then **Settings → Secrets and variables →
   Actions → Secrets → New repository secret**. Add:
   - `CLOUDFLARE_API_TOKEN`: the token from step 3
   - `CLOUDFLARE_ACCOUNT_ID`: the ID from step 2
5. Open the **Actions** tab, choose **Deploy payment server**, then **Run
   workflow** on `main`. When the run finishes, open it and read the summary.
   It shows the **Worker address**, which looks like
   `https://maths-suite-payments.<your-subdomain>.workers.dev`. Keep it. The
   rest of this guide calls it `WORKER`.

If the run is green but skipped, one of the two Cloudflare secrets is missing.
If the deploy step fails and its log mentions a `workers.dev` subdomain, open
**Workers & Pages → Overview** and register one, then run the workflow again.

The first deploy creates the storage namespace and the session signing key by
itself. The app still shows Pro and sign-in as "coming soon" until step 7.

---

## 2. Stripe (test mode)

Switch the Stripe Dashboard to **test mode** for steps 1 to 4.

1. **Check the prices.** Go to **Product catalogue**. There should be a product
   called Maths Suite Pro with a monthly and a yearly price. `payments/config.js`
   holds their price IDs. The app's prices are placeholders until the amounts
   are confirmed. If the IDs in `payments/config.js` do not exist in this
   account, make the prices and then open a pull request for the new IDs.
   **Set both price IDs before the first deploy.** The deploy reads them from
   `STRIPE_CONFIG.prices` in `payments/config.js` and passes them to the worker.
   A blank ID is left out, and the worker then refuses every checkout with a 503
   ("Pro is not on sale yet"). Test mode and live mode have different price IDs,
   so the IDs must be the ones for the key you deploy with. Going live means
   changing the key and the IDs together, in one pull request.
2. **Turn on the customer portal.** Go to **Settings → Billing → Customer
   portal**. Turn it on, allow cancelling and switching plans for the Pro
   products, and save. Without this, **Manage billing** fails.
3. **Copy the secret key.** Go to **Developers → API keys**, then reveal the
   **Secret key** (it starts `sk_test_`). Add it as the GitHub secret
   `STRIPE_SECRET_KEY`.
4. **Create the webhook.** Open **Workbench → Webhooks**
   (`dashboard.stripe.com/webhooks`), then **Create an event destination**.
   - Scope: **Your account**.
   - Payload format: **Snapshot**. Do not choose **Thin**. The worker reads the
     full event object, and a thin event does not have it.
   - API version: `2025-04-30.basil`, the same as `STRIPE_API_VERSION` in
     `wrangler.toml`.
   - Events: exactly these five:
     - `checkout.session.completed`
     - `customer.subscription.created`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
     - `invoice.payment_succeeded`
   - Destination: **Webhook endpoint**. The URL is `WORKER/api/webhooks`.
   - Open the endpoint and **Reveal** the signing secret (it starts `whsec_`).
     Add it as the GitHub secret `STRIPE_WEBHOOK_SECRET`.

   Do not add `invoice.payment_failed`. The worker ignores it on purpose,
   because Stripe retries a failed payment before it cancels the subscription.

   Puzzle Suite shares this Stripe account. The worker ignores its
   subscriptions, so nothing needs to change for it.

---

## 3. Resend (sign-in emails)

1. Sign up at resend.com. Go to **Domains → Add Domain**. Use a subdomain you
   control, such as `mail.<your-domain>`. Resend asks for a subdomain, not the
   bare domain.
2. Open the domain's **Records** tab. Add every record to your DNS host exactly
   as Resend shows it. If the DNS host is Cloudflare, a CNAME record must not be
   proxied (the orange cloud must be off), or verification never finishes.
   Verification usually takes about 15 minutes. It can take up to 72 hours.
   After it verifies, Resend suggests adding a DMARC record.
3. Go to **API Keys** and create a key that can send email. Copy it at once.
   Add it as the GitHub secret `RESEND_API_KEY`. Check the permission name on
   screen when you create it, as Resend's labels change.
4. Add a GitHub variable `AUTH_FROM_EMAIL` with the sender on the verified
   domain, in this form: `Maths Suite <login@mail.<your-domain>>`.

---

## 4. Google sign-in

1. Open the Google Cloud console, **Google Auth Platform → Clients**
   (`console.developers.google.com/auth/clients`). Pick or create a project.
2. If the console asks you to register the app first, do it on the **Branding**
   page. Use the app name "Maths Suite" and your support email. On the
   **Audience** page, choose **External**. That lets any Google account sign in.
3. Choose **Create client**, then the type **Web application**. Under
   **Authorised redirect URIs**, add exactly
   `WORKER/api/auth/oauth/callback/google`. It must start with `https://` and
   have no trailing slash. Choose **Create**.
4. Copy the **Client ID** into the GitHub variable `GOOGLE_CLIENT_ID`. Copy the
   **client secret** into the GitHub secret `GOOGLE_CLIENT_SECRET`. Google shows
   the secret once, when the client is created. If you lose it, make a new client
   and update both GitHub values.

While the app is in **Testing** on the Audience page, only the test users you
list can sign in. Publish it before you launch to the public. Check Google's
Audience page for what publishing needs at that point.

---

## 5. Microsoft sign-in

1. Open the Microsoft Entra admin center (`entra.microsoft.com`). Go to **Entra
   ID → App registrations → New registration**.
2. Name it "Maths Suite sign-in". Under **Supported account types**, choose
   **Any Entra ID Tenant + Personal Microsoft accounts**. This is what lets
   school, work and personal accounts all sign in, and it matches the worker's
   `common` sign-in endpoint. Under **Redirect URI**, choose **Web** and enter
   `WORKER/api/auth/oauth/callback/microsoft`. Choose **Register**.
3. On the app's **Overview** page, copy the **Application (client) ID** into the
   GitHub variable `MICROSOFT_CLIENT_ID`.
4. Under **Manage → Authentication**, check that the Web redirect URI from step 2
   is listed. To add one later, choose **Add Redirect URI**, then **Web**, then
   **Configure**.
5. Under **Certificates & secrets → Client secrets**, choose **New client
   secret**. Give it a description and an expiry, then **Add**. Copy the
   **Value**, not the Secret ID, at once. Microsoft shows it once only. Add it as
   the GitHub secret `MICROSOFT_CLIENT_SECRET`.

Microsoft client secrets expire. When this one does, Microsoft sign-in stops
working. Put the expiry date in your calendar, and repeat this step for a new
secret before it passes.

The menu names in step 5 may differ slightly on screen. Follow the purpose of
each step.

---

## 6. Give GitHub the values and deploy again

In **Settings → Secrets and variables → Actions**:

| Kind | Name | Value |
| --- | --- | --- |
| Variable | `APP_URL` | Only if the app is not at `https://4bzdog.github.io/maths-suite`. No trailing slash. |
| Variable | `GOOGLE_CLIENT_ID` | from section 4 |
| Variable | `MICROSOFT_CLIENT_ID` | from section 5 |
| Variable | `AUTH_FROM_EMAIL` | from section 3 |
| Secret | `STRIPE_SECRET_KEY` | from section 2 |
| Secret | `STRIPE_WEBHOOK_SECRET` | from section 2 |
| Secret | `RESEND_API_KEY` | from section 3 |
| Secret | `GOOGLE_CLIENT_SECRET` | from section 4 |
| Secret | `MICROSOFT_CLIENT_SECRET` | from section 5 |

The deploy workflow does not run by itself when these change. Run it by hand:
**Actions → Deploy payment server → Run workflow**. Its summary should then
read "set" for the Stripe secret key, the webhook signing secret, email
sign-in, Google sign-in and Microsoft sign-in.

Each deploy passes the sign-in variables, so a deploy cannot drop them. The
secrets are uploaded whenever they are given.

**Release order.** The worker and the app depend on each other. The app now
sends its token to `/api/verify` and `/api/auth/complete`, and the worker now
requires it for a Google or Microsoft sign-in and for verifying a checkout. So:

1. Deploy the worker (above), and check that `/api/identity` answers.
2. Only then merge the change that sets `workerUrl` (section 7). The app is
   published to GitHub Pages on every push to `main`, so the merge is when the
   live app starts talking to the worker.
3. Do not run this worker against an app built before the sign-in and checkout
   changes of PR #317. Google and Microsoft sign-in would fail, and a returning
   buyer would wait for the webhook.

---

## 7. Point the app at the worker

Set `STRIPE_CONFIG.workerUrl` in `payments/config.js` to `WORKER`, with no
trailing slash. This is a code change, so open a pull request for it. Until it
is set, the app treats the worker as absent, and Pro and sign-in show "coming
soon".

Merge it only after section 6 is done, and with both Pro price IDs set (section
2). Merging publishes the app straight away, so the live app would then point at
the worker.

---

## 8. Test it in Stripe test mode

Open the app at its GitHub Pages address.

1. **Email sign-in.** Use **Sign in with email** with an address you can read.
   Open the link within 15 minutes. The account panel should show that address.
2. **Google and Microsoft.** Sign in with each. The account panel should show the
   address for each account. A cancelled sign-in should show a message, not an
   error page.
3. **Pro checkout.** Choose Pro. In Stripe's test checkout use the card
   `4242 4242 4242 4242`, any future date and any CVC. After you return, the
   account should show Pro.
4. **Webhook.** In **Workbench → Webhooks**, open the endpoint and check its
   event deliveries. Each one should show a 200 response.
5. **Manage billing.** It should open Stripe's customer portal.
6. **Cancel.** Cancel the test subscription in the portal. Once Stripe sends
   the cancellation, the account should drop to Free.

Only then consider going live. Going live means live-mode prices, a live
secret key, a second webhook endpoint with its own signing secret, and the
worker's secrets updated to match. Leave that until the business details are
settled.

---

## 9. AI question drafting (optional, off until you turn it on)

"Generate with AI" lets Pro users draft questions with Claude. It is off until
you do all of these. Nothing is sent to the model before then, and nothing is
billed.

1. Make an API key at the Anthropic console (Settings, then API keys). The key
   is billed per use, so keep it to this app.
2. On GitHub, go to Settings, then Secrets and variables, then Actions, and add
   the secret `ANTHROPIC_API_KEY`.
3. On the same page, open Variables and add `AI_MONTHLY_BUDGET_USD`, the most
   the worker may spend in a Sydney month in US dollars (for example `10`).
   Blank means no AI calls at all. Optionally add `AI_MODEL`:
   `claude-sonnet-5-6` (the default) or `claude-haiku-5-5`, which costs about a
   twentieth as much. Leave `AI_ENABLED` unset for now.
4. Run the deploy: Actions, then Deploy payment server, then Run workflow. The
   summary should say "AI drafting: switch off, key set, monthly budget 10".
5. When you are ready to test, set the variable `AI_ENABLED` to `1` and run the
   deploy again. The summary should then say "switch on". The app also needs
   its own switch, `AI_CONFIG.enabled` in `payments/config.js`, set to `true`
   by a code change. Until that change is made, the button stays hidden.

The per-user caps (20 requests a day and 150 a month) are in `AI_CONFIG` in
`payments/config.js`. Changing them needs a new deploy of the worker.

## Troubleshooting

- **The deploy job is skipped.** The Cloudflare secrets are missing.
- **Deploy fails with a `workers.dev` message.** Register a subdomain under
  **Workers & Pages → Overview**, then run the workflow again.
- **The summary's identity check is not 200.** Open the run log. The worker
  failed to start, or the deploy did not reach it.
- **Google or Microsoft shows a redirect URI error.** The URI registered with the
  provider must match the worker address exactly. It must be `https`, have no
  trailing slash, and end in `/api/auth/oauth/callback/google` or `.../microsoft`.
  If the worker moves to a custom domain, update both registrations.
- **Sign-in says "coming soon".** `workerUrl` is still empty, or that provider's
  client ID or secret is not set. The deploy summary says which.
- **Email never arrives.** Check the domain is verified in Resend, look at
  Resend's logs for the send, and check the spam folder.
- **Webhook responses are 400.** The signing secret is wrong. Test-mode and
  live-mode endpoints each have their own secret. Check the endpoint is a
  Snapshot destination, not Thin.
- **Webhook responses are 4xx or 5xx.** Open the endpoint's event deliveries in
  Workbench for the message.
- **Manage billing fails.** The customer portal is not turned on (section 2,
  step 2).

---

## Related

- [`README.md`](README.md): how the worker works, its endpoints and the data it
  keeps.
- [`wrangler.toml`](wrangler.toml): the worker's settings file. The deploy
  workflow sets the values that matter, so you do not edit it for setup.
- [`.github/workflows/deploy-worker.yml`](../.github/workflows/deploy-worker.yml):
  the deploy, and the list of variables and secrets it reads.
