# kirimkopi MVP plan

- Written: 2026-12-10, after five rounds of product interviews with the owner. It replaces the 2026-12-09 draft.
- Design: [design/README.md](./design/README.md) and [design/design-notes.md](./design/design-notes.md). The screens in `design/screens/` are the visual source of truth. This plan lists every place where the build differs from them.
- Background: [research/indonesian-tipping-platform-payment-gateways.md](./research/indonesian-tipping-platform-payment-gateways.md) and [research/midtrans-individual-tip-pages.md](./research/midtrans-individual-tip-pages.md). The first was written for a hosted platform, so ignore its money-flow and licensing recommendations.

## What kirimkopi is

An open-source (MIT), self-hosted tip page for Indonesian creators, like Buy Me a Coffee or Ko-fi. Each creator deploys their own copy to their own Cloudflare account and connects their own Midtrans merchant account, usually as an individual. Supporters pay by QRIS, and Midtrans settles straight to the creator's bank. There is no platform fee, and the maintainer never touches money.

One creator per deployment. No multi-tenant features, splits, payouts or commission.

## Who it is for first

1. **The owner**, as creator #1. Their page is the first to go through Midtrans production review.
2. **Creators who share a link in their bio**: writers, artists, open-source maintainers. Streamers come later, when the OBS overlay is built.

MVP creators can fork a GitHub repo, press the Deploy to Cloudflare button and paste one secret. A path for creators who can't do that comes after the MVP. The Midtrans account must always belong to the creator. Someone deploying for a creator must never use their own account, because Midtrans bans processing payments for unregistered sub-merchants (prohibited item #13).

## MVP is done when

The owner's page is live in **Midtrans production** on their own domain, and at least one real QRIS tip has settled and shows in their dashboard. Sandbox alone does not count.

## Scope

The screens below are in `design/screens/`. The **Changes from the design** lines are decisions made after the design.

### Setup wizard (`/setup`, shown until an admin account exists)

- **Step 1, admin account** (`setup/step-1-admin.html`): email, password of at least 10 characters, and the setup secret.
  - **Change from the design:** the creator types the `KIRIMKOPI_SECRET` they set when deploying, instead of a token copied from `docker compose logs`. Change the hint copy to match.
  - Keep the design's rate limit on wrong secrets.
- **Step 2, Midtrans** (`setup/step-2-midtrans.html`): sandbox/production mode, server key, client key, webhook URL with copy button, "Test connection" and "Skip for now". The design's key checks stay: a server key pasted as client key, and an `SB-` key used in production.
  - **Change from the design:** the payment-method picker becomes one fixed line, "QRIS".
  - **Change from the design:** "QRIS atau e-wallet" copy becomes "QRIS" everywhere.
- **Step 3, profile** (`setup/step-3-profile.html`): display name, bio, avatar and cover upload, accent colour (Kayu Manis `#b4532a` plus the 6 presets, any hex allowed), price per coffee, default language.
- **Step 4, done** (`setup/step-4-done.html`): links to the admin area. The "Midtrans skipped" variant applies when step 2 was skipped.

### Creator page (`/`, `public/creator-page.html`)

- Profile header with cover, avatar, name, bio and social links (https only). There is an ID/EN switch and light/dark mode.
- **Tiers** of 1, 3 or 5 coffees × price per coffee.
  - **Change from the design:** the default price is **Rp5.000**, and the allowed range is **Rp5.000–Rp1.000.000**. The design used Rp15.000 and Rp1.000–Rp1.000.000.
- **Custom amount:** Rp5.000–Rp10.000.000, as in the design. Rp10.000.000 is the QRIS limit per payment.
- **Other fields:** name, message and an anonymous option.
- **Email field removed.** SMTP is cut, so the page is always the design's `no-email` state.
- **"Not accepting tips yet"** (`not-accepting` state) shows when Midtrans isn't connected. It also shows when the mode is production and the contact fields for the Ketentuan page are empty.
- **Footer:**
  - a link to the Ketentuan page;
  - "Dibuat dengan kirimkopi", linking to the repo. It's on by default, with an off switch in page settings. Neither link is in the design.
