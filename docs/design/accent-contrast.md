# KirimKopi — creator accent and contrast

How one creator-picked colour becomes every accent token, and why text stays at WCAG AA (≥ 4.5:1) in light and dark mode. The files are `tokens.css` (tokens and the static CSS fallback), `accent.js` (the reference algorithm) and `components.html` (live demo plus in-browser audit).

## 1. Strategy in one paragraph

The creator sets **one** value, `settings.accent_color` (`#rrggbb`), which becomes the CSS variable `--kk-accent`. Components never use `--kk-accent` directly for text. They use derived roles:

| Token | Used for | Guarantee |
|---|---|---|
| `--kk-accent-fill` | Solid accent areas: primary button, checked checkbox/radio/toggle, solid badge | its `on` colour reaches ≥ 4.5:1 on it |
| `--kk-accent-on` | Text and icons on the fill | ≥ 4.5:1 on fill **and** on hover |
| `--kk-accent-hover` | Fill on hover/press | moves *away* from the on-colour, so contrast only goes up |
| `--kk-accent-ink` | The accent as text, link, icon, border, focus ring or progress bar on page surfaces | ≥ 4.5:1 on bg, surface, raised, sunken, accent-soft and accent-soft-strong, per mode |
| `--kk-accent-soft`, `--kk-accent-soft-strong` | Tinted backgrounds (12 % / 22 % accent mixed into surface) | `--kk-color-text` on them is ≥ 8.38:1 for any accent. `--kk-color-text-muted` is allowed on `soft` only (≥ 4.90:1) |

Rule for component authors: **fill + on** for solid areas, **ink** for anything accent-coloured on a surface, and **text** on tints. Never put body text on the raw `--kk-accent`.

## 2. Algorithm (accent.js → `kkAccent(hex)`)

