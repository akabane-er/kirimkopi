# kirimkopi

A tip page for Indonesian creators, like Buy Me a Coffee or Ko-fi. Supporters pay by QRIS through your own Midtrans account, and the money settles straight to your bank. Open source (MIT) and self-hosted: you deploy your own copy to your own Cloudflare account. There is no platform fee.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/akabane-er/kirimkopi)

## Deploy

1. Generate a secret of at least 32 characters and keep a copy:

   ```sh
   openssl rand -base64 32
   ```

2. Press **Deploy to Cloudflare**. It copies this repo to your GitHub, creates the database (`DB`) and image storage (`IMAGES`), and asks for `KIRIMKOPI_SECRET`. Paste the secret there.
3. Open your Worker's URL and go to `/setup`. Step 1 asks for the same secret to prove the page is yours.

The Midtrans account you connect must be your own. Never run someone else's page on your merchant account.

To update later, press **Sync fork** on your GitHub copy. Cloudflare rebuilds it and applies new database migrations.

## Develop

```sh
npm install
cp .dev.vars.example .dev.vars   # then set KIRIMKOPI_SECRET to any 32+ characters
npm run db:migrate:local
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | App and API on one local Worker |
| `npm test` | Tests, inside the Workers runtime |
| `npm run e2e` | Playwright smoke test (setup → tip → paid → history) against `wrangler dev`, Midtrans mocked. Run `npx playwright install chromium` once first |
| `npm run typecheck` / `npm run lint` | Type and lint checks |
| `npm run build` | Production build |
| `npm run deploy` | Applies remote migrations, then deploys |

The plan is in [docs/mvp-plan.md](docs/mvp-plan.md) and the design in [docs/design/](docs/design/).

## Licence

[MIT](LICENSE)
