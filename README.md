# kirimkopi

A tip page for Indonesian creators, like Buy Me a Coffee or Ko-fi. Supporters pay by QRIS through your own Midtrans account, and the money settles straight to your bank. Open source (MIT) and self-hosted: you deploy your own copy to your own Cloudflare account. There is no platform fee.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/akabane-er/kirimkopi)

## Deploy

Follow the step-by-step guide: [English](docs/deploy.md) · [Bahasa Indonesia](docs/deploy.id.md). It covers Cloudflare, the secret, Midtrans sandbox, your own domain, going live, backups and updates.

In short: make a secret of at least 32 characters (`openssl rand -base64 32`), press **Deploy to Cloudflare** and paste it when asked, then open `/setup` on your Worker's URL.

The Midtrans account you connect must be your own. Never run someone else's page on your merchant account.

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