1. **on**: white if white text on the accent is ≥ 4.5:1. Otherwise espresso `#1c120c` if that is ≥ 4.5:1.
2. **fill**: the accent itself. If *neither* text colour reaches 4.5:1 (mid-tones such as `#777777`), darken the fill in OKLCH, 0.01 lightness at a time, until white text reaches 4.5:1. The status becomes `adjusted`. This happened for 1,216 of the 25,832 colours swept (4.7 %).
3. **hover**: OKLCH lightness −0.06 under white text, +0.06 under espresso text. A guard keeps the fill if the gamut edge would lower contrast.
4. **ink** for each mode: start from the accent, darken it (light mode) or lighten it (dark mode) until it reaches ≥ 4.5:1 against **every** surface it can sit on in that mode, including the two accent tints.
5. **warnings**, for the admin picker only (they never block saving): `fill_adjusted`, `ink_shifted_light|dark` (the text accent's lightness moved by more than 0.2 from the pick, so links look noticeably different from the button), and `low_presence_light|dark` (the button is below 1.5:1 against the page background, so it blends in).

The loop always ends: black text reaches 21:1 on white, and black or white ink reaches ≥ 8:1 on every surface. A hard stop guards it anyway.

`applyAccent(hex)` writes these inline on `<html>`: `--kk-accent`, `--kk-accent-fill-computed`, `--kk-accent-on-computed`, `--kk-accent-hover-computed`, `--kk-accent-ink-light`, `--kk-accent-ink-dark`, plus `data-kk-accent="ok|adjusted"`. `tokens.css` reads them in every theme scope through `var(--…-computed, <static fallback>)`, so a `prefers-color-scheme` change or a `data-theme` subtree needs no JS re-run.

## 3. Static CSS fallback (no JS)

Before JS runs, and in the static design files, `tokens.css` derives the same roles in pure CSS (relative colour syntax: Chrome 119+, Safari 16.4+, Firefox 128+):

- **on**: `color(from var(--kk-accent) srgb-linear …)` computes the real WCAG luminance `Y = 0.2126 r + 0.7152 g + 0.0722 b` and switches at **Y = 0.18**: white below it, black above it. White passes for Y ≤ 0.183 and black passes for Y ≥ 0.175, so at the switch point both pass. The switch can never pick a failing colour, and the fill never needs darkening.
- **hover**: in linear light, ×0.78 (darker) under white text, or 30 % toward white under black text.
- **ink**: `oklch(from var(--kk-accent) min(l, 0.45) c h)` in light mode and `max(l, 0.8)` in dark mode.

The JS values are the contract: they use warmer espresso text, keep the pick closer, and darken mid-tones. Where the two differ (for mid-tones, static uses black text on the original fill while JS uses white text on a darkened fill), both pass. **T15 should inline the `applyAccent` values on `<html>` server-side** when Hono serves `index.html` (the accent is known from settings), so even first paint uses the contract values and doesn't flash. The app is a React SPA, so the JS values always apply after boot.

## 4. Verification (all real runs, Chromium 1208 headless)

The `tooling/` scripts named below are not in this repo. `kkAudit()` in `components.html` still runs.

| Check | Scope | Result |
|---|---|---|
| `tooling/verify-accent.js` (Node, accent.js maths) | 4,913-colour RGB grid + 20,000 random colours = 25,832 | **0 failures**. Worst: on/fill 4.50, on/hover 5.04, ink light 4.50, ink dark 4.50, text on tints 8.69 (light) / 8.38 (dark), muted on soft 4.90 / 6.14 |
| `tooling/run-static-sweep.js` (CSS fallback, measured in the browser) | 7,109 colours × light + dark | **0 failures**. Worst: on/fill 4.57 (`#618004`), on/hover 5.50, ink light 4.92, ink dark 4.68 (`#ff0000`) |
| `components.html` → `kkAudit()` (64 pairs from real computed CSS, both frames) | 12 accents × (accent.js on, `?static=1`) | **0 failures** in all 24 runs |

The audit resolves every colour through computed style and a canvas, so `color-mix()` and `oklch(from …)` are measured as the browser renders them, not as the maths predicts.

## 5. Contrast table: default accent and samples (accent.js)

`on/fill` = text on the button. `ink (min)` = the accent as text against the worst surface of that mode. `text on soft-strong` = body text on the strongest tint.

| Sample | accent | fill | on | on/fill | on/hover | ink light (min) | ink dark (min) | text on soft-strong L/D | status | warnings |
|---|---|---|---|---|---|---|---|---|---|---|
| **Kayu Manis (default)** | `#b4532a` | `#b4532a` | `#ffffff` | 4.99 | 6.44 | `#a34419` 4.59 | `#dd784f` 4.65 | 12.96 / 12.28 | ok | – |
| Rosela (preset) | `#8f3b4f` | `#8f3b4f` | `#ffffff` | 7.23 | 9.29 | `#8f3b4f` 5.04 | `#ce7385` 4.62 | 12.16 / 13.07 | ok | – |
| Pandan (preset) | `#2f7a4f` | `#2f7a4f` | `#ffffff` | 5.23 | 6.78 | `#216e44` 4.57 | `#58a274` 4.66 | 12.83 / 12.38 | ok | – |
| Laut (preset) | `#2f5d8a` | `#2f5d8a` | `#ffffff` | 6.88 | 8.9 | `#2f5d8a` 4.85 | `#6393c3` 4.62 | 12.30 / 12.90 | ok | – |
| Talas (preset) | `#6a4bb0` | `#6a4bb0` | `#ffffff` | 6.47 | 8.4 | `#6a4bb0` 4.61 | `#9b7fe9` 4.67 | 12.44 / 12.82 | ok | – |
| Gula Aren (preset) | `#8a5a2b` | `#8a5a2b` | `#ffffff` | 5.87 | 7.6 | `#845425` 4.63 | `#b98657` 4.63 | 12.58 / 12.69 | ok | – |
| Amber (sample, not a preset) | `#e0a23a` | `#e0a23a` | `#1c120c` | 8.24 | 10.14 | `#965c00` 4.62 | `#e0a23a` 5.39 | 14.86 / 10.40 | ok | ink_shifted_light |
| Mid grey | `#777777` | `#747474` | `#ffffff` | 4.67 | 6.01 | `#636363` 4.55 | `#959595` 4.65 | 13.21 / 12.02 | **adjusted** | fill_adjusted |
| Orange mid-tone | `#e0622a` | `#e0622a` | `#1c120c` | 5.21 | 6.57 | `#b63b00` 4.57 | `#f2723c` 4.59 | 13.71 / 11.49 | ok | – |
| Cyan | `#00bcd4` | `#00bcd4` | `#1c120c` | 8.01 | 9.93 | `#00748b` 4.57 | `#00bcd4` 5.31 | 14.78 / 10.53 | ok | ink_shifted_light |
| Hot pink | `#ff69b4` | `#ff69b4` | `#1c120c` | 6.95 | 7.9 | `#bc267a` 4.64 | `#ff69b4` 4.74 | 14.24 / 10.83 | ok | – |
| White | `#ffffff` | `#ffffff` | `#1c120c` | 18.4 | 18.4 | `#696969` 4.62 | `#ffffff` 9.71 | 17.44 / 8.38 | ok | ink_shifted_light, low_presence_light |
| Black | `#000000` | `#000000` | `#ffffff` | 21 | 21 | `#000000` 10.47 | `#898989` 4.55 | 8.69 / 16.54 | ok | ink_shifted_dark, low_presence_dark |
| Pure red | `#ff0000` | `#ff0000` | `#1c120c` | 4.6 | 5.04 | `#ca0000` 4.52 | `#ff5f4c` 4.55 | 13.17 / 11.80 | ok | – |
| Pure blue | `#0000ff` | `#0000ff` | `#ffffff` | 8.59 | 9.58 | `#0000ff` 5.94 | `#388aff` 4.54 | 12.04 / 13.17 | ok | – |
| Lime | `#00ff00` | `#00ff00` | `#1c120c` | 13.41 | 13.64 | `#007a00` 4.67 | `#00ff00` 7.77 | 16.09 / 9.21 | ok | ink_shifted_light, low_presence_light |

The fill is the same in both modes, so on/fill applies to light and dark alike. The live version of this table, for any colour, is at the bottom of `components.html`.

### Fixed tokens with the default accent (measured from rendered CSS)

| Pair | Light | Dark | Target |
|---|---|---|---|
| text / bg · surface · raised · sunken | 16.10 · 17.44 · 17.44 · 14.68 | 16.29 · 15.11 · 13.76 · 16.68 | 4.5:1 |
| muted / bg · surface · raised · sunken · accent-soft | 6.52 · 7.05 · 7.05 · 5.94 · 6.01 | 8.83 · 8.18 · 7.46 · 9.04 · 7.37 | 4.5:1 |
| on / fill · hover | 4.99 · 6.44 | 4.99 · 6.44 | 4.5:1 |
| ink / bg · surface · raised · sunken · soft · soft-strong | 5.71 · 6.18 · 6.18 · 5.20 · 5.27 · 4.59 | 6.17 · 5.72 · 5.21 · 6.32 · 5.16 · 4.65 | 4.5:1 |
| text / accent-soft · soft-strong | 14.85 · 12.96 | 13.61 · 12.28 | 4.5:1 |
| success · warning · danger · info / own soft | 5.96 · 5.82 · 5.38 · 5.79 | 7.63 · 7.85 · 7.67 · 8.00 | 4.5:1 |
| danger / surface | 6.54 | 8.67 | 4.5:1 |
| on-danger / danger-fill · danger-hover | 6.54 · 8.53 | 5.44 · 6.62 | 4.5:1 |
| text-inverse / inverse (toast, save bar) | 17.44 | 15.06 | 4.5:1 |
| border-strong / surface · bg (control borders) | 3.90 · 3.60 | 4.03 · 4.35 | 3:1 |
| ink / sunken (progress bar, focus ring) | 5.20 | 6.32 | 3:1 |
| toggle knob / track, off · on | 3.90 · 4.99 | 3.75 · 4.99 | 3:1 |

## 6. Guidance for the accent picker (setup step 3, `/admin/page`)

- **Accept** any valid `#rrggbb`. **Reject** only an invalid format, with 400 from `PUT /api/admin/profile` and the hint "Format warna #rrggbb" / "Use the #rrggbb format". There is no contrast reason to reject: the algorithm makes every colour readable.
- Run `kkAccent()` live as the creator picks or types, and show a preview: a primary button in both modes, a link and a cup-count pill.
- Show a notice per status:
  - `ok`, no warnings: nothing, or a small "✓ Terbaca di mode terang dan gelap" / "✓ Readable in light and dark mode".
  - `fill_adjusted`: info notice "Warna tombol digelapkan otomatis agar teks tetap terbaca." / "We darkened the button slightly so its text stays readable." Show the original and the adjusted swatch side by side, with an optional **"Pakai warna ini" / "Use this colour"** action that saves `fill` as the new `accent_color`. Saving the original is also fine, because the adjustment is deterministic.
  - `ink_shifted_*`: hint "Di mode terang/gelap, teks berwarna aksen dibuat lebih gelap/terang dari pilihanmu." / "In light/dark mode, accent-coloured text is shown darker/lighter than your pick."
  - `low_presence_*`: hint "Tombol akan sangat mirip dengan latar di mode terang/gelap. Pertimbangkan warna yang lebih kuat." / "The button will look close to the page background in light/dark mode. Consider a stronger colour."
- Never let the creator choose the on-colour or the ink directly. Only the one accent is configurable.
- The six presets, in picker order (Kayu Manis `#b4532a`, Gula Aren `#8a5a2b`, Pandan `#2f7a4f`, Laut `#2f5d8a`, Talas `#6a4bb0`, Rosela `#8f3b4f`), all return `ok` with no warnings. (An earlier draft had Gula Aren as `#e0a23a`; t_596ea526 aligned tokens.json and components.html to the brown used in the admin and setup pickers, which also keeps every preset well away from yellow.)

## 7. Notes for the web app

- Port `accent.js` to `packages/shared/src/accent.ts` unchanged. The same function runs on the server (to inline values into `index.html`), in the app (`applyAccent` when `/api/page` loads) and in `embed.js` (the shadow-root button uses `fill` + `on`).
- The app's test "when `--kk-accent` fails 4.5:1 contrast against its text, the fallback text colour is used" maps to these cases: `kkAccent('#e0a23a').on === '#1c120c'`, `kkAccent('#777777').status === 'adjusted'`, and a jsdom/Playwright check that `--kk-accent-on-computed` is set.
- OBS overlays use `--kk-goal-bar` (= fill) on a near-opaque espresso card. The overlay text is fixed `#fff8f0` (≥ 15:1), so it doesn't depend on the accent.
- Emails can't run JS or rely on modern CSS. Render `fill` and `on` from `kkAccent()` on the server as inline hex values.
