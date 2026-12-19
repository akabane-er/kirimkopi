# Deploy your own kirimkopi

[Bahasa Indonesia](deploy.id.md)

This guide takes you from nothing to a tip page that takes test payments. Then it covers going live with real money. You need a GitHub account, about 30 minutes, and, later, your KTP and a bank account in your own name.

kirimkopi is self-hosted. You run your own copy on your own Cloudflare account, and supporters pay into your own Midtrans account. Nobody else touches the money, and there is no platform fee.

## Before you start

- **The Midtrans account must be yours.** Register it yourself, as an individual, with your own KTP and a bank account in your own name. If someone sets up the page for you, they must connect *your* Midtrans account, never theirs. Midtrans forbids taking payments for someone else.
- **Already accept QRIS somewhere else** (GoPay Merchant, a shop QRIS)? Midtrans allows one QRIS per KTP. A second registration can redirect payments to your existing QRIS. Ask Midtrans before you apply.
- **Fees:** Midtrans charges 0–0.7% per QRIS payment. Check its pricing page for the current rate.
- **Taxes are yours.** Tips are your income. kirimkopi doesn't report or withhold anything, so check your own tax duties.

## 1. Make a secret

Your page needs one secret of at least 32 random characters, called `KIRIMKOPI_SECRET`. You paste it during deploy and once more in setup step 1, to prove the page is yours.