- **Sandbox notice:** a small "Mode sandbox" badge while the mode is sandbox, so nobody mistakes test payments for real ones. This is not in the design. Use the existing badge primitive.

### Payment and status page (`/tip/:orderId`, `public/payment-status.html`)

- Pay opens Midtrans Snap with `enabled_payments: ["other_qris"]`, so Snap goes straight to the QR code. Each payment window is 15 minutes (`expiry: {start_time, unit: "minute", duration: 15}`).
- The status page polls `GET /api/tips/:orderId`. It uses the design's states: pending, pending-timeout ("Cek lagi" after 30 minutes), paid, paid-custom, failed, expired and not-found.
- **Change from the design (O1):** the paid state names the supporter, "Terima kasih, Dewi!". Anonymous tips get the plain "Terima kasih!". This means adding `name` (null for anonymous) to the response.
- The page only trusts the database status, never the Snap pop-up callback.

### Ketentuan page (`/ketentuan`), new

This page has no design. Build it from the public page styles: a single text column with header and footer.

- It is generated in Indonesian and English from the creator's contact fields: legal name, email, WhatsApp and city.
- It covers what the Midtrans review looks for:
  - Tips are a voluntary thank-you for the creator's own work. No goods are delivered, and payment is in IDR only.
  - Refunds only for mistakes or duplicate payments, and how to ask for one.
  - What is stored: name and message.
  - What the page can't be used for: charity or social fundraising, giveaways, raffles, joki/rank boosting, adult content.
- The wording says "dukungan", "traktir" or "tip", never "donasi".

### Admin (`/admin`)

- **Login** (`admin/login.html`): email and password. It locks for 15 minutes after 5 failures, as drawn.
- **Dashboard** (`admin/dashboard.html`): totals and recent tips, with the not-accepting banner. Use only tips in the current mode.
- **Tip history** (`admin/tips.html`): status filter and CSV export by date range.
- **Page settings** (`admin/page-settings.html`): everything from setup step 3, plus:
  - **Change from the design:** a new "Kontak & ketentuan" section with legal name, email, WhatsApp and city.
  - The footer credit switch.
- **Integrations** (`admin/integrations.html`): the Midtrans card only. It covers change keys (same form as step 2), test, disconnect, mode and the webhook URL.
- **Account** (`admin/account.html`): change email and password. Changing the password logs out every other session.
- **Nav:** Overview, Tip history, Creator page, Integrations, Account, View my page, Log out.

### Interface language and theme

Indonesian by default, with an EN switch, following design-notes §6:
- i18next catalogs;
- the `kk_lang` cookie;
- Rupiah formatted `Rp15.000`;
- Asia/Jakarta dates.

Light and dark mode, plus one creator accent colour.

## Out of scope for the MVP

- Goals, the supporter wall, SMTP receipts and notifications, Discord, OBS overlays, Google TTS, and the embed/share widget. All were cut by the owner on 2026-12-10.
- Memberships. They were dropped entirely on 2026-12-09.
- Payment methods other than QRIS.
- Supporter accounts, wallets or coins.
- Built-in backups. The guide covers D1 Time Travel and the CSV export instead.
- Docker, VPS or Container Registry images.
- A no-terminal setup for non-technical creators.

## Architecture

One Cloudflare Worker, on the Workers Free plan.

