# Indonesian tipping platform: payment gateways, money flow, regulation

Research for **kirimkopi**, a creator-support / tipping platform for Indonesia (like Buy Me a Coffee or Ko-fi).

- Researched on: **2026-12-09**
- Method: primary sources only (official docs, pricing pages, GitHub repos, regulator sites). Each doc's `updatedAt` / "last updated" date is given where the page shows one.
- Some sources could not be fetched (HTTP 403/404, or bot protection). Any claim that rests only on a search-engine snippet is marked **[unverified]**.
- **This is not legal or tax advice.** Section 4 separates what a regulation *says* from how it might *apply* to kirimkopi. Talk to an Indonesian payments/fintech lawyer and a tax consultant before launch.

---

## TL;DR

1. **The money flow is the hard part, not the checkout.** Midtrans lists "Service Providers Processing Payments on Behalf of Unregistered Sub-Merchants" as business type #13 it will not work with. Its examples include "Software platforms facilitating transactions for unregistered sub-merchants" ([Midtrans, updated 2026-06-04](https://docs.midtrans.com/docs/can-all-types-of-businesses-accept-payments-through-midtrans)). A plain "collect all tips into kirimkopi's merchant account, then pay creators out" model therefore needs Midtrans's explicit approval in writing before any build.
2. **Bank Indonesia's rules name "forwarding funds (disbursement) to merchants" as a supporting-provider (Penyelenggara Penunjang) activity.** That activity must be done in cooperation with a licensed PJP, and the supporting provider may not access or administer the source of funds ([PBI 23/6/PBI/2021, Pasal 9–10](https://www.bi.go.id/id/publikasi/peraturan/Documents/PBI_230621.pdf)). PBI 10/2025 took effect on 31 Mar 2026. It adds supporting-provider categories and a registration duty for the "critical" and "important" categories ([PBI 10/2025, Pasal 65–68, 186](https://www.bi.go.id/id/publikasi/peraturan/Documents/PBI-102025.pdf)).
3. **Each gateway documents a split or sub-merchant product:** Xendit xenPlatform, Midtrans "Partner Solutions" transaction split, and DOKU Sub Account and Split Settlement. All of them assume the platform is a **business entity** and the recipients are **registered (KYC'd) merchants or accounts**.
4. **Small-ticket economics favour QRIS and e-wallets.** Virtual accounts cost a flat ~Rp4,000–5,500 per payment, which is 16–22% of a Rp25,000 tip. Since **1 Oct 2026**, Bank Indonesia's QRIS MDR is **0% for transactions ≤ Rp100,000 for all regular merchant categories** ([BI](https://www.bi.go.id/id/publikasi/ruang-media/cerita-bi/Pages/mdr-qris.aspx)). Midtrans's pricing page still shows QRIS at 0.7% ([Midtrans pricing](https://midtrans.com/pricing)), so ask Midtrans which rate it actually applies.
5. **Indonesian competitors all charge creators 5–10%, and all run the collect-then-disburse model under a PT entity.** Saweria and Trakteer take 5%, Sociabuzz 5% on tips, KaryaKarsa 10%, and most add a ~Rp5,000–5,500 withdrawal fee.

---

## 1. Midtrans

### 1.1 Products: Snap vs Core API vs Payment Link

| Product | What it is | Fit for tipping |
|---|---|---|
| **Snap** (hosted checkout) | The backend `POST`s to `/snap/v1/transactions` with a unique `order_id` and an integer `gross_amount`. The frontend opens the payment page with `snap.js` (pop-up `snap.pay(token)`, embedded `snap.embed`, or `redirect_url`). Sandbox: `https://app.sandbox.midtrans.com/snap/v1/transactions`. Production: `https://app.midtrans.com/snap/v1/transactions`. Auth is HTTP Basic with the Server Key as username and an empty password ([Snap integration guide, updated 2025-11-12](https://docs.midtrans.com/docs/snap-snap-integration-guide)). | **Best fit for the MVP.** Our own page collects the tip amount and message, then the backend creates a Snap token for that exact amount. Midtrans hosts every payment method's UI. |
| **Core API** (custom UI) | You build the payment UI yourself; it works for web, app, POS, and IoT. Snap is the default if you don't integrate Core API. Core API must be **activated via a form** ([Midtrans FAQ, updated 2025-11-11](https://docs.midtrans.com/docs/what-is-core-api-how-to-integrate-core-api-into-my-system)). | Later, e.g. to render a QRIS code inline on stream overlays. More work and needs an activation request. |
| **Payment Link** | No-code hosted link created in the dashboard. It supports **"Dynamic Amount"**, where the customer types the amount, and the docs name donations as a use case. Optional min/max limits and a suggested amount. Since June 2026 each link gets an auto-generated QR code ([Payment Link, updated 2026-07-06](https://docs.midtrans.com/docs/payment-link-overview)). A Payment Link API exists but is labelled **BETA** ([Payment Link via API, updated 2025-11-10](https://docs.midtrans.com/docs/payment-link-via-api)). | Good for a manual pilot, not for a multi-creator platform. A link belongs to one merchant account, the API is beta, and dynamic-amount links cannot carry item details. |

**Why Snap:** a tip is a one-off, variable-amount payment. Snap lets the backend set `gross_amount` per transaction and keeps PCI and payment-method UI off our servers (sources as above). Core API only becomes worth it when a custom in-page QRIS render matters.

### 1.2 Payment methods and fees (official pricing page)

Source: [midtrans.com/pricing](https://midtrans.com/pricing). The page shows no "last updated" date, only "© 2026".

| Method | Fee (EN section) | Notes |
|---|---|---|
| QRIS | 0.7% | The page says EN fees exclude VAT except QRIS, GoPay and ShopeePay. **Possibly outdated vs BI's 0% MDR for ≤Rp100k since 1 Oct 2026** (see §4.2). |
| GoPay | 2% | |
| ShopeePay | 2% (EN) / **1.5% (ID section)** | The EN and ID sections conflict. |
| DANA | 1.5% | |
| OVO | 1.5% | |
| Virtual Account: BCA, BNI, Mandiri, Permata, BRI, CIMB, Danamon, BSI, SeaBank, Bank Saqu | Rp4,000 flat | |
| Cards (Visa, MC, JCB, Amex, UnionPay) | 2.9% + Rp2,000 | |
| Over the counter (Indomaret, Alfamart, Alfamidi, DAN+DAN) | Rp5,000 | |
| Akulaku PayLater / Kredivo | 1.7% / 2% | |
| Payouts | Bank Rp5,000; GoPay Rp2,500 (EN) / **Rp1,000 (ID)** | The EN and ID sections conflict. |

- No setup fee and no subscription fee. Fees apply only per successful transaction ([pricing](https://midtrans.com/pricing)).
- The page notes that "gaming and digital product" companies are subject to different e-wallet rates ([pricing](https://midtrans.com/pricing)). Whether a tipping platform counts as "digital product" is **[unverified]**; ask sales.
- The Midtrans QRIS FAQ says the MDR "set by Bank Indonesia for regular-type merchants is 0.7%" ([FAQ, updated 2025-11-11](https://docs.midtrans.com/docs/what-is-the-applicable-transaction-fee-for-qris)). **This predates BI's 1 Oct 2026 change and is likely outdated.**
- Individuals and business entities get different sets of payment methods, and some methods need extra activation forms ([Midtrans, updated 2025-11-11](https://docs.midtrans.com/docs/differences-in-available-payment-methods-between-individuals-and-business-entities)). The exact matrix is only in an image or a Google Doc and was not read: **[unverified]**.

**Implication for tips:** on a Rp25,000 tip, a VA costs Rp4,000 (16%), GoPay Rp500 (2%), and QRIS Rp175 at 0.7%, or Rp0 if the BI 0% rule is passed through.

### 1.3 HTTP notification (webhook), signature, statuses, idempotency

Source: [HTTP(S) Notification / Webhooks, updated 2026-12-07](https://docs.midtrans.com/docs/https-notification-webhooks).

**Delivery**
- Midtrans sends a JSON `POST` to the Payment Notification URL set in the dashboard (Settings > Configuration).
- The URL must be publicly reachable: no localhost, no auth-protected URL, no VPN, no unusual ports.
- Respond with `200` within about 5 seconds; Midtrans times out at 15 seconds.

**Retries**
- Retry count depends on your response: `500` → 1 retry; `503` → 4 retries; `400`/`404` → 2 retries; `301`/`302`/`303` → no retry; `307`/`308` → redirect followed; any other failure → 5 retries.
- Retries come at about 2, 10, 30, 90 and 210 minutes, with jitter.

**Signature**
```
signature_key == SHA512(order_id + status_code + gross_amount + ServerKey)
```
Compare the result with the `signature_key` field in the notification. The doc names the last term "SignatureSecretKey". Midtrans now has a separate "Signature Secret Key" in Settings > Access Keys ([Switching to Production, updated 2026-12-07](https://docs.midtrans.com/docs/switching-to-production-mode)), so confirm which key your account uses.

**Verification**
- Always confirm the status with the **GET Status API**. The official libraries' `notification()` helpers already do this.
- Treat frontend (Snap.js) callbacks as untrusted.

**Idempotency and ordering**
- Duplicate notifications happen, so dedupe on `order_id`.
- Notifications can arrive out of order (e.g. `settlement` before `pending`). Re-query status, or ignore `pending`.

**Success rule**
- `transaction_status` is `settlement`, or `capture` for cards.
- If `fraud_status` is present, it must be `accept`.
- `status_code` is `200`.

**Statuses:** `capture`, `settlement`, `pending`, `deny`, `cancel`, `expire`, `failure`, `refund`, `partial_refund`, `authorize`.

**Status-check API:** `GET {BASE_URL}/v2/{order_id | transaction_id}/status`. It works for both Snap and Core API. For BI-SNAP and DANA, use `transaction_id` only ([Get Transaction Status, updated 2026-04-21](https://docs.midtrans.com/reference/get-transaction-status)).

### 1.4 Sandbox vs production; onboarding (KYC)

**Sandbox and production** ([Switching to Production Mode, updated 2026-12-07](https://docs.midtrans.com/docs/switching-to-production-mode)):
- They are separate environments with **separate Server Key, Client Key and Signature Secret Key**.
- In the libraries, set `isProduction=true`.
- For production, drop `.sandbox` from the `snap.js` URL.

**Required documents** ([Midtrans, updated 2025-11-11](https://docs.midtrans.com/docs/what-are-the-legal-documents-required-for-midtrans-account-registration)):
- **Individual (domestic):** owner's KTP and NPWP.
- **Business entity (PT, CV, PMA):** latest deed, Ministry of Law decree (SK Kemenkumham), director's KTP or passport, director's NPWP, company NPWP, NIB/SIUP/TDP, and other business licences.

**Other requirements**
- **Bank account name must match the entity type:** a PT/CV needs a company account, an individual needs a personal account ([Midtrans FAQ](https://docs.midtrans.com/docs/can-i-register-as-a-merchant-with-legal-entity-pt-cv-but-the-bank-account-is-in-my-personal-name-or-vice-versa)).
- **Website criteria:** the site must be live, its products clearly described, and prices shown in IDR ([Midtrans FAQ](https://docs.midtrans.com/docs/what-are-the-website-or-application-criterias-for-registering-a-midtrans-account)).
- **One account, multiple sites:** allowed only within the same domain and business scope ([Midtrans FAQ](https://docs.midtrans.com/docs/can-i-use-one-midtrans-account-to-manage-multiple-websites-or-businesses)).
- **Prohibited businesses:** #13 is "Service Providers Processing Payments on Behalf of Unregistered Sub-Merchants" ([Midtrans, updated 2026-06-04](https://docs.midtrans.com/docs/can-all-types-of-businesses-accept-payments-through-midtrans)). **This is the key risk; see §3.**

**Merchant withdrawal (Midtrans → our own bank)** ([Midtrans FAQ, updated 2025-11-10](https://docs.midtrans.com/docs/how-can-i-have-my-money-in-my-account-payout)):
- Funds become withdrawable ≥3 business days after the transaction.
- Withdrawal itself has "no additional fee".
- Minimum Rp10,000; auto-withdrawal needs ≥Rp50,000.
- Requested before 11:00 → same day; at or after 11:00 → next day.
- Withdrawal is unavailable from 00:00 to 01:00.
- The billing page separately lists a "Bank Transfer Fee" when the payout bank differs from Midtrans's bank ([Receiving Your Fund](https://docs.midtrans.com/docs/receive-your-fund)).

### 1.5 Payouts (formerly Iris): paying creators

**What it is** ([Payouts overview, updated 2026-11-16](https://docs.midtrans.com/docs/disbursement-overview)):
- Payouts (formerly **Iris**) disburses to Indonesian **bank accounts and e-wallets**.
- Two schemes:
  - **Aggregator:** you top up a deposit balance held in Midtrans's bank accounts. Onboarding is faster.
  - **Facilitator:** the payout source is your own bank account, which must be registered with the bank and with Midtrans.
- Real-time transfer to Mandiri, CIMB, BCA, Danamon, BNI, BRI and Permata. Other banks go via SKN.
- Maker/Creator and Approver roles, multi-layer approval, IP whitelist, API key management, and a beneficiary whitelist protected by 2FA.
- A sandbox account is **requested via Sales/Support**.

**API** ([HTTP(S) Request](https://docs.midtrans.com/reference/https-request)):
- Base URL: sandbox `https://app.sandbox.midtrans.com/iris`, production `https://app.midtrans.com/iris`.
- `POST /api/v1/payouts` creates single or bulk payouts. The **`X-Idempotency-Key` header is required.** E-wallet payouts use `beneficiary_bank` = `gopay`/`ovo` with a phone number ([Create Payout, updated 2026-07-06](https://docs.midtrans.com/reference/create-payout)).
- `POST /api/v1/beneficiaries` needs the Creator role ([Create Beneficiaries, updated 2026-06-25](https://docs.midtrans.com/reference/create-beneficiaries)).
- Bank account validation endpoint ([Validate Bank Account, updated 2026-02-19](https://docs.midtrans.com/reference/validate-bank-account)).
- Bank codes: OVO goes via `cimb_va` ([List of Supported Banks, updated 2026-11-03](https://docs.midtrans.com/reference/list-of-supported-banks)).
- Payout statuses: `approved`, `rejected`, `processed`, `completed`, `failed`. A `processed` payout with bank issues is reconciled to `completed` or `failed` on D+1 ([Payout Notification](https://docs.midtrans.com/reference/notification)).
- **Fees:** per the pricing page, bank Rp5,000 and GoPay Rp2,500 (EN) or Rp1,000 (ID) ([pricing](https://midtrans.com/pricing)).
- **Eligibility for individuals vs companies is not stated in the docs read. [unverified]**

### 1.6 Official SDKs

The official libraries are listed at [Library & Plugins (updated 2025-11-11)](https://docs.midtrans.com/docs/midtrans-api-libraries-plugins). Last release and activity were checked through the GitHub API on 2026-12-09.

| Language | Repo | Latest release | Notes |
|---|---|---|---|
| Node.js | [Midtrans/midtrans-nodejs-client](https://github.com/Midtrans/midtrans-nodejs-client) (`midtrans-client`) | 1.4.3, 2025-06-03 | README includes an **Iris** client (`new midtransClient.Iris`) and `transaction.notification()`. |
| PHP | [Midtrans/midtrans-php](https://github.com/Midtrans/midtrans-php) | v2.6.2, 2025-03-18 | No Iris section in the README. |
| Python | [Midtrans/midtrans-python-client](https://github.com/Midtrans/midtrans-python-client) | v1.4.1, 2022-03-18 | **Stale.** |
| Go | [Midtrans/midtrans-go](https://github.com/Midtrans/midtrans-go) | v1.3.8, 2024-03-28 | Has an `iris` package. |
| Java | [Midtrans/midtrans-java](https://github.com/Midtrans/midtrans-java) | v3.2.2, 2026-04-08 | |
| Ruby | [veritrans/veritrans-ruby](https://github.com/veritrans/veritrans-ruby) | tag v1.1, last push 2023-08 | **Stale.** |

---

## 2. Alternatives (compact comparison)

| | **Midtrans** | **Xendit** | **DOKU** | **Duitku** | **Tripay** | **Flip for Business** |
|---|---|---|---|---|---|---|
| Hosted checkout | Snap, Payment Link | Payment Session (hosted or embedded) ([docs, 2026-03-06](https://docs.xendit.co/docs/payment-sessions-overview)) | DOKU Checkout ([docs](https://developers.doku.com/accept-payments/doku-checkout)) | Pop/redirect via `v2/inquiry` ([API docs](https://docs.duitku.com/api/id/)) | Closed and Open Payment ([docs](https://tripay.co.id/developer)) | Payment Link, web checkout ([docs](https://docs.flip.id/)) |
| Webhook auth | SHA512 `signature_key` + GET status | `x-callback-token` header; up to 6 retries with exponential backoff; out-of-order delivery possible ([docs, 2025-06-20](https://docs.xendit.co/docs/handling-webhooks)) | HMAC-SHA256 over `Client-Id`/`Request-Id`/`Timestamp`/`Target`/`Digest` ([docs](https://developers.doku.com/get-started-with-doku-api/notification/best-practice)) | HMAC-SHA256 callback signature; legacy MD5 deprecated as of April 2026 ([API docs](https://docs.duitku.com/api/id/)) | `X-Callback-Signature` = HMAC-SHA256(raw JSON, private key) ([docs](https://tripay.co.id/developer)) | Validation token in callback ([FAQ, last updated 2026-12-07](https://docs.flip.id/docs/faq/general-faq/)) |
| QRIS | 0.7% (page) | **[unverified]**: pricing page returned 403 | >Rp100k: 0.7%; ≤Rp100k: 0% MDR + Rp1,000 processing fee, effective 1 Nov 2026 ([pricing](https://www.doku.com/en-us/pricing)) | 0.7% ([pricing](https://www.duitku.com/en/pricing/)) | Rp750 + 0.7% ([docs](https://tripay.co.id/developer)) | **[unverified]**: pricing 403 |
| E-wallets | GoPay 2%, OVO/DANA 1.5%, ShopeePay 2%/1.5% | **[unverified]** | DANA 1.5%, OVO 2–3.18%, ShopeePay 2–4%, no GoPay listed | OVO/DANA/LinkAja 1.67%, ShopeePay 2% | OVO/DANA/ShopeePay 3% (min Rp1,000) | **[unverified]** |
| VA | Rp4,000 | **[unverified]** | Rp4,000 (BCA Rp4,500) | Rp3,000 (BCA Rp5,000, Mandiri Rp4,000) | Rp4,250 (BCA Rp5,500) | **[unverified]** |
| Payout / disbursement | Payouts (Iris): Rp5,000 bank | Payouts API, BI-FAST ~15 min, limit Rp250M ([docs, 2026-07-09](https://docs.xendit.co/docs/payout-coverage-indonesia)); fee **[unverified]** | Transfer Service: Rp1,500 (BI-FAST, Rp10k–250M); bank-account validation Rp500 ([pricing](https://www.doku.com/en-us/pricing)) | BI-FAST Rp2,500, Online Rp5,000, e-wallet Rp2,500 ([pricing](https://www.duitku.com/en/pricing/)); **company merchants only** ([FAQ](https://www.duitku.com/en/frequently-asked-questions/)) | Homepage now markets domestic transfer and remittance ([tripay.co.id](https://tripay.co.id/)); fee **[unverified]** | Core product (bulk disbursement) ([docs](https://docs.flip.id/docs/intro/)); fee **[unverified]** |
| Split / platform | Partner Solutions `transaction_split_settings` (§3) | **xenPlatform** sub-accounts + split rules (§3) | Sub Account V2, Split Settlement (§3) | None found in the docs read | None found | None found |
| Onboarding | Individual (KTP + NPWP) **or** business | **Individuals and PT Perorangan currently not accepted** ([docs, 2026-12-04](https://docs.xendit.co/docs/indonesia-business-documents)) | Individual (KTP) or company **[unverified, snippet only]** ([QRIS doc](https://docs.doku.com/get-started/manage-business/manage-payment-methods/qris)) | Individual: KTP + NPWP + bank account in the same name ([FAQ](https://www.duitku.com/en/frequently-asked-questions/)) | **[unverified]** | Sign-up at business.flip.id ([docs](https://docs.flip.id/)); requirements **[unverified]** |
| Other fees | None | **USD 50 monthly minimum** (except first month); processing fee per API or Payment Link transaction ([docs, 2026-12-03](https://docs.xendit.co/docs/transaction-fees)) | "No setup fees, no monthly fees" | Displayed prices **include VAT** | Rp3,000 surcharge to the customer at Indomaret/Alfamart | — |
| Official SDKs | Node, PHP, Python, Go, Java, Ruby | [xendit-node/php/python/go](https://github.com/xendit) v7.0.0 (2025-05-29) | Node, Java, PHP, Python, Go (SNAP SDK, **VA only**) ([docs](https://developers.doku.com/developer-kit/libraries-and-sdk)) | Not checked | Not checked | Postman collection ([docs](https://docs.flip.id/)) |

**Notes**
- **Duitku** publishes its BI approval number (23/660/DKSP/Srt/B) and its Kominfo PSE number on its own pricing page ([pricing](https://www.duitku.com/en/pricing/)). Sandbox is `sandbox.duitku.com`; production is `passport.duitku.com` ([API docs](https://docs.duitku.com/api/id/)).
- **Tripay:** Open Payment allows customer-entered amounts and reusable payment codes, but the fee can be charged only to the merchant. Closed Payment fees can be passed to the customer ([docs](https://tripay.co.id/developer)). Tripay's BI licence status was **not found on any page read: [unverified]**. Its homepage has pivoted to "transfer & remittance" ([tripay.co.id](https://tripay.co.id/)), so treat it as higher risk as a primary gateway.
- **Flip:** sandbox base URL `https://bigflip.id/big_sandbox_api`, production `https://bigflip.id/api/`, Basic auth with the secret key ([FAQ](https://docs.flip.id/docs/faq/general-faq/)). Trakteer's ToS describes Flip as a "Bank Indonesia-licensed funds-transfer operator" ([Trakteer ToS](https://new.trakteer.id/terms)). That is a third-party claim, not checked against BI's register.
- **Xendit:** per its docs, a payout fee is charged on completed payouts, and the processing fee also applies to payouts and refunds ([docs](https://docs.xendit.co/docs/transaction-fees)).

---

## 3. Money flow: split/sub-merchant vs collect-then-disburse

### 3.1 What each provider documents

**Xendit xenPlatform** ([overview, updated 2026-10-01](https://docs.xendit.co/docs/xenplatform-overview); [sub-accounts](https://docs.xendit.co/docs/sub-accounts); [split payments, updated 2026-07-07](https://docs.xendit.co/docs/split-payments))
- A master account creates **sub-accounts**, each with a separate balance and transaction history. The docs describe the model as "collect, split, and route payments to sub-accounts while taking a fee or commission."
- **KYC for each sub-account is mandatory.** Either the platform verifies on the sub-account's behalf, or it sends the owner an invitation link.
- Requests are made on behalf of a sub-account with the `for-user-id` header ([accept payments for sub-accounts](https://docs.xendit.co/docs/accepting-payments-for-sub-accounts)).
- Split rules (`POST /split_rules`) take a flat or percent amount and are applied with the `with-split-rule` header. A 100% split fails because fees must still be deducted.
- **Blocker for kirimkopi today:** Xendit does not accept individuals or PT Perorangan as the account holder ([Indonesia documents, updated 2026-12-04](https://docs.xendit.co/docs/indonesia-business-documents)). Whether individual creators can be *sub-accounts* is **[unverified]**.

**Midtrans Partner Solutions**
- `transaction_split_settings` splits `gross_amount` and the MDR fee across merchant IDs, by percentage or (Snap only) fixed amounts ([Snap partner features](https://docs.midtrans.com/reference/partner-checkout-advanced-features); [Core API partner features](https://docs.midtrans.com/reference/partner-core-advanced-features); both updated 2026-10-28).
- The recipients are **Midtrans merchants under one Partner ID** ([Merchant vs Partner account](https://docs.midtrans.com/docs/difference-between-merchant-account-and-partner-account)).
- Implication: each creator would be a KYC'd Midtrans merchant (individuals need KTP + NPWP, per §1.4).
- No public self-serve API for creating sub-merchants was found. How partners enrol is **[unverified]**; contact sales.

**DOKU**
- **Sub Account V2** creates sub-accounts, receives payments, splits, holds and pays out. It is available for an "Indonesian Business Account only" and is activated via Sales ([docs](https://developers.doku.com/wallet-as-a-service/sub-account/sub-account-v2)).
- **Split Settlement** applies percentage splits to verified settlement bank accounts. It is only for "Aggregator Merchant" setups and works with Checkout and Direct API ([docs](https://developers.doku.com/accept-payments/finance-and-settlement/split-settlement)).
- Pricing for these products is "custom" ([pricing](https://www.doku.com/en-us/pricing)).

**Collect-then-disburse (pool + payout)**
- Midtrans's own Payouts docs describe aggregator and facilitator schemes for *sending* money ([Payouts overview](https://docs.midtrans.com/docs/disbursement-overview)).
- Xendit lists "Platform Balance Withdrawal" and "Marketplace escrow" as payout use cases ([payouts overview](https://docs.xendit.co/docs/send-payouts-overview); [payouts via API](https://docs.xendit.co/docs/payouts-via-api)).
- **But** Midtrans's acceptable-business list rejects platforms "facilitating transactions for unregistered sub-merchants" ([Midtrans](https://docs.midtrans.com/docs/can-all-types-of-businesses-accept-payments-through-midtrans)).

### 3.2 Model comparison

| | Split / sub-merchant | Collect-then-disburse |
|---|---|---|
| Regulatory posture | Funds route to KYC'd recipients at the PJP. kirimkopi does not hold creator money. | kirimkopi holds creators' money between collection and payout. This looks like "forwarding funds to merchants", a Penyelenggara Penunjang activity with BI prudential rules on holding periods (§4.1). |
| Gateway acceptance | Built for this, but requires a business entity and a partner or platform agreement. | Explicitly at odds with Midtrans's prohibited item #13 unless creators are registered; needs written approval. |
| Creator onboarding friction | Higher: each creator does PG-level KYC (KTP, NPWP). | Lower: platform-level KYC only. |
| What competitors do | — | Saweria and Trakteer describe exactly this model (§5). |

---

## 4. Regulatory (Indonesia)

> What follows separates **what the text says** (quoted or paraphrased with citation) from **interpretation** (marked *Interpretation*). Get a written opinion from an Indonesian payments lawyer before launch.

### 4.1 Payment-system licensing (Bank Indonesia)

**PBI 23/6/PBI/2021 on PJP** ([PDF](https://www.bi.go.id/id/publikasi/peraturan/Documents/PBI_230621.pdf); [BI page](https://www.bi.go.id/id/publikasi/peraturan/Pages/PBI_230621.aspx)) says:
- **PJP activities:** (a) source-of-funds information, (b) payment initiation and/or acquiring services, (c) source-of-funds administration, and (d) remittance (Pasal 2).
- **Acquiring includes disbursement to merchants:** acquiring covers forwarding payment transactions and can include "meneruskan dana (disbursement) kepada Penyedia Barang dan/atau Jasa" (Pasal 4(3)(e)).
- **"Every party acting as a PJP must obtain a licence from Bank Indonesia"** (Pasal 11).
- **Penyelenggara Penunjang (supporting provider)** is a party cooperating with a PJP (Pasal 1 angka 6). Conditions (Pasal 9):
  - control of transaction processing stays with the PJP;
  - the supporting provider gives only technical support or solutions;
  - the supporting provider **may not access or administer the source of funds**.
- **Supporting services listed in Pasal 10(b)** include:
  - "penyelenggara perdagangan melalui sistem elektronik yang memfasilitasi pembayaran" (an e-commerce operator facilitating payment), and
  - "layanan meneruskan dana (disbursement) kepada Penyedia Barang dan/atau Jasa".
- **Prudential rules (Pasal 132):** BI may set rules for supporting providers that forward payments from a PJP to merchants: a clear fund-management agreement with an SLA, **a holding period that does not exceed what BI or the SRO sets**, and no placement of the funds in risky assets.
- **Closed-loop e-money (Pasal 162):** issuing closed-loop e-money with a float below Rp1 billion is exempt from the PJP licence.

**PBI 10/2025 on Payment System Industry Regulation** ([PDF](https://www.bi.go.id/id/publikasi/peraturan/Documents/PBI-102025.pdf)) says:
- **Dates:** signed 24 Dec 2025, **effective 31 Mar 2026** (Pasal 186).
- **Repeals** PBI 22/23/PBI/2020 on the Payment System (Pasal 185).
- **Keeps PBI 23/6/2021** (and its implementing rules) in force where not contradictory (Pasal 184).
- **Supporting-provider categories:** "critical", "important" and "standard" (Pasal 65).
  - Critical and important providers support initiation, authorisation, clearing or settlement.
  - Standard providers support pre- and post-transaction activities.
- **Registration with BI** is required for critical and important providers, within 3 years of the regulation taking effect. PSPs must work only with registered providers in those categories (Pasal 67–68).

*Interpretation (not verified with counsel)*
- Using a licensed PG for acceptance does **not by itself** settle kirimkopi's status.
- If kirimkopi only sends payment requests to the PG and the PG settles directly to creators (the split/sub-merchant model), kirimkopi looks like a technical or e-commerce supporting provider.
- If kirimkopi pools tips and later disburses them, it is performing "disbursement to merchants". The rules treat that as either a PJP acquiring activity or a supporting-provider activity that must sit under a PJP's cooperation agreement, with holding-period limits.
- Which category (critical, important or standard) BI would assign is **unknown**; the implementing PADG for PBI 10/2025 was not found or read.
- Any **prepaid "coins" or wallet balance for supporters** risks being treated as e-money. Avoid it in the MVP.

### 4.2 QRIS MDR (Bank Indonesia)

- **Effective 1 Oct 2026** (BI press release No. 28/159/DKom, 17 Aug 2026), per BI ([MDR QRIS page](https://www.bi.go.id/id/publikasi/ruang-media/cerita-bi/Pages/mdr-qris.aspx); [press release](https://www.bi.go.id/id/publikasi/ruang-media/news-release/Pages/sp_2815926.aspx)):

  | Merchant category | Amount | MDR |
  |---|---|---|
  | UMI (micro) | ≤ Rp500k | 0% |
  | UMI (micro) | > Rp500k | 0.3% |
  | UKE / UME / UBE | ≤ Rp100k | 0% |
  | UKE / UME / UBE | > Rp100k | 0.7% |
  | Education | > Rp100k | 0.6% |
  | SPBU | > Rp100k | 0.4% |
  | BLU, PSO, G2P, P2G incl. **"donasi sosial (nirlaba)"** | any | 0% |

- **The MDR "is borne by the merchant and must not be charged to consumers"** ([BI](https://www.bi.go.id/id/publikasi/ruang-media/cerita-bi/Pages/mdr-qris.aspx)).
- QRIS has a maximum of Rp10,000,000 per transaction. The governing rule is PADG 21/18/PADG/2019 as amended, most recently by PADG No. 3/2025 ([BI QRIS page](https://www.bi.go.id/id/fungsi-utama/sistem-pembayaran/ritel/kanal-layanan/qris/default.aspx)).
- *Interpretation:* "fee paid by supporter" toggles, which competitors offer (§5), may conflict with the no-surcharge rule **for QRIS**. Confirm how PGs separate MDR from their own "processing fees". DOKU, for example, adds Rp1,000 on ≤Rp100k QRIS ([DOKU pricing](https://www.doku.com/en-us/pricing)).

### 4.3 Donations / public fundraising (UU 9/1961)

- **UU 9/1961, Pasal 1:** "pengumpulan uang atau barang" means "any effort to obtain money or goods for development in the fields of **social welfare, mental/religious/spiritual, physical, and culture**."
- **Pasal 2:** prior permission is required. The exceptions are collections obliged by religious or customary law, or those held "dalam lingkungan terbatas" (within a limited circle).
- **Pasal 3:** permits are given to associations and social organisations.
- Sources: [UU 9/1961 PDF](https://peraturan.bpk.go.id/Download/40418/UU%20Nomor%209%20Tahun%201961.pdf). JDIH BPK lists its status as "Berlaku" (in force) ([JDIH BPK](https://peraturan.bpk.go.id/Details/51166/uu-no-9-tahun-1961)).
- The implementing rule is Permensos 8/2021 ([JDIH BPK](https://peraturan.bpk.go.id/Details/217212/permensos-no-8-tahun-2021)), amended by Permensos 8/2024 ([JDIH BPK](https://peraturan.bpk.go.id/Details/311984/permensos-no-8-tahun-2024)). **Neither text was read: [unverified details]**.
- *Interpretation:* a tip to a creator for the creator's own benefit is arguably **not** a public collection "for development in social welfare…". But a creator running a **charity drive or a disaster fundraiser** on kirimkopi may fall under UU 9/1961 and need a PUB permit.
- **Product implication:** the ToS should forbid social/charity fundraising without the creator showing a PUB permit, and the "donation" wording should be avoided in favour of "dukungan" or "tip".
- **Lawyer question:** whether "culture" (kebudayaan) in Pasal 1 could catch arts patronage.

### 4.4 Tax (needs a tax consultant)

**Platform commission**
- The commission is kirimkopi's own business revenue.
- **PPN** applies only once kirimkopi is a PKP (VAT-registered business). PMK 164/2023 covers the PPh treatment for businesses with "certain gross turnover" *and* the duty to report the business for PKP registration ([JDIH Kemenkeu summary](https://jdih.kemenkeu.go.id/dok/pmk-164-tahun-2023/summary)). The exact threshold and the current PPN rate and tax base were **not verified from the primary text**.

**Creator income**
- Tips are income to the creator, but no DJP primary source specific to tips was read: **[unverified]**.
- **PP 55/2022 final 0.5% scheme:** individuals with gross turnover ≤ Rp4.8bn per year can use it ([PP 55/2022](https://peraturan.go.id/id/pp-no-55-tahun-2022)).
- **PP 20/2026** (in force 22 Apr 2026) amends PP 55/2022. Per the JDIH summary, it extends the scheme for individuals whose term ended in tax year 2024 or 2025, and **excludes "jasa bebas" (independent personal services)** ([JDIH Kemenkeu summary](https://jdih.kemenkeu.go.id/dok/pp-20-tahun-2026/summary)). That summary page says it is AI-generated, so **verify against the PP text**. Many creators may fall under "pekerjaan bebas" and therefore outside the 0.5% scheme.
- **Rp500 juta exemption:** per the PMK 164/2023 summary, individuals with turnover up to Rp500 juta are not taxed under the final scheme ([JDIH Kemenkeu](https://jdih.kemenkeu.go.id/dok/pmk-164-tahun-2023/summary)).

**Marketplace PPh 22 collection (PMK 37/2025)**
- PMK 37/2025 appoints designated PMSE operators to collect 0.5% PPh 22 from merchants ([PMK 37/2025 PDF](https://jdih.kemenkeu.go.id/api/download/ca01c2bc-8e46-4509-a7a5-a5ca13f84599/2025pmkeuangan037.pdf); the download failed).
- Per DJP search snippets, four marketplaces were designated (Shopee, Tokopedia, Lazada, Blibli), with collection starting 1 Oct 2026 ([DJP](https://pajak.go.id/en/node/120661)). The page returned 404 when fetched: **[unverified]**.
- *Interpretation:* kirimkopi is not a designated collector today. Designation could happen later; monitor DJP.

**What competitors do:** Saweria's and KaryaKarsa's ToS put tax duties on each party ([Saweria terms](https://saweria.co/terms); [KaryaKarsa terms](https://karyakarsa.com/terms)). KaryaKarsa says creators get 90% "before … taxes that may apply" ([KaryaKarsa FAQ](https://help.karyakarsa.com/sering-ditanyakan/faqs)).

### 4.5 PSE registration (Komdigi, formerly Kominfo)

- **Permenkominfo 5/2020, Pasal 2:** every private-scope electronic system operator (PSE Lingkup Privat) must register. That includes sites and apps that offer goods or services or process personal data for transactions ([JDIH Komdigi](https://jdih.komdigi.go.id/produk_hukum/view/id/759/t/peraturan+menteri+komunikasi+dan+informatika+nomor+5+tahun+2020)).
- Registration is done via OSS; the portal is [pse.komdigi.go.id](https://pse.komdigi.go.id/home).
- Komdigi has warned unregistered PSEs that access blocking is possible ([Komdigi news](https://portal.komdigi.go.id/kanal-publik/berita-kini/10354)). The news page itself was not read: **[unverified]**.
- **Competitor practice:** Trakteer and Sociabuzz display their PSE numbers, 004312.01/DJAI.PSE/07/2022 and 000781.01/DJAI.PSE/06/2021 ([Trakteer ToS](https://new.trakteer.id/terms); [Sociabuzz](https://sociabuzz.com/faq/tribe)). kirimkopi should register before launch.

---

## 5. Indonesian competitors (from their own pages)

| | Entity | Gateway(s) named | Creator fee | Payout |
|---|---|---|---|---|
| **Saweria** | PT Harta Tahta Sukaria ([terms](https://saweria.co/terms)) | ToS names OVO and GoPay as "Payment Gateway" and describes QRIS funds cleared daily to Saweria's bank account, then sent on ([terms](https://saweria.co/terms)) | 5% (6% OVO), min Rp150. PG fee of 0.8–2% borne by the streamer, or added for the supporter. Withdrawal Rp5,000. Rp10,000/month charge after 6 inactive months ([FAQ](https://saweria.co/faq), [terms](https://saweria.co/terms)) | Min tip Rp1,000; min withdrawal Rp50,000. Funds confirmed ~3 business days by the PG, then sent on business days ([FAQ](https://saweria.co/faq)); ToS says ≤2×24h ([terms](https://saweria.co/terms)) |
| **Trakteer** | PT Apresiasi Karya Nusantara; PSE 004312.01/DJAI.PSE/07/2022 ([terms, updated 2025-09-17](https://new.trakteer.id/terms)) | **Midtrans, Xendit, iPay88, Flip Bisnis** ([terms](https://new.trakteer.id/terms)) | 5% admin fee ([FAQ](https://trakteer.id/faq)). The ToS fee breakdown list is missing from the page. PG fee is borne by the creator or the supporter (creator's choice). Withdrawal Rp5,000 ([terms](https://new.trakteer.id/terms)) | Up to 5 business days after request ([FAQ](https://trakteer.id/faq)) |
| **Sociabuzz** | PT Komunika Lintas Maya; PSE 000781.01/DJAI.PSE/06/2021 ([FAQ page footer](https://sociabuzz.com/faq/tribe)) | Not named on the pages read: **[unverified]** | 5% on tips and digital products; 20% on services ([terms](https://sociabuzz.com/info/terms)) | 1 business day after withdrawal request ([terms](https://sociabuzz.com/info/terms)) |
| **KaryaKarsa** | PT Karya Karsa Indonesia ([terms](https://karyakarsa.com/terms)) | Content policy references Midtrans and Xendit terms ([terms](https://karyakarsa.com/terms)). The FAQ refers to "Payment Gateway (OVO, Gopay, DANA, dll)" ([FAQ](https://help.karyakarsa.com/sering-ditanyakan/faqs)) | 10%, plus a Rp5,500 transfer fee ([FAQ](https://help.karyakarsa.com/sering-ditanyakan/faqs)) | Balance withdrawable 5 days after support; min Rp100,000; arrives ≤3 business days ([withdrawal guide](https://help.karyakarsa.com/panduan-kreator/panduan-dashboard-kreator/menu-dashboard/penarikan-saldo-program-witrdrawal)) |

**Patterns**
- All four are **PT entities**.
- All run **collect-then-disburse** with a **~5–10%** take rate and a **~Rp5,000** withdrawal fee.
- Most let the creator choose who pays the PG fee. See the §4.2 caveat for QRIS.

---

## 6. Reference products (Buy Me a Coffee, Ko-fi)

**Buy Me a Coffee** ([FAQ](https://help.buymeacoffee.com/en/articles/4539170-frequently-asked-questions); [help centre](https://help.buymeacoffee.com/en/))
- **Fees:** 5% transaction fee and no monthly fee; all features are free.
- **Payments:** cards, Apple Pay and Google Pay, processed by Stripe.
- **Payouts:** via Stripe once the balance reaches $10. The first payout triggers a human moderation review and typically takes 7–14 days ([payout timing](https://help.buymeacoffee.com/en/articles/6364717-when-are-payouts-processed)).
- **Card fee:** "Cover credit card fee" toggle decides whether the supporter or the creator pays it ([article](https://help.buymeacoffee.com/en/articles/8105320-how-to-eliminate-the-credit-card-fee-from-your-earnings)).
- **Feature areas** (help-centre collections): one-time supports, memberships, shop, posts/gallery/messages, integrations, and stream alerts.

**Ko-fi.** All Ko-fi pages returned 403. **[unverified, search snippets only]**:
- 0% platform fee on one-time tips on the free plan.
- 5% on shop, memberships, monthly tips and commissions.
- Ko-fi Gold (~$12/month) removes the 5% on new items.
- PayPal and Stripe processing fees apply on top.
- Sources: [help.ko-fi.com](https://help.ko-fi.com/hc/en-us/articles/360002506494-Does-Ko-fi-take-a-fee), [ko-fi.com/gold](https://ko-fi.com/gold).

**MVP scope suggested by these references:**
- Creator page with tip, amount presets and message.
- Supporter-visible feed.
- Stream-alert overlay, the core use case for Saweria and Trakteer.
- Creator dashboard: balance, withdrawals, KYC.

Defer memberships, shop and commissions.

---

## 7. Recommended MVP stack

1. **Gateway: Midtrans Snap**, with a Midtrans Payouts (Iris) account for disbursement.
   - Snap gives a backend-set variable amount with hosted UI (§1.1).
   - It has a documented webhook contract (SHA512 signature, GET status, idempotent on `order_id`) (§1.3).
   - Midtrans accepts individual or business merchants (§1.4).
   - The official Node SDK covers both Snap and Iris (§1.6).
   - Trakteer names Midtrans among its PGs, so the model is commercially proven locally (§5).
   - **Fallback: DOKU**, which has sub-account and split products, the cheapest published disbursement (Rp1,500 BI-FAST), and a published QRIS ≤Rp100k structure (§2–3).
   - Xendit xenPlatform is the cleanest platform product but **does not accept individuals or PT Perorangan** as the account holder (§3.1).
2. **Entity: incorporate a PT (not PT Perorangan) before going live.** Every competitor is a PT (§5). Xendit, DOKU Sub Account and Duitku disbursement all require a company (§2, §3).
3. **Money flow: get it in writing from the gateway before writing payout code.**
   - Preferred: Midtrans Partner transaction split or DOKU Sub Account, so creators are registered sub-merchants (§3.1).
   - If Midtrans approves collect-then-disburse for this business model despite prohibited item #13, use Payouts with `X-Idempotency-Key` and keep holding periods short (§1.5, §4.1 Pasal 132).
4. **Payment-method defaults: QRIS first, e-wallets second; hide VA and retail for tips under ~Rp50k.** Flat Rp4,000–5,000 fees take 16%+ of a Rp25k tip (§1.2). Confirm that Midtrans passes through BI's 0% QRIS MDR for ≤Rp100k (§4.2).
5. **Compliance checklist before launch:**
   - PSE registration (§4.5).
   - ToS banning charity or public fundraising without a PUB permit (§4.3).
   - No supporter prepaid wallet or "coins" in the MVP (§4.1, Pasal 162).
   - No QRIS MDR surcharge to supporters (§4.2).
   - Creator KYC (KTP, bank account name match) mirroring the PG's own rules (§1.4).

**Top risks**
| Risk | Why | Mitigation |
|---|---|---|
| PG rejects or later terminates the account for "processing on behalf of unregistered sub-merchants" | Midtrans prohibited item #13 (§1.4) | Disclose the model at onboarding; use partner, split or sub-account products; get written approval |
| BI classification of kirimkopi as a supporting provider or PJP; fund-holding rules | PBI 23/6 Pasal 9–11, 132; PBI 10/2025 Pasal 65–68 (§4.1) | Legal opinion; split model; short payout cycles |
| Fees eat small tips | VA and retail flat fees (§1.2) | QRIS default; minimum tip per method |
| Pricing drift (QRIS MDR, EN/ID page conflicts) | BI changed MDR on 1 Oct 2026; Midtrans EN/ID sections conflict (§1.2, §4.2) | Get a signed rate card from sales |
| Tax obligations for platform and creators | PPN/PKP, PP 55/2022 as amended by PP 20/2026, possible future PMSE designation (§4.4) | Tax consultant; issue creators annual earnings statements |

---

## Open questions / unverified

- **Midtrans:**
  - Will it accept a tipping platform under prohibited item #13, and under which arrangement?
  - Is Partner Solutions transaction split available to new partners, and how are creator merchants enrolled?
  - Is Payouts (Iris) available to individual merchants?
  - Which "Signature Secret Key" vs Server Key is used in `signature_key` for new accounts?
  - Does it pass through BI's 0% QRIS MDR for ≤Rp100k?
  - Do the "digital product" e-wallet rates apply?
- **Xendit:** pricing page (403); whether individuals can be sub-accounts; payout fees.
- **Flip for Business:** pricing (403); account requirements.
- **Tripay:** BI licence status; whether the payment gateway product is still actively offered.
- **DOKU:** individual onboarding requirements (search snippet only); Sub Account pricing.
- **Ko-fi:** all figures come from search snippets (pages returned 403).
- **Sociabuzz:** gateway(s) used.
- **Regulation:**
  - The implementing PADG for PBI 10/2025 (supporting-provider categories and thresholds) was not found or read.
  - The SRO's or BI's maximum holding period for funds forwarded to merchants (PBI 23/6 Pasal 132(b)).
  - The texts of Permensos 8/2021 and 8/2024 were not read.
- **Tax:**
  - PMK 37/2025 text (download failed) and DJP pages (404 on fetch).
  - PP 20/2026 details come from an AI-generated JDIH summary.
  - PKP threshold and current PPN rate/base not verified from primary text.
  - No DJP guidance specific to tip income was found.

---

## Sources

**Midtrans**
- https://midtrans.com/pricing
- https://docs.midtrans.com/llms.txt
- https://docs.midtrans.com/docs/https-notification-webhooks (2026-12-07)
- https://docs.midtrans.com/docs/snap-snap-integration-guide (2025-11-12)
- https://docs.midtrans.com/docs/what-is-core-api-how-to-integrate-core-api-into-my-system (2025-11-11)
- https://docs.midtrans.com/docs/payment-link-overview (2026-07-06)
- https://docs.midtrans.com/docs/payment-link-via-api (2025-11-10)
- https://docs.midtrans.com/reference/get-transaction-status (2026-04-21)
- https://docs.midtrans.com/docs/switching-to-production-mode (2026-12-07)
- https://docs.midtrans.com/docs/what-are-the-legal-documents-required-for-midtrans-account-registration (2025-11-11)
- https://docs.midtrans.com/docs/differences-in-available-payment-methods-between-individuals-and-business-entities (2025-11-11)
- https://docs.midtrans.com/docs/what-are-the-website-or-application-criterias-for-registering-a-midtrans-account (2025-11-11)
- https://docs.midtrans.com/docs/can-i-register-as-a-merchant-with-legal-entity-pt-cv-but-the-bank-account-is-in-my-personal-name-or-vice-versa (2025-11-11)
- https://docs.midtrans.com/docs/can-i-use-one-midtrans-account-to-manage-multiple-websites-or-businesses (2025-11-11)
- https://docs.midtrans.com/docs/can-all-types-of-businesses-accept-payments-through-midtrans (2026-06-04)
- https://docs.midtrans.com/docs/how-can-i-have-my-money-in-my-account-payout (2025-11-10)
- https://docs.midtrans.com/docs/receive-your-fund (2025-11-11)
- https://docs.midtrans.com/docs/what-is-the-applicable-transaction-fee-for-qris (2025-11-11)
- https://docs.midtrans.com/docs/disbursement-overview (2026-11-16)
- https://docs.midtrans.com/reference/https-request (2025-11-10)
- https://docs.midtrans.com/reference/create-payout (2026-07-06)
- https://docs.midtrans.com/reference/create-beneficiaries (2026-06-25)
- https://docs.midtrans.com/reference/validate-bank-account (2026-02-19)
- https://docs.midtrans.com/reference/list-of-supported-banks (2026-11-03)
- https://docs.midtrans.com/reference/notification (2025-11-10)
- https://docs.midtrans.com/docs/midtrans-api-libraries-plugins (2025-11-11)
- https://docs.midtrans.com/reference/partner-checkout-advanced-features (2026-10-28)
- https://docs.midtrans.com/reference/partner-core-advanced-features (2026-10-28)
- https://docs.midtrans.com/docs/difference-between-merchant-account-and-partner-account (2025-11-11)

**Midtrans SDKs on GitHub**
- https://github.com/Midtrans/midtrans-nodejs-client
- https://github.com/Midtrans/midtrans-php
- https://github.com/Midtrans/midtrans-python-client
- https://github.com/Midtrans/midtrans-go
- https://github.com/Midtrans/midtrans-java
- https://github.com/veritrans/veritrans-ruby

**Xendit**
- https://docs.xendit.co/docs/xenplatform-overview (2026-10-01)
- https://docs.xendit.co/docs/sub-accounts (2026-10-01)
- https://docs.xendit.co/docs/split-payments (2026-07-07)
- https://docs.xendit.co/docs/accepting-payments-for-sub-accounts (2026-07-07)
- https://docs.xendit.co/docs/handling-webhooks (2025-06-20)
- https://docs.xendit.co/docs/indonesia-business-documents (2026-12-04)
- https://docs.xendit.co/docs/transaction-fees (2026-12-03)
- https://docs.xendit.co/docs/payout-coverage-indonesia (2026-07-09)
- https://docs.xendit.co/docs/send-payouts-overview (2026-07-08)
- https://docs.xendit.co/docs/payouts-via-api (2025-07-06)
- https://docs.xendit.co/docs/payment-sessions-overview (2026-03-06)
- https://www.xendit.co/en/pricing/ (403, not read)
- https://github.com/xendit

**DOKU**
- https://www.doku.com/en-us/pricing
- https://developers.doku.com/accept-payments/doku-checkout
- https://developers.doku.com/get-started-with-doku-api/notification/best-practice
- https://developers.doku.com/accept-payments/finance-and-settlement/split-settlement
- https://developers.doku.com/wallet-as-a-service/sub-account/sub-account-v2
- https://developers.doku.com/developer-kit/libraries-and-sdk
- https://docs.doku.com/get-started/manage-business/manage-payment-methods/qris (snippet only)

**Duitku**
- https://www.duitku.com/en/pricing/
- https://docs.duitku.com/api/id/
- https://docs.duitku.com/disbursement/id/
- https://www.duitku.com/en/frequently-asked-questions/

**Tripay**
- https://tripay.co.id/developer
- https://tripay.co.id/

**Flip for Business**
- https://docs.flip.id/
- https://docs.flip.id/docs/intro/
- https://docs.flip.id/docs/faq/general-faq/ (2026-12-07)

**Bank Indonesia**
- https://www.bi.go.id/id/publikasi/peraturan/Documents/PBI_230621.pdf
- https://www.bi.go.id/id/publikasi/peraturan/Pages/PBI_230621.aspx
- https://www.bi.go.id/id/publikasi/peraturan/Documents/PBI-102025.pdf
- https://www.bi.go.id/id/publikasi/ruang-media/cerita-bi/Pages/mdr-qris.aspx
- https://www.bi.go.id/id/publikasi/ruang-media/news-release/Pages/sp_2815926.aspx
- https://www.bi.go.id/id/fungsi-utama/sistem-pembayaran/ritel/kanal-layanan/qris/default.aspx

**Fundraising (Kemensos)**
- https://peraturan.bpk.go.id/Details/51166/uu-no-9-tahun-1961
- https://peraturan.bpk.go.id/Download/40418/UU%20Nomor%209%20Tahun%201961.pdf
- https://peraturan.bpk.go.id/Details/217212/permensos-no-8-tahun-2021 (not read)
- https://peraturan.bpk.go.id/Details/311984/permensos-no-8-tahun-2024 (not read)

**Tax**
- https://peraturan.go.id/id/pp-no-55-tahun-2022
- https://jdih.kemenkeu.go.id/dok/pp-20-tahun-2026/summary
- https://jdih.kemenkeu.go.id/dok/pmk-164-tahun-2023/summary
- https://jdih.kemenkeu.go.id/api/download/ca01c2bc-8e46-4509-a7a5-a5ca13f84599/2025pmkeuangan037.pdf (download failed)
- https://pajak.go.id/en/node/120661 (404 on fetch)

**PSE (Komdigi)**
- https://jdih.komdigi.go.id/produk_hukum/view/id/759/t/peraturan+menteri+komunikasi+dan+informatika+nomor+5+tahun+2020
- https://pse.komdigi.go.id/home
- https://portal.komdigi.go.id/kanal-publik/berita-kini/10354 (not read)

**Competitors**
- https://saweria.co/faq
- https://saweria.co/terms
- https://trakteer.id/faq
- https://new.trakteer.id/terms (2025-09-17)
- https://sociabuzz.com/info/terms
- https://sociabuzz.com/faq/tribe
- https://karyakarsa.com/terms
- https://help.karyakarsa.com/sering-ditanyakan/faqs
- https://help.karyakarsa.com/panduan-kreator/panduan-dashboard-kreator/menu-dashboard/penarikan-saldo-program-witrdrawal

**Reference products**
- https://help.buymeacoffee.com/en/articles/4539170-frequently-asked-questions
- https://help.buymeacoffee.com/en/articles/6364717-when-are-payouts-processed
- https://help.buymeacoffee.com/en/articles/8105320-how-to-eliminate-the-credit-card-fee-from-your-earnings
- https://help.buymeacoffee.com/en/
- https://help.ko-fi.com/hc/en-us/articles/360002506494-Does-Ko-fi-take-a-fee (403, snippet only)
- https://ko-fi.com/gold (403, snippet only)
