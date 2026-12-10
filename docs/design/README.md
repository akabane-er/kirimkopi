# KirimKopi v1: design package (MVP)

Static HTML/CSS screens, design tokens and notes for the first version of KirimKopi.

**MVP scope:** setup wizard, creator page with the tip form, Midtrans payment status, and the admin
(login, dashboard, tip history + CSV, page settings, Midtrans integration, account). Goals, the supporter wall,
emails, Discord, OBS overlays, TTS and the embed widget are out of scope for now and were removed from this package.

**Start here**

1. `screens/index.html`: review gallery with every screen at 375 / 1280 px, light / dark, and links to every state.
   No build step, no network.
2. `design-notes.md`: the handoff. Screen → route → state list, tokens and the Tailwind 4 mapping, accent contrast
   strategy, component inventory, i18n, breakpoints, open decisions, licences.
3. `components.html`: style guide with every token and primitive, a live accent picker and a contrast audit.

**Files**

| Path | What it is |
|---|---|
| `tokens.css`, `tokens.json`, `tailwind-theme.css` | Design tokens (CSS custom properties, data, Tailwind 4 `@theme inline`) |
| `base.css` | Reset, fonts and every primitive. `accent.js` (accent algorithm), `theme.js` (preview helper) |
| `accent-contrast.md`, `licences.md` | Accent algorithm and contrast tables; fonts/icons and their licences |
| `logo-mark.svg`, `icons.svg`, `fonts/` | Mark, icon sprite, self-hosted OFL fonts |
| `screens/public/`, `screens/setup/`, `screens/admin/` | Screens (each folder's README lists files, routes, states and assumptions) |

Rules for anyone editing: role tokens only (no raw hex in screens). Solid accent = `--kk-accent-fill` + `--kk-accent-on`;
accent as text/border/icon/bar = `--kk-accent-ink`; text on tints = `--kk-color-text`. A new token goes into
`tokens.css`, `tokens.json` and `tailwind-theme.css` together. `screens/index.html` is maintained by hand: update it
when you add or remove a screen or a state.
