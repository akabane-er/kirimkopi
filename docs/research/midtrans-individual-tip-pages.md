# Midtrans for individual creators with a tip-only page

Can one Indonesian creator register their **own** Midtrans account as an **individual (perorangan)**, with a website that is only a "send me a tip" page, and keep that account active?

- Researched on: **2026-12-09**
- Method: primary sources only (docs.midtrans.com, midtrans.com, the public dashboard bundle, and the DOKU and Duitku sites for the fallbacks). Each page's `updatedAt` is given where the page has one. docs.midtrans.com pages were read as raw Markdown (`<page>.md`), which carries the `updatedAt` front-matter.
- Builds on [indonesian-tipping-platform-payment-gateways.md §1.4](./indonesian-tipping-platform-payment-gateways.md#14-sandbox-vs-production-onboarding-kyc). Nothing from that section is repeated unless needed here.
- **[unverified]** marks claims not confirmed on a primary page. **Not legal advice.**

---

## Verdict

**Unclear, leaning yes, under conditions.** No published Midtrans rule forbids it, but no Midtrans page says tip pages are accepted either. Approval is a manual review whose criteria assume a site that sells something.

What the primary sources show:

1. **Nothing in Midtrans's 15-item prohibited-business list covers tips, donations, crowdfunding, gifts or "support me" pages** ([prohibited list, updated 2026-06-04](https://docs.midtrans.com/docs/can-all-types-of-businesses-accept-payments-through-midtrans)). The list explicitly welcomes "individual sellers".
2. **Individuals can register.** Bank Transfer, GoPay and QRIS need only a KTP; cards also need an NPWP ([midtrans.com/passport](https://midtrans.com/passport)).
3. **Midtrans's own docs name donations as a use case** for its open-amount products: Payment Link "Dynamic Amount" ([updated 2026-07-06](https://docs.midtrans.com/docs/payment-link-overview)) and static QRIS ([updated 2025-11-11](https://docs.midtrans.com/docs/introduction-to-static-qris)).
4. **The website criteria are written for selling.** A reviewer checks for "products/services sold" and "price in IDR", and that the site matches "the business category you've registered" ([criteria, updated 2025-11-11](https://docs.midtrans.com/docs/what-are-the-website-or-application-criterias-for-registering-a-midtrans-account)). A bare "tip me" page with only a free-amount box is the weakest case.
5. **The only donation category Midtrans documents is the foundation (Yayasan) type**, labelled "Social Fund" / "Donasi Sosial" ([legal documents, updated 2025-11-11](https://docs.midtrans.com/docs/what-are-the-legal-documents-required-for-midtrans-account-registration)). A page that *looks* like charity may be pushed toward that type.
6. **No primary evidence was found** of individual creators using Midtrans for tip pages: no case study, partner listing or official tip/donation plugin.
7. **The merchant Terms & Conditions are not public.** They are emailed after you agree during onboarding ([passport, step 6](https://midtrans.com/passport)), so suspension and termination clauses could not be checked.

**Conditions that make approval likely (inferred from the criteria above, not stated by Midtrans):**

- Present the page as the creator's own creative work with preset IDR support tiers ("Traktir 1 kopi – Rp15.000"), not as charity.
- Link the creator's real public work and social accounts.
- Show contact details.
- Never use the words "donasi untuk…" for a social cause.
- Before going live, ask Midtrans in writing via the [registration contact form](https://midtrans.com/contact-us/registration-and-service-information/apakah-ada-jenis-usaha-yang-tidak-dapat-menggunakan-layanan-midtrans). The prohibited-list page itself says "each business type and payment method may have different compliance requirements" and points to that form.

**Fallback:** DOKU is the only gateway found whose docs **name "Content Creators"** as an example of its Personal (individual) account type ([DOKU, last updated 2026-09-17](https://docs.doku.com/get-started/activate-business/business-account)). See §7.

---

## 1. Prohibited and restricted businesses

**Source:** [Can all types of businesses accept payments through Midtrans?](https://docs.midtrans.com/docs/can-all-types-of-businesses-accept-payments-through-midtrans) (EN, updated 2026-06-04). The ID mirror is [Apakah semua tipe bisnis…](https://docs.midtrans.com/docs/apakah-semua-tipe-bisnis-dapat-menerima-pembayaran-melalui-midtrans) (updated 2026-06-04).

The opening sentence:

> "While we're open with different kinds of online businesses (i.e. individual sellers, SME's, multinational e-commerce companies, etc.), we cannot work with any business that engages in selling/providing the following:"

The 15 categories, with the exact headings:

| # | Category (exact) | Relevance to a tip page |
|---|---|---|
| 1 | Pornography or Adult Goods Supporting Sexual Activities | Only if the creator's content is adult. The ID text says "Menyediakan konten dewasa dalam bentuk apa pun", which means adult content in any form. **This matters for NSFW creators.** |
| 2 | Goods and/or Services Containing Dishonest, Deceptive, or Misleading Content | Examples include "Fraudulent schemes" and "Scams". |
| 3 | Dangerous Goods | — |
| 4 | Gambling Businesses and Other Businesses with Similar Gambling Concepts | Relevant if tips unlock giveaways, raffles or "gacha"-style rewards: "Lotteries" are listed. |
| 5 | Selling Copyright-Infringing or Counterfeit Products | — |
| 6 | Illegal Drugs, Narcotics, and Psychotropic Substances | — |
| 7 | Providing Cash-Out Services or Gestun (Gesek Tunai) | "Converting credit card or BNPL limits into cash through fictitious transactions **where no actual goods or services are provided**." A tip has no goods or service, so card and paylater tips are the closest pattern match to this risk. |
| 8 | Broker (Calo) Services for Government-Provided Services | It lists "Game boosting or rank-up services (Joki)". Gaming creators must not sell joki as a tip "reward". |
| 9 | Ponzi Schemes and Get-Rich-Quick Schemes | — |
| 10 | Illegal Businesses | Includes "Money laundering services". |
| 11 | Non-Profit Organizations Engaging in Profit-Seeking Activities | Not applicable to an individual. |
| 12 | Unregulated Law Firms or Accounting Companies | — |
| 13 | Service Providers Processing Payments on Behalf of Unregistered Sub-Merchants | "Providers of systems, software, web development services, POS systems, or similar platforms may only use payment services for their own service fees." One example is "Web developers accepting payments for their clients' products or services". **The Midtrans account must belong to the creator, not to whoever deploys kirimkopi for them.** |
| 14 | Goods and/or Services Involving Hacking or Unauthorized Access | — |
| 15 | Goods and/or Services Containing Hate Material | — |

**Words searched across all 573 docs.midtrans.com pages listed in [llms.txt](https://docs.midtrans.com/llms.txt):** donation/donasi, crowdfunding, fundraising, charity, tips, saweran, gift, and "collecting money without goods/services".

- **None of these words appears in any prohibition.** The only "no goods/services" wording is the gestun item (#7), and it is specific to converting card or BNPL limits into cash.
- "Donasi"/"donation" appears only in **positive** contexts:
  - Payment Link Dynamic Amount: "useful for usecases e.g. donations, repayments, tuition payments…" ([Payment Link, updated 2026-07-06](https://docs.midtrans.com/docs/payment-link-overview)).
  - Static QRIS: "Accepting donations/open amount transactions, the QRIS code can be displayed by merchants on the website or social media" ([Introduction to Static QRIS, updated 2025-11-11](https://docs.midtrans.com/docs/introduction-to-static-qris)). The ID page says "Penerimaan donasi/*open amount transaction*" ([Pengenalan QRIS Statis, updated 2025-11-11](https://docs.midtrans.com/docs/pengenalan-qris-statis)).
  - The Foundation document row (see §4).
- **The public dashboard bundle has no such words either.** The JS of `dashboard.midtrans.com/register` (fetched 2026-12-09) contains no "donasi", "donation", "charity" or "tipping" strings. The business-category picker is not in the public bundle, so the category list is **[unverified]**.
- **midtrans.com has an older, shorter list.** Its contact-form FAQ "Is there any type of business that cannot use Midtrans's services?" ([midtrans.com contact page](https://midtrans.com/contact-us/registration-and-service-information/apakah-ada-jenis-usaha-yang-tidak-dapat-menggunakan-layanan-midtrans), no date) lists only 5 items: "Illegal drugs and/or substances without BPOM license; Pornographic materials; Online gambling services; Counterfeit products; Any other goods or services that are prohibited by the Indonesian Government." The docs list (2026-06-04) is newer and stricter, so treat it as authoritative.
- **Pricing note:** "gaming and digital product" merchants get different e-wallet rates ([pricing](https://midtrans.com/pricing), no date). Whether tips count as "digital product" is **[unverified]**.

## 2. Website/app criteria a tip page must pass

**Source:** [What are the website or application criterias…](https://docs.midtrans.com/docs/what-are-the-website-or-application-criterias-for-registering-a-midtrans-account) (EN, updated 2025-11-11). The ID version is [Apa saja kriteria situs web…](https://docs.midtrans.com/docs/apa-saja-kriteria-situs-web-atau-aplikasi-untuk-melakukan-registrasi-akun-midtrans) (updated 2025-11-11).

> 1. "Your business website or application must be ready, active, accessible, and match with the business category you've registered on Midtrans."
> 2. "Make sure the information on the products/services sold on the website or application is clear and complete."
> 3. "Make sure you're showing the price in IDR or Rupiah on the website or application that you'll register."
> 4. "Alternatively, you can provide a link that represents your business (your business's website, marketplace, or social media)."

Related rules from other Midtrans pages:

- **Price must be visible.** "Ensure your website/application/social media URL can be accessed by the public and there's the product with the price is visible." ([How to register, updated 2025-11-11](https://docs.midtrans.com/docs/how-to-register-as-midtrans-merchant))
- **No transaction minimum.** "no minimum/maximum transaction limit must be fulfilled by merchants if they want to join" (same page).
- **No website is acceptable, with limits.** A social media URL or a product catalog is accepted. But "If you register your business using the product catalog, your business can only accept payments via Bank Transfer (Permata bank VA, BNI VA, BRI VA, & Mandiri Bill), QRIS, and GoPay." ([Do I have to have a website…, updated 2025-11-11](https://docs.midtrans.com/docs/do-i-have-to-have-a-website-to-activate-my-midtrans-account))
- **Reasons for rejection.** "invalid business information/doesn't meet the requirements, website cannot be accessed, goods being sold falls in the prohibited category, etc." ([Why was my activation request rejected?, updated 2025-11-11](https://docs.midtrans.com/docs/why-was-my-activation-request-rejected)). It links "Criteria for individual legal documents" as a Google Drive file that **requires sign-in, so it was not read [unverified]**.
- **Contact formats** ([Things to consider…, updated 2025-11-11](https://docs.midtrans.com/docs/things-to-consider-to-avoid-problems-during-the-account-activation-process)):
  - The business email and phone must never have been registered on Midtrans, GoBiz or GoFood.
  - The bank account name must match the KTP.
  - URL format: `https://www.example.com`.
  - Email "with domain, without space".
  - Phone: Indonesian domestic number entered after +62/0.
- **Dashboard field limits.** "Merchant Name can not contain any symbols. Merchant URL should be less than 25 characters." ([Account Overview, updated 2026-12-07](https://docs.midtrans.com/docs/midtrans-account))
- **IDR only.** "In accordance with Bank Indonesia's regulation, Midtrans is required to process transactions in Indonesian Rupiah (IDR)." ([midtrans.com contact FAQ](https://midtrans.com/contact-us/registration-and-service-information/apakah-ada-jenis-usaha-yang-tidak-dapat-menggunakan-layanan-midtrans), no date)
- **One account, one business.** Multiple sites are allowed only within the same domain and business scope (prior research §1.4).

**Not required anywhere on the Midtrans pages read:** a Terms of Service page, a refund policy or a privacy policy. Midtrans's own criteria don't ask for them. Duitku does ask for contact info (§7), and they are cheap to add, so the checklist below includes them as **best practice, not a documented Midtrans requirement**.

## 3. Individual (perorangan) merchant rules

### Documents

- **Per document tier** ([midtrans.com/passport](https://midtrans.com/passport), EN; [ID](https://midtrans.com/id/passport); no date, © 2026):
  - "Starter Pack (Bank Transfer, GoPay, dan QRIS)": Individual needs a **KTP** (Indonesian citizens).
  - "Starter Pack + Card Payment": Individual needs a **KTP + NPWP**.
  - The page still lists both tiers.
- **The docs FAQ lists KTP + NPWP for every individual** ([updated 2025-11-11](https://docs.midtrans.com/docs/what-are-the-legal-documents-required-for-midtrans-account-registration)) and does not split by tier.
- **Bank account must be personal.** "for merchants in the form of individuals, please enter bank account information in the personal name (merchant owner)" ([FAQ, updated 2025-11-11](https://docs.midtrans.com/docs/can-i-register-as-a-merchant-with-legal-entity-pt-cv-but-the-bank-account-is-in-my-personal-name-or-vice-versa)).

### Allowed business categories

No individual-specific category list was found. The only published restriction is the prohibited list (§1). The category picker is inside the logged-in onboarding form: **[unverified]**.

### Payment methods for individuals

Source: the matrix image on [Differences in available payment methods…](https://docs.midtrans.com/docs/differences-in-available-payment-methods-between-individuals-and-business-entities) (page updated 2025-11-11; image `d2fa6f1-image.png`, read directly).

| Available to Individual ✅ | **Not** available to Individual ❌ |
|---|---|
| Card Payment (Visa, MC, JCB, Amex; "AMEX only available for BCA acquiring") | **BCA Virtual Account** |
| BNI VA, BRI VA, Mandiri Bill, Permata VA | **Indomaret** (also unavailable to Foundations) |
| GoPay, ShopeePay, **QRIS** | **BCA KlikPay** |
| Alfamart | **OCTO Clicks** |
| Akulaku, Kredivo | **Danamon Online Banking** |
| | **BRImo** |
| | **UOB EZ Pay** |

- **The image is incomplete.** It omits methods the pricing page now lists (DANA, OVO, CIMB/Danamon/BSI/SeaBank/Saqu VA). Their availability to individuals is **[unverified]**.
- **The full requirements doc is gone.** The linked Google Doc of per-method requirements returned "Halaman Tidak Ditemukan" (page not found) on 2026-12-09.
- **Eligibility is shown in the dashboard.** "If you don't see the payment methods you want to activate within the list, your business entity type might not be eligible to accept it." ([Activating Payment Methods, updated 2025-11-10](https://docs.midtrans.com/docs/payment-methods))
- **QRIS comes with GoPay.** "Existing merchants that already accept GoPay, can automatically accept QRIS." ([QRIS in Midtrans, updated 2025-11-11](https://docs.midtrans.com/docs/qris-payment-method-in-midtrans)) So individuals get QRIS in the Starter Pack.

### Limits

- **No monthly volume cap for individuals is published.** The only limits are per transaction, per method ([Min/max transaction value, updated 2026-03-30](https://docs.midtrans.com/docs/is-there-a-minimum-and-maximum-transaction-value-that-i-can-charge-with-midtrans)):
  - QRIS: Rp1 to **Rp10,000,000**.
  - GoPay, ShopeePay, DANA, LinkAja: up to Rp20,000,000 for verified users, **Rp2,000,000 for non-verified users**.
  - Credit card: minimum **Rp10,000**.
  - Alfamart: up to Rp5,000,000.
  - Many VAs: from Rp1; BCA and SeaBank from Rp10,000.
- **Any tip tier under Rp10,000 must hide cards.** Card payments won't work below Rp10,000.

### Review timeline

- **Main account:** "Start accepting payments within a few days after signing up" ([passport](https://midtrans.com/passport)). No SLA is given for the main account review.
- **Cards:** "please wait for further updates within 10 working days after applying" (same page).
- **GoPay static QRIS: the two pages disagree.**
  - "It will take 1 working day to KYC and activate" ([GoPay Static QRIS, updated 2025-11-10](https://docs.midtrans.com/docs/gopay-static-qris)).
  - "3-7 working days" ([Introduction to Static QRIS, updated 2025-11-11](https://docs.midtrans.com/docs/introduction-to-static-qris)).
- **Other methods:** each method's card in the dashboard states its own review time ([Activating Payment Methods](https://docs.midtrans.com/docs/payment-methods)).

## 4. Donation and charity merchants

- **Midtrans has a separate Foundation (Yayasan) type for donations** ([EN, updated 2025-11-11](https://docs.midtrans.com/docs/what-are-the-legal-documents-required-for-midtrans-account-registration); [ID, updated 2025-11-11](https://docs.midtrans.com/docs/apa-saja-dokumen-legalitas-yang-diperlukan-untuk-registrasi-akun-midtrans)):
  - EN label: "Foundation (Education, Health Services, Religious Activities, Social Fund)".
  - ID label: "Yayasan (Pendidikan, Layanan Kesehatan, Aktivitas Keagamaan, **Donasi Sosial**)".
  - Required documents: the deed, SK Menkumham, the chairman's KTP and NPWP, the foundation NPWP, NIB/SIUP/TDP, and "Other foundation licenses according to the foundation's activities". The ID version adds "Tanda Daftar Yayasan" and "Izin Yayasan sesuai dengan aktivitas yayasan".
- **No Midtrans page read names the Kemensos PUB permit or UU 9/1961.** A PUB permit would plausibly fall under "Other foundation licenses…" for a fundraising foundation: **[inference]**.
- **No Midtrans page distinguishes personal tips from charity.** Social donations appear only in the foundation category. Individuals have no donation category.
- **Midtrans's only nonprofit program was for organisations.** Its "Melangkah Bersama" programme (0% MDR on GoPay/QRIS donations for nonprofits) is listed on the [Midtrans newsroom](https://midtrans.com/newsroom), which links to third-party press. Per [Kontan, 13 Apr 2021](https://keuangan.kontan.co.id/news/midtrans-beri-keringanan-biaya-transaksi-hingga-0-untuk-organisasi-nirlaba) *(third-party, unverified)*, it targeted "organisasi nirlaba" and ran from 12 Apr to 31 Jul 2021. **It is expired.**
- **DOKU, by contrast, does demand a PUB permit for charity:** "Charity | Surat Izin PUB (Pengumpulan Uang dan Barang) from the Ministry of Social Affairs" for Corporate accounts ([DOKU, last updated 2026-09-17](https://docs.doku.com/get-started/activate-business/business-account)). This is the clearest gateway-side signal that "charity" is a licensed category. A creator tip page should stay out of it.
- **The legal question is still open.** Whether personal tips fall under UU 9/1961 at all is covered in prior research §4.3, and it is a lawyer question.

## 5. Evidence that individual creators already use Midtrans for tips

**Primary-source evidence found: none.**

- **Official plugin list** ([Library & Plugins, updated 2025-11-11](https://docs.midtrans.com/docs/midtrans-api-libraries-plugins)): Prestashop, Magento, Opencart, WooCommerce, WHMCS, Drupal Commerce, and Easy Digital Downloads. **No donation or tip plugin** (e.g. no GiveWP).
- **[midtrans.com/partners](https://midtrans.com/partners)**: no creator, tipping or donation platform listed (grep for saweria/trakteer/karyakarsa/sociabuzz/kreator/creator/donasi returned nothing).
- **[Startups & Early Businesses page](https://midtrans.com/use-cases/startup-and-early-business)**: the closest marketing line is "Accept payment today, even if you work alone." Its testimonials are a shop and an event organiser.
- **Newsroom:** only the 2021 nonprofit programme (§4).
- **Third-party evidence was not pursued.** Saweria, Trakteer and other platforms run their own PT entities (prior research §5), so they are not evidence for individual merchants.

## 6. Lighter Midtrans options for a single tip page

| Option | What the docs say | Fit |
|---|---|---|
| **Payment Link + Dynamic Amount** | No code. "Allow customers to customize amount", optional "Suggested amount" and min/max limits. Explicitly "useful for … donations". "You cannot input product / SKU details when creating a payment link with Dynamic amount feature." Each link gets an auto QR code since June 2026 ([Payment Link, updated 2026-07-06](https://docs.midtrans.com/docs/payment-link-overview)). Pitched as "suitable for small business owners or sellers on social media … do not have any website" ([Introduction to Payment Link, updated 2025-11-11](https://docs.midtrans.com/docs/introduction-to-payment-link)). | **Good for a creator who doesn't self-host.** It needs the same Midtrans account, so it is **not a lighter KYC path**. No individual-specific restriction was found. |
| **GoPay Static QRIS (via Midtrans)** | Needs GoPay active first. "no additional docs or addendum needed to be signed. It will take 1 working day to KYC and activate". You get settlement webhooks, but "there will be no order created first" ([GoPay Static QRIS, updated 2025-11-10](https://docs.midtrans.com/docs/gopay-static-qris)). Use case: "Accepting donations/open amount transactions… on the website". "Refunds for static QRIS are currently not available"; "Can a static QRIS be created via the API? Currently not available" ([Intro to Static QRIS, updated 2025-11-11](https://docs.midtrans.com/docs/introduction-to-static-qris)). | Good as an extra "scan to tip" image on the page. **Tip messages can't be attached** (there is no order ID), so kirimkopi can't link a message to a payment. |
| **Snap (current kirimkopi plan)** | Prior research §1.1. | Same account and review as above. |
| **GoPay/QRIS merchant via the GoBiz app (not Midtrans)** | Gojek's merchant page says "Accept GoPay - QRIS code for any type of business" and "Download GoBiz app … to activate GoPay - QRIS in your outlet" ([gojek.com/merchant/cara-daftar-gopay](https://gojek.com/merchant/cara-daftar-gopay), © 2023). Individual document requirements could not be read: the Gojek help page returned HTTP 500 **[unverified]**. | No API or webhook for a web page. Static QRIS is a one-QR-per-KTP rule (see warning below). |

- **The Midtrans account itself is already the light option.** The "Starter Pack" needs only a KTP for an individual (§3). Midtrans has no separate "Midtrans for individuals" product.
- **⚠️ One-QRIS-per-KTP (PTEN) rule.** "if the KTP/Entity has previously been registered with PTEN for QRIS products outside Midtrans, then the static QRIS code provided by Midtrans will automatically apply to QRIS acquirers registered outside Midtrans … there is a possibility that certain transactions will go to another acquirer" ([Intro to Static QRIS](https://docs.midtrans.com/docs/introduction-to-static-qris)).
  - A creator who already has a GoBiz, bank or other-provider QRIS may see Midtrans static-QRIS tips land elsewhere, with no kirimkopi webhook.
  - Whether this also affects *dynamic* QRIS via Snap is **[unverified]**.

## 7. Fallbacks: DOKU and Duitku

### DOKU (strongest fallback on paper)

- **"Content Creators" is a named example of the Personal account.** "Personal | Merchants without any legal business entity | Home-based businesses, Food Stalls, Online Sellers, Freelancers, and **Content Creators**" ([Business Account (ID), last updated 2026-09-17](https://docs.doku.com/get-started/activate-business/business-account)).
- **Personal documents:** "ID Card (KTP)", "Self Photo with ID Card", and "Business Proof Photo (Location/Activity/Product)". **No NPWP.**
  - Business proof can be "Marketing campaigns, advertisements, social media posts or content showcasing customer engagement…" or "Screenshots or videos demonstrating the functionality of … websites".
- **Review time:** "may take up to 48 hours".
- **Before verification:** you can take payments, but "funds will only be settled … after your Business Account has been successfully verified". Unverified Personal accounts are capped at "up to 5 transactions with a maximum total volume of IDR 1,000,000".
- **Methods available immediately:** "Virtual Account, Alfa Group, Indomaret, DOKU e-Wallet, Akulaku".
- **QRIS for individuals:** "Both individual merchants and registered business entities can use QRIS … Individual … KTP" ([QRIS, last updated 2026-11-12](https://docs.doku.com/get-started/manage-business/manage-payment-methods/qris)).
- **Prohibited content:** "DOKU does not allow merchants whose products or services contain following content: Adult content/pornography; Recreational drugs; Weaponry; Gambling/betting; Trade of endangered species; Products that violate copyright, trademark or other intellectual property rights" ([Contact Support, last updated 2026-02-12](https://docs.doku.com/miscellaneous/contact-support)). **No mention of tips or donations.**
- **Charity is licensed:** "Charity" needs a **PUB permit from Kemensos** (Corporate) and photos of "charity events, beneficiaries, and/or registration certificate" (see §4).

### Duitku (usable, but stricter on the website)

Source: [Duitku FAQ](https://www.duitku.com/en/frequently-asked-questions/), no date shown; [ID version](https://www.duitku.com/frequently-asked-questions/).

- **Documents for personal merchants:** "national ID, tax identification number (NPWP) and your bank account number … under the same name".
- **Charity goes through the company process:** "Foundation registration is the same as the registration procedure for a company … foundation deed certificate". No individual charity path.
- **Website rules** (the important part for kirimkopi):
  - "The website must be active and published"
  - "The website must not be a marketplace link"
  - "The website must not be a social media link"
  - "**The website must not be a subdomain of a platform/website builder**"
- **What this means for kirimkopi on Duitku:** a self-hosted instance on the creator's own domain is fine, but a free `*.vercel.app` / `*.netlify.app` / `*.pages.dev` subdomain is likely rejected.
- **Minimum content:** "products are clear and in accordance with the business license", "contact info (example: phone number, address and email) that are active and available", and "Receiving payments in … Rupiah".
- **Verification:** a phone call to the registered number, "no later than 5 working days".
- **Excluded businesses:** "Sites with 'XXX' content; Gambling site; Arms dealer; Drugs…; Other illegal or prohibited products or services; High-risk telemarketing companies (horoscopes, predictions or forecasts, etc.); Replica". **No mention of tips or donations.**
- **Cards:** the default credit-card limit is "Rp 1 million for individual merchants".
- **BCA:** BCA VA is effectively replaced by QRIS for individuals.
- **Not read:** the detailed account docs at docs.duitku.com/account returned HTTP 403.

---

## Open questions / unverified

1. **Does a Midtrans reviewer accept "creator support / tips" as the business category for an individual?** The category list sits behind login. **Ask Midtrans through the [registration contact form](https://midtrans.com/contact-us/registration-and-service-information/apakah-ada-jenis-usaha-yang-tidak-dapat-menggunakan-layanan-midtrans) and keep the written reply.**
2. **What the merchant Terms & Conditions say** about suspension, chargebacks, holds and "no goods/services" transactions. They are emailed after onboarding and not public. `midtrans.com/term-and-privacy` redirects to the Privacy Notice.
3. **The "Criteria for individual legal documents"** Google Drive PDF (sign-in required) and the per-method requirements Google Doc (404).
4. **KTP-only vs KTP+NPWP.** For an individual Starter Pack, the passport page and the docs FAQ disagree.
5. **Whether e-wallets not shown in the matrix are available to individuals:** DANA, OVO, and the newer VAs (CIMB, Danamon, BSI, SeaBank, Saqu).
6. **Whether ongoing tip-only traffic triggers FRS (fraud rules) holds,** especially for card or paylater tips that have no goods or service attached. That pattern is close to the gestun definition.
7. **Whether the PTEN one-QRIS-per-KTP rule also re-routes dynamic QRIS via Snap** for creators who already have QRIS elsewhere.
8. **Whether "Social Fund"/"Donasi Sosial" applies to individuals.** Midtrans has no written rule saying individuals may *not* collect social donations; it simply provides no individual donation category.
9. **GoBiz individual requirements.** The Gojek help page returned 500.
10. **Duitku account-docs website rules** (403). The DOKU Personal account's post-verification limits aren't stated.

---

## Checklist: what a kirimkopi tip page should include to pass Midtrans review

Items marked **(M)** are documented Midtrans requirements. **(D)** marks a Duitku or DOKU requirement worth meeting anyway. **(R)** is a recommendation inferred from the criteria and the risks above.

**Ownership and identity**

- [ ] **(M)** The Midtrans account is registered by the **creator themself** as Individual, and the payout bank account is in the creator's own name, matching their KTP. A deployer or web developer must not use their own account for someone else's tips (prohibited #13).
- [ ] **(M)** The business email and phone are not already used on Midtrans, GoBiz or GoFood.
- [ ] **(M)** The dashboard Merchant Name has no symbols, and the Merchant URL is under 25 characters.

**The site itself**

- [ ] **(M)** The site is live and publicly reachable on the exact URL submitted, with no login wall, password or "coming soon" page.
- [ ] **(D/R)** It runs on the creator's own domain rather than a builder subdomain. Duitku rejects builder subdomains; Midtrans is silent on this.
- [ ] **(M)** "Products/services" are clear and complete. In practice, a short "Tentang saya" block says who the creator is and what they make (videos, streams, art, writing, open source), with links to their public channels.
- [ ] **(M)** **Visible IDR prices.** Show preset support tiers with Rupiah amounts, e.g. "1 kopi – Rp15.000 / 3 kopi – Rp45.000 / 5 kopi – Rp75.000". The free-amount field is secondary and shows "Rp" and a minimum.
- [ ] **(R)** Describe what a tip is: a voluntary thank-you for the creator's own work. Any perk (shout-out on stream, name in credits) should be clearly stated.
- [ ] **(R)** Avoid charity framing. Use "dukungan", "traktir", "tip", not "donasi untuk korban…", "galang dana" or "amal". Add a ToS line forbidding social or charity fundraising without a Kemensos PUB permit (see §4 and prior research §4.3).
- [ ] **(R)** No giveaways or raffles tied to tips (prohibited #4 "Lotteries"), no joki or rank boosting (#8), and no adult content (#1).

**Contact and policies**

- [ ] **(D/R)** Contact info: an email on a real domain, an Indonesian phone number or WhatsApp, and a city or address.
- [ ] **(R)** A short Terms page: tips are voluntary, non-refundable except for errors or duplicates, no goods are delivered, IDR only, and the creator's legal name.
- [ ] **(R)** A short refund policy: how to request a refund for an accidental or duplicate payment, and that refunds go through Midtrans for card, e-wallet and QRIS payments.
- [ ] **(R)** A short privacy note covering what is stored: tipper name, message and email.

**Payment configuration**

- [ ] **(M)** Every charge amount is a whole IDR integer, with a tier minimum of at least Rp10,000 whenever cards are enabled.
- [ ] **(R)** For a tip-only page, enable QRIS, GoPay, ShopeePay and the VAs individuals can use. Consider leaving **cards and paylater (Akulaku, Kredivo) off**: a "no goods/services" payment on credit is the gestun pattern, and cards need an NPWP and a 10-working-day review anyway.
- [ ] **(R)** Before submitting, send the written question from Open question 1 and keep the reply with your records.

---

## Sources

**Midtrans: docs.midtrans.com** (`updatedAt` from each page's Markdown front-matter)

- https://docs.midtrans.com/llms.txt (index; all 573 listed pages fetched and searched on 2026-12-09)
- https://docs.midtrans.com/docs/can-all-types-of-businesses-accept-payments-through-midtrans (2026-06-04)
- https://docs.midtrans.com/docs/apakah-semua-tipe-bisnis-dapat-menerima-pembayaran-melalui-midtrans (2026-06-04)
- https://docs.midtrans.com/docs/what-are-the-website-or-application-criterias-for-registering-a-midtrans-account (2025-11-11)
- https://docs.midtrans.com/docs/apa-saja-kriteria-situs-web-atau-aplikasi-untuk-melakukan-registrasi-akun-midtrans (2025-11-11)
- https://docs.midtrans.com/docs/do-i-have-to-have-a-website-to-activate-my-midtrans-account (2025-11-11)
- https://docs.midtrans.com/docs/what-are-the-legal-documents-required-for-midtrans-account-registration (2025-11-11)
- https://docs.midtrans.com/docs/apa-saja-dokumen-legalitas-yang-diperlukan-untuk-registrasi-akun-midtrans (2025-11-11)
- https://docs.midtrans.com/docs/how-to-register-as-midtrans-merchant (2025-11-11)
- https://docs.midtrans.com/docs/differences-in-available-payment-methods-between-individuals-and-business-entities (2025-11-11; matrix image https://files.readme.io/d2fa6f1-image.png)
- https://docs.midtrans.com/docs/perbedaan-metode-pembayaran-yang-tersedia-antara-perorangan-dan-badan-usaha (2025-11-11)
- https://docs.midtrans.com/docs/why-was-my-activation-request-rejected (2025-11-11)
- https://docs.midtrans.com/docs/things-to-consider-to-avoid-problems-during-the-account-activation-process (2025-11-11)
- https://docs.midtrans.com/docs/can-i-register-as-a-merchant-with-legal-entity-pt-cv-but-the-bank-account-is-in-my-personal-name-or-vice-versa (2025-11-11)
- https://docs.midtrans.com/docs/midtrans-account (2026-12-07)
- https://docs.midtrans.com/docs/payment-methods (2025-11-10)
- https://docs.midtrans.com/docs/qris-payment-method-in-midtrans (2025-11-11)
- https://docs.midtrans.com/docs/is-there-a-minimum-and-maximum-transaction-value-that-i-can-charge-with-midtrans (2026-03-30)
- https://docs.midtrans.com/docs/payment-link-overview (2026-07-06)
- https://docs.midtrans.com/docs/introduction-to-payment-link (2025-11-11)
- https://docs.midtrans.com/docs/gopay-static-qris (2025-11-10)
- https://docs.midtrans.com/docs/introduction-to-static-qris (2025-11-11)
- https://docs.midtrans.com/docs/pengenalan-qris-statis (2025-11-11)
- https://docs.midtrans.com/docs/midtrans-api-libraries-plugins (2025-11-11)
- Not readable: Google Drive "individual legal documents" criteria (sign-in required); Google Doc of payment-method requirements (not found)

**Midtrans: midtrans.com and dashboard** (no page dates shown; footer © 2026)

- https://midtrans.com/passport and https://midtrans.com/id/passport
- https://midtrans.com/contact-us/registration-and-service-information/apakah-ada-jenis-usaha-yang-tidak-dapat-menggunakan-layanan-midtrans (embedded FAQ JSON)
- https://midtrans.com/use-cases/startup-and-early-business
- https://midtrans.com/partners
- https://midtrans.com/newsroom
- https://midtrans.com/pricing (via prior research)
- https://midtrans.com/term-and-privacy (redirects to https://midtrans.com/privacy-notice?v=2; no public merchant T&C)
- https://dashboard.midtrans.com/register (public SPA bundle searched for policy URLs and strings)
- support.midtrans.com (HTTP 403; legacy help centre)

**Third-party (unverified, context only)**

- https://keuangan.kontan.co.id/news/midtrans-beri-keringanan-biaya-transaksi-hingga-0-untuk-organisasi-nirlaba (13 Apr 2021)

**GoPay / GoBiz**

- https://gojek.com/merchant/cara-daftar-gopay (© 2023)
- https://www.gojek.com/en-id/help/gopay/bergabung-menjadi-mitra-usaha-go-jek (HTTP 500, not read)

**DOKU**

- https://docs.doku.com/get-started/activate-business/business-account (last updated 2026-09-17)
- https://docs.doku.com/get-started/manage-business/manage-payment-methods/qris (last updated 2026-11-12)
- https://docs.doku.com/miscellaneous/contact-support (last updated 2026-02-12)

**Duitku**

- https://www.duitku.com/en/frequently-asked-questions/ (no date)
- https://www.duitku.com/frequently-asked-questions/ (no date)
- https://docs.duitku.com/account/ (HTTP 403, not read)
