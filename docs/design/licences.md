# KirimKopi v1 design — licences of everything used

KirimKopi is MIT-licensed. Every asset in the design package is either our own work, released under the project's MIT licence, or a font under the SIL Open Font License 1.1. OFL fonts can be bundled with, and distributed in, MIT software, provided they keep their own licence file and aren't sold on their own. Nothing is loaded from a CDN: the fonts are self-hosted (CSP `font-src 'self'`, spec §13.3), so every file works offline.

## Fonts

| Font | Use | Files in this package | Source | Licence | Licence file |
|---|---|---|---|---|---|
| **Fraunces** (variable: wght 100–900, SOFT axis; latin subset, "soft" cut) | Display: headings, amounts, wordmark | `fonts/fraunces-latin-soft.woff2` (sha256 `9fc3a858…05fcaa`) | Undercase Type, github.com/undercasetype/Fraunces, packaged by `@fontsource-variable/fraunces` 5.3.0 | SIL OFL 1.1 | `fonts/OFL-Fraunces.txt` ("Copyright 2020 The Fraunces Project Authors") |
| **Plus Jakarta Sans** (variable: wght 200–800; latin subset) | UI and body text | `fonts/plus-jakarta-sans-latin-wght.woff2` (sha256 `153fc85b…db5e79`) | Tokotype (an Indonesian foundry), github.com/tokotype/PlusJakartaSans, packaged by `@fontsource-variable/plus-jakarta-sans` 5.3.0 | SIL OFL 1.1 | `fonts/OFL-PlusJakartaSans.txt` ("Copyright 2020 The Plus Jakarta Sans Project Authors") |
| System monospace stack (`ui-monospace`, Menlo, Consolas …) | Code, order IDs, URLs | none (the user's own system fonts) | – | – | – |

OFL obligations for the app: ship both `OFL-*.txt` files next to the woff2 files (or in `THIRD_PARTY_LICENSES`), don't rename the fonts if they are modified (subsetting is allowed), and don't sell the fonts on their own. The npm packages `@fontsource-variable/fraunces` and `@fontsource-variable/plus-jakarta-sans` are OFL-1.1 too, if T15 installs them instead of copying the files.

## Icons, logo and illustrations

| Asset | Where | Author | Licence |
|---|---|---|---|
| KirimKopi logo mark (a filled cup with a paper plane leaving the rim) and the "Kirim**Kopi**" wordmark treatment | `components.html` (inline SVG `#i-logo`), `icons.svg#kk-logo`, `logo-mark.svg` | drawn for this project | MIT (the project's licence) |
| UI icon set: 24×24, 1.75 stroke, `currentColor` (cup, cup-steam, sun, moon, check, info, alert, x, user, lock, download, trash, copy, refresh, target, message …) | inline sprite in `components.html`, `icons.svg` | drawn for this project. It is **not** Lucide, Heroicons or any other set; the shapes are our own simple geometric drawings | MIT |
| Simplified social glyphs (`kk-s-*` in `icons.svg`) | creator page social links | our own simplified drawings, not the official brand logos | MIT. The brand names appear only as link labels |
| Empty-state art (cup with steam in a tinted circle) | `.empty-state` | drawn for this project | MIT |
| Public screens: coffee-bean cover pattern (CSS mask, inline SVG data URI), payment-status hero cups (steaming cup, cup with heart), sparkle mask on the thank-you state (icons used from `icons.svg`: `kk-hourglass`, `kk-receipt`, `kk-x-circle`, `kk-external`, `kk-arrow-left`, `kk-wifi`, `kk-mail`) | `screens/public/public.css`, `screens/public/*.html` | drawn for this project | MIT |

No third-party icon library is used. If a later ticket wants one, it must be MIT/ISC (for example Lucide, ISC) and be added to this table.

## Not used (by design)

- **No Buy Me a Coffee assets.** No logo, cup illustration, script wordmark, or brand yellow (`#FFDD00`). Our default accent is cinnamon `#b4532a` and the identity is brown/crema. The only idea we share is "count support in coffees", which is the product idea.
- **No photos or stock illustrations.** Cover and avatar placeholders are CSS gradients and initials.
- **No payment-method logos** (QRIS, GoPay, ShopeePay, DANA, OVO). The methods are named in text only, which avoids their brand-usage terms.
- **No web-font CDN** (Google Fonts and others): privacy, CSP and offline use.

## Code in this package

`tokens.css`, `tailwind-theme.css`, `base.css`, `accent.js`, `theme.js`, `components.html` and `tokens.json` are written for KirimKopi and fall under the repo's MIT licence ("Copyright (c) 2026 akabane-org"). The colour maths in `accent.js` (sRGB ↔ OKLab using Björn Ottosson's published matrices, and WCAG 2.x relative luminance) implements public formulas; no third-party code is copied.