Make one with a password generator: [Bitwarden's generator](https://bitwarden.com/password-generator/), set to 40 characters. Or run this in a terminal:

```sh
openssl rand -base64 32
```

**Keep a copy in your password manager.** Cloudflare never shows it again. Changing it later logs you out, and you would have to enter your Midtrans keys and admin password again.

## 2. Deploy to Cloudflare

1. Create a free account at [dash.cloudflare.com](https://dash.cloudflare.com/sign-up) if you don't have one.
2. Press the button:

   [![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/akabane-er/kirimkopi)

3. Connect your GitHub account when asked. Cloudflare copies kirimkopi to your GitHub, creates the database (`DB`) and the image storage (`IMAGES`), and builds the page.
4. When it asks for `KIRIMKOPI_SECRET`, paste your secret. Keep the default names (`kirimkopi`) for the Worker and the database. This guide uses them.
5. Wait for the build to finish (2–3 minutes). Your page is at `https://kirimkopi.<your-subdomain>.workers.dev`.

**If the deploy page didn't ask for the secret:** go to Cloudflare → **Workers & Pages** → **kirimkopi** → **Settings** → **Variables and Secrets** → **Add**. Pick type **Secret**, name it `KIRIMKOPI_SECRET`, paste the value and press **Deploy**.

## 3. Get Midtrans sandbox keys

Sandbox is Midtrans's test mode: payments are fake and no money moves. Use it to try your page before you apply for real payments.

1. Sign up at [dashboard.midtrans.com](https://dashboard.midtrans.com/register). A new account opens in sandbox.
2. Make sure the dashboard is switched to **Sandbox** (the switch is at the top).
3. Go to **Settings** → **Access Keys**. Keep this tab open: you need the **Server Key** (`SB-Mid-server-…`) and the **Client Key** (`SB-Mid-client-…`).

## 4. Run the setup wizard

Open `https://<your page>/setup`.

1. **Admin account.** Enter your email, a password of at least 10 characters, and your `KIRIMKOPI_SECRET`. This is the only account, and it's yours.
2. **Connect Midtrans.** Pick **Sandbox (testing)** and paste the server key and client key. Press **Test connection**, and you should see "Connected to Midtrans Sandbox".
   - Copy the **Payment notification URL (webhook)** shown on this step. In Midtrans, go to **Settings** → **Payment** → **Notification URL**, paste it and save. **Without it, tips never turn Paid.**
3. **Creator profile.** Add your name and a short bio. You can change everything later under **Settings** → **Creator page**.

Your page now shows a **Sandbox mode** badge. To test it, open your page, pick an amount and pay with the [Midtrans QRIS simulator](https://simulator.sandbox.midtrans.com/v2/qris/index). Copy the QR image's address (right-click → Copy image address), paste it there and press pay. The status page should change to a thank-you, and the tip shows as **Paid** in **Tip history**.

## 5. Use your own domain

Midtrans reviews your page by its URL, and its **Merchant URL** field takes **fewer than 25 characters**. `kirimkopi.yourname.workers.dev` is usually too long, and a domain of your own looks more trustworthy anyway. Something like `kopi.yourname.id` fits.

1. Add your domain to Cloudflare (**Add a domain** on the dashboard home) and point your registrar's nameservers to Cloudflare.
2. Go to **Workers & Pages** → **kirimkopi** → **Settings** → **Domains & Routes** → **Add** → **Custom domain**. Enter the domain, for example `kopi.yourname.id`. HTTPS is set up for you.
3. In Midtrans, update the **Notification URL** to the new domain: `https://kopi.yourname.id/api/midtrans/notification`.

## 6. Go live with real payments

### Prepare the page

Midtrans reviews your site by hand. Before you apply:

- [ ] The page is public on your own domain, with no "coming soon" text.
- [ ] Your bio says who you are and what you make (videos, art, writing, open source), with links to your channels.
- [ ] The coffee prices in rupiah are visible. kirimkopi shows them by default.
- [ ] Under **Settings** → **Creator page** → **Contact & terms**, fill in your legal name, email, WhatsApp and city. They appear on your **Ketentuan** (terms) page, which Midtrans reads. In production mode, your page refuses tips until all four are filled.
- [ ] You're not presenting the page as charity, fundraising, a giveaway or raffle, or selling joki or adult content. Midtrans rejects these, and the Ketentuan page forbids them.
- [ ] In the Midtrans dashboard, the **Merchant Name** has no symbols and the **Merchant URL** is your own domain, under 25 characters.

### Apply

1. In the Midtrans dashboard, switch to **Production** and complete the account activation: business type **Individual**, your KTP, NPWP if you have one, and your bank account in your own name.
2. Turn on **QRIS** (it comes with GoPay) under **Settings** → **Payment**. You can leave cards and paylater off.
3. Wait for approval. Midtrans emails you when it's done.

### Switch kirimkopi to production

1. In Midtrans **Production**, open **Settings** → **Access Keys** and copy the production keys. They don't start with `SB-`.
2. Set the production **Notification URL** to `https://<your domain>/api/midtrans/notification`. Sandbox and production each have their own setting.
3. In kirimkopi, go to **Settings** → **Integrations** → **Change keys**. Pick **Production**, paste the keys, press **Test connection** and then **Save keys**.

The sandbox badge disappears. Sandbox tips stay in the database but are hidden from production views. Send yourself a small real tip to check everything works end to end.

## Backups

- **D1 Time Travel.** Cloudflare keeps 7 days of database history, even on the Free plan. To roll back, install Node.js and run:

  ```sh
  npx wrangler login
  npx wrangler d1 time-travel restore kirimkopi --timestamp=2026-12-01T10:00:00+07:00
  ```

  A restore replaces everything after that moment, including tips that came in later.
- **CSV export.** Anything older than 7 days is gone for good, so export regularly. Go to **Tip history** → **Export CSV**, leave the dates empty for all time, and keep the file somewhere safe. Once a month is a good habit.

## Updates

The Deploy button made a copy of kirimkopi in your GitHub, not a fork, so GitHub's **Sync fork** button isn't there. To update, install [git](https://git-scm.com/downloads) and run this, using your own repository's address:

```sh
git clone https://github.com/<you>/kirimkopi.git
cd kirimkopi
git pull --no-rebase https://github.com/akabane-er/kirimkopi.git main
git push
```

Cloudflare rebuilds the page after the push and applies any new database migrations by itself.

## Troubleshooting

- **Tips stay Pending after paying.** The Notification URL in Midtrans is missing or wrong, or it's set for the other mode. Under **Settings** → **Integrations**, **Last notification** shows whether Midtrans has reached your page.
- **"Midtrans rejected these keys".** The server key is cut short, or the mode doesn't match: `SB-` keys are for Sandbox only.
- **Forgot your admin password.** In Cloudflare, open **Storage & Databases** → **D1** → **kirimkopi** → **Console** and run `DELETE FROM admin;`. Then open `/setup` and create the account again with your `KIRIMKOPI_SECRET`. Your page and tips stay.
- **Login fails or is very slow.** The Workers Free plan allows 10 ms of CPU per request, and checking a password uses about 7 ms. If logins fail with a Cloudflare error (1102), upgrade to [Workers Paid](https://developers.cloudflare.com/workers/platform/pricing/) (US$5 a month).