| Part | Choice |
|---|---|
| Server | **Hono**, serving `/api/*`, the Midtrans webhook and `/img/*` |
| Front end | **React 19 + Vite + Tailwind 4**, served as Workers static assets through the Cloudflare Vite plugin. It is a single-page app with routes `/`, `/tip/:orderId`, `/ketentuan`, `/setup` and `/admin/*`. Tokens and primitives come from `design/` (`tokens.css`, `tailwind-theme.css`, `base.css`, `accent.js`, `icons.svg`, fonts). |
| Database | **D1**, with SQL migrations in `migrations/` |
| Images | **Workers KV**, binding `IMAGES`. The browser shrinks images before upload: cover up to 1600×600, avatar 400×400, each under 1 MB. They are served from `/img/:key` with long cache headers. No R2. |
| Deploy | A **Deploy to Cloudflare** button. It copies the repo to the creator's GitHub, creates D1 and KV, asks for `KIRIMKOPI_SECRET`, and connects Workers Builds. The deploy script runs `wrangler d1 migrations apply DB --remote && wrangler deploy`. |
| Updates | The Deploy button clones the repo (not a fork), so there is no **Sync fork**. The creator pulls upstream with git and pushes, and Workers Builds redeploys and migrates. See [deploy.md](./deploy.md#updates). |
| Domain | Sandbox can run on `*.workers.dev`. Production uses the creator's own domain, set as a Custom Domain on the Worker; HTTPS is automatic. Midtrans's merchant URL must be under 25 characters. |
| Language | TypeScript throughout |
| Tests | Vitest with `@cloudflare/vitest-plugin` for the API, with Midtrans mocked at `fetch`. Playwright smoke tests for the setup → tip → paid flow against `wrangler dev`. |
| CI | GitHub Actions: typecheck, unit and integration tests, build |
| License | MIT |

### Secrets and bindings

| Name | Kind | What it is for |
|---|---|---|
| `KIRIMKOPI_SECRET` | secret, entered at deploy (32+ characters; the guide links a generator) | Proves ownership in setup step 1. Keys are derived from it with HKDF: one encrypts the stored Midtrans server key (AES-GCM), one signs session cookies, one hashes IPs, one peppers passwords. Changing it logs everyone out and needs the Midtrans keys and admin password set again. |
| `DB` | D1 binding | All data |
| `IMAGES` | KV binding | Avatar and cover |

Midtrans keys and the sandbox/production mode are entered in the wizard and stored in D1, not as environment variables. Changing them needs no redeploy.

### Data model (D1)

```sql
CREATE TABLE admin (            -- at most one row
  id            INTEGER PRIMARY KEY CHECK (id = 1),
  email         TEXT NOT NULL,
  password_hash TEXT NOT NULL,  -- PBKDF2-SHA256 (30k) over HMAC(pepper, password), with salt and iteration count stored
  session_epoch INTEGER NOT NULL DEFAULT 0  -- bumped on password change to log out other sessions
);

CREATE TABLE settings (         -- profile, accent, price, default locale, contact fields,
  key   TEXT PRIMARY KEY,       -- footer switch, midtrans {mode, server_key_enc, client_key,
  value TEXT NOT NULL           -- last_tested_at, last_webhook_at}
);

CREATE TABLE tips (
  id             TEXT PRIMARY KEY,   -- Midtrans order_id: kk-<ulid>
  env            TEXT NOT NULL,      -- sandbox | production
  amount         INTEGER NOT NULL,   -- whole IDR
  coffees        INTEGER,            -- 1/3/5, or null for a custom amount
  name           TEXT,
  anonymous      INTEGER NOT NULL DEFAULT 0,
  message        TEXT,
  locale         TEXT NOT NULL,
  status         TEXT NOT NULL,      -- pending | paid | expired | failed | refunded
  midtrans_tx_id TEXT,
  ip_hash        TEXT,
  created_at     INTEGER NOT NULL,
  paid_at        INTEGER
);
CREATE INDEX tips_env_status_created ON tips(env, status, created_at);
CREATE INDEX tips_ip_created ON tips(ip_hash, created_at);

CREATE TABLE attempts (          -- rate limits for login and the setup secret
  key        TEXT NOT NULL,      -- e.g. login:<ip_hash>
  created_at INTEGER NOT NULL
);
CREATE INDEX attempts_key_created ON attempts(key, created_at);
```

Sessions are signed cookies that carry `session_epoch`, so there is no session table.

### API

The design names the first five rows. The rest follow its screens.

| Route | What |
|---|---|
| `GET /api/page` | Public profile, prices, `acceptingTips`, mode, client key |
| `POST /api/tips` | Validate the amount on the server, rate limit, create the pending tip and the Snap transaction, return the Snap token |
| `GET /api/tips/:orderId` | `{orderId, status, amount, coffees, name}` |
| `GET /api/admin/tips?status=&from=&to=`, `GET /api/admin/tips/export.csv?from=&to=` | History and CSV |
| `PUT /api/admin/profile` | Page settings, including contact fields |
| `GET /api/setup/status`, `POST /api/setup/admin`, `PUT /api/setup/midtrans`, `POST /api/setup/midtrans/test`, `PUT /api/setup/profile` | Wizard. Only work while no admin exists, or with a session during steps 2–3. |
| `POST /api/admin/login`, `POST /api/admin/logout`, `GET/PUT /api/admin/account` | Auth. `GET` returns the signed-in email; the SPA uses it to check the session. |
| `GET /api/admin/stats` | Dashboard totals |
| `GET/PUT/DELETE /api/admin/integrations/midtrans`, `POST …/test` | Integrations card |
| `POST /api/admin/uploads/:kind` (`avatar` or `cover`), `GET /img/:key` | Images in KV |
| `POST /api/midtrans/notification` | Webhook |

### Payments

- **Amount:** always computed on the server. For a tier it is `coffees × price`. A custom amount must be a whole number from 5.000 to 10.000.000.
- **Order ID:** `kk-<ulid>`.
- **Snap:** `POST /snap/v1/transactions` with Basic auth (server key, empty password). The host is `app.sandbox.midtrans.com` or `app.midtrans.com`, depending on the stored mode. `snap.js` uses the matching host and the stored client key.
- **Webhook:**
  1. Check `signature_key == SHA512(order_id + status_code + gross_amount + server_key)`.
  2. Confirm with `GET /v2/{order_id}/status`.
  3. Update the tip idempotently, with forward-only status changes.
  4. Return 200 fast.
  - `settlement` means paid. `expire`, `cancel`, `deny` and `failure` mean expired or failed. `refund` means refunded.
- **Lazy expiry:** pending tips older than 15 minutes show as expired even if the expire webhook never comes.
- **Rate limit:** at most about 10 unpaid tips per IP per 10 minutes.
- **Test connection:** `GET /v2/<random id>/status`. A 404 ("transaction doesn't exist") means the keys work, and a 401 means they don't. Check this behaviour in sandbox.
- No Midtrans SDK. The code makes plain `fetch` calls and computes SHA512 with WebCrypto.

## Milestones

| # | Milestone | Done when |
|---|---|---|
| M0 | **Skeleton:** Worker with Hono + React/Vite + Tailwind 4 using the design tokens, D1 + KV bindings, first migration, Deploy to Cloudflare button with `.dev.vars.example`, MIT `LICENSE`, CI | A fresh copy deploys from the button and serves the empty creator page |
| M1 | **Setup and auth:** wizard steps 1–4, login, account, sessions, rate limits, image upload to KV | A new deploy can be claimed with the secret, configured, and logged into |
| M2 | **Tip and pay:** creator page, `POST /api/tips`, Snap QRIS-only, webhook, status page, sandbox badge | In sandbox, a tip paid with Midtrans's QRIS simulator moves from pending to paid on the status page |
| M3 | **Admin:** dashboard, tip history, CSV, page settings with contact fields, integrations card, Ketentuan page, production gate | The creator runs everything from the admin area without touching code |
| M4 | **Polish and hardening:** full EN catalog, empty, loading and error states as drawn, tests for duplicate and out-of-order webhooks and bad signatures, Playwright smoke | The test plan below passes in CI |
| M5 | **Guide and launch:** deploy guide in English and Indonesian (Cloudflare, secret, Midtrans sandbox, custom domain, switching to production, Midtrans review checklist, backups with Time Travel and CSV). The owner deploys their own copy and applies for Midtrans production. | **MVP done** (see above) |
| M6 | **Pilot:** one link-in-bio creator the owner knows deploys their own copy | They receive a real tip, and their feedback is written up |

The Midtrans review can start as soon as M3 is deployed on the owner's domain. The reviewer needs a live page with IDR prices and the Ketentuan page.

## Test plan

**Unit tests**
- Signature check: good and bad keys, and `gross_amount` sent as `"15000.00"`.
- Amount rules: tiers, minimum and maximum, non-integer input, tampered tier amount, price-per-coffee range.
- Status mapping and forward-only changes.
- Encrypting and decrypting the server key.
- Password hashing.
- Rate-limit windows.

**Integration tests** (Workers test pool, with Midtrans mocked)
- Setup can't run twice. A wrong secret is rate limited.
- Create tip → `settlement` webhook → paid, and a duplicate webhook changes nothing.
- `settlement` before `pending` → the tip stays paid.
- A bad signature changes nothing.
- Sandbox tips are invisible in production views, and the reverse.
- In production mode, the creator page refuses tips until the contact fields are filled.
- Admin routes need a session. After a password change, old sessions fail.

**Playwright smoke test** against `wrangler dev`, with Midtrans mocked: wizard → creator page → tip → paid status page → shows in history.

**Manual checks in Midtrans sandbox**, before M5:
- A full QRIS payment through the simulator.
- Webhook delivery to `*.workers.dev`.
- 15-minute expiry.
- What the key test returns for good and bad keys.
- Which key signs webhooks on a new account.
- What QRIS-only Snap shows on desktop and on mobile.

## Risks and things to verify

| Risk | What we know | What to do |
|---|---|---|
| Midtrans may reject an individual's tip-only page | No rule forbids it, and no page says it's accepted. The research verdict is "unclear, leaning yes". | The Ketentuan page and IDR tiers cover the review checklist. Send the owner's parked email to Midtrans support before applying for production. DOKU Personal is the documented fallback. |
| A creator's other QRIS can swallow tips | Midtrans's one-QRIS-per-KTP rule reroutes **static** QRIS. Whether it affects **dynamic** Snap QRIS is unconfirmed. | Ask in the Midtrans email. The guide warns creators who already accept QRIS elsewhere. |
| Login may exceed the Free-plan CPU limit | Workers Free allows 10 ms CPU per request ([limits](https://developers.cloudflare.com/workers/platform/limits/)). Measured on Cloudflare (AKA-30): PBKDF2-SHA256 costs ~0.23 ms CPU per 1,000 iterations, so 100k (the workerd maximum) takes 21–24 ms. | **Decided:** 30,000 iterations (~7 ms), plus a pepper derived from `KIRIMKOPI_SECRET`, so a leaked D1 copy alone can't be cracked offline. The count is stored with each hash and can be raised later. |
| Which key signs webhooks | The docs mention a separate "Signature Secret Key" for newer accounts | Check in sandbox, and add a field to the Midtrans form only if it's needed |
| QRIS fee | BI set 0% MDR for payments ≤Rp100k from 1 Oct 2026, but Midtrans's pricing page still says 0.7% | Ask Midtrans. The guide says "0–0.7%". |
| Deploy button secret prompt | Cloudflare's docs say secrets can be declared in `.dev.vars.example` and resources are provisioned automatically ([deploy buttons](https://developers.cloudflare.com/workers/platform/deploy-buttons/)), but they don't say outright that the setup page asks for each value | Try it in M0. If it doesn't ask, the guide adds a step to set the secret in the Cloudflare dashboard. |
| Free-plan limits | 100,000 requests a day, 1,000 KV writes a day, D1 Time Travel of 7 days ([KV](https://developers.cloudflare.com/kv/platform/limits/), [D1](https://developers.cloudflare.com/d1/reference/time-travel/)) | Plenty for one creator without the overlay. The guide explains the 7-day restore window and recommends regular CSV exports. |
| Legal and tax | Not legal advice. Whether a creator's personal page needs PSE registration is unclear. | Out of MVP scope. The guide points creators to their own tax duties. |
