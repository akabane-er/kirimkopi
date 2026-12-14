# KirimKopi v1: design notes

The handoff document for the coder (React 19 + Vite + Tailwind 4, served by Hono).

**MVP scope.** These files cover the first version only:
- the setup wizard (admin account, Midtrans keys, profile);
- the creator page with the tip form and Midtrans Snap checkout;
- the payment-status page;
- the admin area: login, dashboard, tip history with CSV export, page settings, the Midtrans integration and the account.

Goals, the supporter wall, email receipts and notifications (SMTP), Discord alerts, OBS overlays, Google TTS and the embed/share widget were designed earlier and **removed from this package for later**. Don't build them yet.

**How to review.** Open `screens/index.html` in a browser. It needs no build step and no network. The gallery shows every screen at 375 px and 1280 px, light and dark, and links to every state. Inside each screen, a small black **Pratinjau** bar switches state, theme, ID/EN and accent. It is a review tool, not part of the design, and `?chrome=0` hides it.

Every screen accepts the URL params `?state=<name>` (combine several with `+` on the public pages),
`&theme=light|dark`, `&lang=id|en`, `&accent=%23rrggbb` and `&chrome=0`.

---

## 2. Screen list: file → route → states

All paths are relative to `screens/`. Each file lists its states in `data-states` on `<body>`.

### Public (supporters): `public/`, styles `tokens.css → base.css → public.css`

| File | Route | States |
|---|---|---|
| `creator-page.html` | `/` | default (3 coffees picked) · custom-amount (Rp20.000) · amount-error · anonymous · submitting · submit-error (502) · **not-accepting** ("not accepting tips yet": Midtrans not set up, or Production with empty contact fields; no form) · sandbox ("Mode sandbox" badge) · page-loading (skeleton) · page-error. Footer: Ketentuan link and the "Dibuat dengan kirimkopi" credit (off switch in page settings). |
| `payment-status.html` | `/tip/:orderId` | pending (QRIS steps, polling) · loading · poll-error · pending-timeout (after 30 min, "Cek lagi") · paid ("Terima kasih, Dewi!") · paid-custom (custom amount, anonymous: "Terima kasih!") · failed · expired · not-found |
| `ketentuan.html` | `/ketentuan` | default. Terms generated from the contact fields in page settings. |
| `review.html`, `review.js` | – | Review tools only: one state at 375 px and 1280 px, light and dark, side by side. |

### Setup wizard: `setup/`, styles `tokens.css → base.css → ../admin/admin.css`

| File | Route | States |
|---|---|---|
| `setup-wizard.html` | – | index of the four steps |
| `step-1-admin.html` | `/setup` step 1 | default · invalid · secret-error · rate-limited · submitting |
| `step-2-midtrans.html` | `/setup` step 2 | default · invalid · testing · test-ok · test-unauthorized · test-unreachable · production-sandbox-key · skip-confirm |
| `step-3-profile.html` | `/setup` step 3 | default · invalid · upload-error · accent-warning · finishing |
| `step-4-done.html` | finish → `/admin` | default · midtrans-skipped |

### Admin: `admin/`, styles `tokens.css → base.css → admin.css`

| File | Route | States |
|---|---|---|
| `login.html` | `/admin/login` | default · wrong · rate-limited · submitting · logged-out |
| `dashboard.html` | `/admin` | default · loading · empty · error · not-accepting |
| `tips.html` | `/admin/tips` | default · filtered · loading · empty · empty-filtered · error · export (CSV dialog) · exporting |
| `page-settings.html` | `/admin/page` | default · unsaved (save bar) · invalid · accent-warning · upload-error · saving · saved · loading · error. Covers profile, accent, price per coffee and default language. Tip limits are fixed, not settings (see `TipBox`). |
| `integrations.html` | `/admin/integrations` | default · midtrans-missing · disconnect-confirm · loading · error. Midtrans only. |
| `account.html` | `/admin/account` | default · wrong-password · invalid · saving · saved |

### Foundation (top level of `docs/design/`)

`components.html` is the style guide: every token and primitive, light and dark side by side, a 375 px toggle, a live accent picker and a live contrast audit (`window.kkAudit()`). `icons.svg` is the sprite. `logo-mark.svg` is the standalone mark.

---

## 3. Tokens

### Files

| File | Use in the app |
|---|---|
| `tokens.css` | Copy to `apps/web/src/styles/tokens.css`. Every token is a `--kk-*` custom property. Light is the default. Dark follows `prefers-color-scheme`, and `data-theme="light\|dark"` on `<html>` (or on any subtree) overrides it. Durations become 0 ms under `prefers-reduced-motion`. |
| `tailwind-theme.css` | Tailwind 4 mapping (`@theme inline` plus a `dark` custom variant). Import order: `@import "tailwindcss"; @import "./tokens.css"; @import "./tailwind-theme.css";` |
| `tokens.json` | The same tokens as data (for `packages/shared` and tests). |
| `base.css` | Visual reference for every primitive. Its reset and `@font-face` can be imported as-is. Rebuild the components with utilities. |
| `accent.js` | Reference algorithm `kkAccent()` / `applyAccent()`. Port it unchanged to `packages/shared/src/accent.ts`. |

### Usage rules

- **Roles, not values.** Use `bg-surface`, `text-muted`, `border-strong` and so on. There is no raw hex in components.
- **Accent.** Solid areas use `bg-accent text-on-accent hover:bg-accent-hover`. Accent-coloured text, links, icons, borders, focus rings and progress bars use `text-accent-ink` / `border-accent-ink`. Tints use `bg-accent-soft` with normal `text-text`. Never put body text on the raw `--kk-accent`.
- **`dark:` is rarely needed.** The tokens switch by themselves. The custom variant follows both the manual toggle and the system setting.
- **Text pairs.** `text` and `text-muted` reach ≥ 4.5:1 on every surface in both modes. `border-strong` is for control borders (≥ 3:1). `border` is for decorative dividers only.

### Tailwind 4 `@theme inline` mapping

`@theme inline` makes each utility reference the runtime variable, so the theme and the creator accent switch without a rebuild. The default palette and shadows are cleared (`--color-*: initial`, `--shadow-*: initial`).

| Group | Tailwind variable → token | Example utilities |
|---|---|---|
| Surfaces | `--color-bg / surface / surface-raised / surface-sunken` → `--kk-color-*` | `bg-bg` `bg-surface` `bg-surface-sunken` |
| Text | `--color-text`, `--color-muted` → `--kk-color-text`, `--kk-color-text-muted`; `--color-inverse`, `--color-text-inverse` | `text-text` `text-muted` `bg-inverse text-text-inverse` |
| Borders | `--color-border`, `--color-strong` → `--kk-color-border`, `--kk-color-border-strong` | `border-border` `border-strong` |
| Accent | `--color-accent` → `--kk-accent-fill`; `--color-on-accent` → `--kk-accent-on`; `--color-accent-hover`; `--color-accent-ink`; `--color-accent-soft(-strong)` | `bg-accent text-on-accent` `text-accent-ink` `bg-accent-soft` |
| Status | `--color-success / warning / danger / info` (+ `-soft`), `--color-danger-fill / danger-hover / on-danger` | `bg-danger-soft text-danger` `bg-danger-fill text-on-danger` |
| Misc colour | `focus`, `scrim`, `skeleton`, `skeleton-shine`, `knob`, `espresso`, `crema`, `white`, `black`, `transparent`, `current` | `bg-scrim` `ring-focus` |
| Fonts | `--font-display` (Fraunces), `--font-sans` (Plus Jakarta Sans), `--font-mono` (system) | `font-display` |
| Type scale | `--text-xs … --text-5xl`, each with `--line-height`: 12/16 · 14/20 · 16/24 · 18/28 · 20/28 · 24/32 · 30/36 · 36/40 · 48/52 px | `text-sm` `text-3xl` |
| Weights | regular 400 · medium 500 · semibold 600 · bold 700 · **heading 650** (`font-heading`; "display" would clash with `font-display`) | `font-heading` |
| Tracking | tight −0.01em · normal · wide 0.04em · caps 0.08em | `tracking-caps` |
| Spacing | `--spacing: 0.25rem` (the 4 px grid). Named: `gutter` 16 px, `gutter-lg` 32 px, `tap` 44 px, `control-sm` 36 px, `control-lg` 52 px, `cover` 10rem, `cover-md` 15rem, `cover-lg` 17.5rem | `p-4` `gap-6` `px-gutter` `min-h-tap` `h-cover` |
| Widths | `--container-page` 72rem · `form` 30rem · `prose` 40rem · `dialog` 28rem · `admin-nav` 16rem · `tipbox` 25rem | `max-w-page` `w-admin-nav` |
| Radius | xs 6 · sm 8 · md 12 (inputs) · lg 16 (tiles, banners) · xl 24 (cards) · 2xl 32 · full (buttons, pills, avatars) | `rounded-md` `rounded-xl` `rounded-full` |
| Shadows | `shadow-sm` (cards) · `shadow-md` · `shadow-lg` (sticky tip box, dialogs, toasts) · `shadow-focus` · `inset-shadow-sm`; separate light and dark values | `shadow-lg` |
| Motion | `ease-out` `ease-in-out` `ease-spring`; default duration 200 ms; `animate-spin`, `animate-shimmer` | `transition ease-spring` |
| Breakpoints | `xs` 30rem (480) · `sm` 40rem (640) · `md` 48rem (768) · `lg` 64rem (1024) · `xl` 80rem (1280) | `max-xs:w-full` `lg:grid-cols-[1fr_var(--kk-width-tipbox)]` |
| No namespace | z-index (`--kk-z-*`) and durations (`--kk-duration-*`) have no Tailwind theme namespace | `z-(--kk-z-dialog)` `duration-(--kk-duration-fast)` |

---

## 4. Accent-colour contrast strategy

The full write-up, tables and verification runs are in `accent-contrast.md`. Summary:

1. The creator sets **one** value, `settings.accent_color` (`#rrggbb`) → `--kk-accent`. The default is cinnamon "Kayu Manis" `#b4532a`, which is deliberately not yellow.
2. `kkAccent(hex)` derives these values:
   - **on**: white if it reaches ≥ 4.5:1 on the accent, otherwise espresso `#1c120c`.
   - **fill**: the accent. If neither text colour reaches 4.5:1 (mid-tones such as `#777777`), the fill is darkened in OKLCH until white text passes, and the status becomes `adjusted`.
   - **hover**: moves away from the on-colour, so contrast only goes up.
   - **ink**, per mode: darkened (light mode) or lightened (dark mode) in OKLCH until it reaches ≥ 4.5:1 against every surface of that mode, including both accent tints.
   - **soft / soft-strong**: `color-mix` tints. Body text on them stays ≥ 8.38:1 for any accent.
3. `applyAccent()` writes `--kk-accent`, `--kk-accent-fill-computed`, `-on-computed`, `-hover-computed`, `--kk-accent-ink-light` and `--kk-accent-ink-dark` inline on `<html>`. Every theme scope in `tokens.css` reads them through `var(…, <static fallback>)`. **Inline these values server-side** when Hono serves `index.html`, so first paint already uses them.
4. The static CSS fallback (relative colour syntax) is used before JS runs and in the static design files. It passes 4.5:1 on 7,109 colours in both modes.
5. **Picker UX** (setup step 3 and `/admin/page`): accept any valid hex and never reject one for contrast. Show live previews in both modes plus the status and warnings (`fill_adjusted`, `ink_shifted_*`, `low_presence_*`). The creator never picks the on-colour or the ink.

Default accent, measured: white on fill 4.99:1; ink 4.59 (light) / 4.65 (dark) against the worst surface.

---

## 5. Component inventory (React)

These are props-level contracts, not code. The visual reference is the matching class in `base.css`, `public.css` or `admin.css`. Every interactive element has a minimum 44 px tap target, a visible `focus-visible` ring (`ring-focus`, 2 px plus 2 px offset), and motion that respects `prefers-reduced-motion`.

### Primitives (`base.css`; `components.html` shows them all)

| Component | Props / variants | Notes |
|---|---|---|
| `Button` | `variant`: primary (accent fill) · secondary · ghost · danger · danger-ghost; `size`: sm 36 · md 44 · lg 52 · icon; `block`; `loading`; `disabled`; `as="a"` | `loading` swaps the icon for a spinner and sets `aria-disabled` + `aria-busy`. |
| `Field` | `label`, `hint`, `error`, `optional`, `counter {value,max}`, `children` | Error = `aria-invalid` + `aria-describedby` + danger border + icon and text. |
| `Input`, `Textarea`, `Select` | native props; `invalid` | Radius md, `border-strong`. |
| `InputAffix` | `prefix` ("Rp") / `suffix` | Amount and price fields. |
| `Checkbox` | `title`, `description`, `checked` | Used for "Kirim sebagai anonim". |
| `Radio`, `Toggle` (switch) | `checked`, `label`, `description`, `labelStart` | Switch = `role="switch"`. |
| `Segmented` | `options[]`, `value` | Sandbox/production, language. |
| `Card` | `variant`: default · flat · raised · sunken · accent; `size`: default · lg; slots `header` / `footer` | Radius xl, `shadow-sm`. |
| `Badge` / `StatusPill` | `tone`: neutral · accent · success · warning · danger · info; `solid`; `outline`; `dot` | Statuses: Dibayar / Menunggu / Kedaluwarsa / Gagal. |
| `ProgressBar` | `value`, `max`, `size` sm/md/lg, `label` | The bar is capped at 100 % and the text shows the real percent. Uses `accent-ink`. |
| `Alert` / `Banner` | `tone` info · success · warning · danger · accent; `title`; `actions` | |
| `Toast` + `ToastRegion` | `tone` default · success · danger; `action` (Undo); `duration` | `aria-live="polite"`; bottom-centre, bottom-right from 640 px. |
| `Skeleton` | `shape`: text · title · block · circle | Shimmer; stops under reduced motion. |
| `EmptyState` / `ErrorState` | `icon`, `title`, `body`, `action`, `compact` | The error variant has a retry action. |
| `Avatar` | `src`, `name` (initials fallback), `size` sm · md · lg · xl, `ring`, `anonymous` | |
| `Table` / `DataTable` | `columns[]` (with `label` for the stacked view), `rows`, `footer` | Below 768 px each row becomes a card (`data-label`). Numbers use `tabular-nums`. |
| `Dialog` / `ConfirmDialog` | `title`, `body`, `confirmLabel`, `destructive`, `onConfirm` | Native `<dialog>`. Cancel is autofocused. Bottom sheet below 640 px, centred from 640 px. |
| `LangSwitch` | `value` id/en, `onChange` | Pill with two `aria-pressed` buttons. Sets `<html lang>` and the `kk_lang` cookie. |
| `ThemeToggle` | `value` system/light/dark | Sets `data-theme` on `<html>`; "system" removes the attribute. |
| `Logo` | `size`, `showWordmark` | Cup + paper plane. The plane uses `accent-ink`. Wordmark "Kirim**Kopi**" in Fraunces. |

### Public

| Component | Props / variants | Notes |
|---|---|---|
| `CreatorHeader` | `coverUrl?`, `avatarUrl?`, `displayName`, `bio`, `socialLinks[{kind,url}]` | Without an upload, the cover is a gradient with a bean pattern. Floating `LangSwitch` + `ThemeToggle` sit on the cover. |
| `SocialLink` | `kind` (website · instagram · youtube · x · tiktok · twitch · github · facebook · threads · other), `url` | Our own simplified glyphs (`kk-s-*`). |
| `TipBox` | `pricePerCoffee`, `coffeeOptions [1,3,5]`, `acceptingTips`, `state`: idle · submitting · error | Total line + submit "Kirim N kopi · Rp…". Shows `NotAcceptingTips` when `acceptingTips` is false. Fixed limits, not settings: any amount Rp5.000–Rp10.000.000 (the QRIS limit), message up to 200 characters. |
| `CoffeePicker` | `options`, `value`, `price`, `onChange` | `radiogroup`. Selected = accent border + soft fill + check dot. Tiles show at most 3 cups. Typing a custom amount deselects the options. |
| `CustomAmount` | `value`, `min`, `max` | Typing deselects the coffee options. Out-of-range amounts show an inline error and disable submit. |
| `NotAcceptingTips` | – | Replaces the form. |
| `StatusCard` | `status`: pending · loading · poll-error · pending-timeout · paid · failed · expired · not-found; `coffees`, `amount`, `orderId` | Hero icon per status, `KeyValue` summary, actions. `aria-live="polite"`. Polls `GET /api/tips/:orderId`. |

### Setup and admin

| Component | Props / variants | Notes |
|---|---|---|
| `WizardShell` + `Stepper` | `step` 1–3, `steps[]` | Below 480 px only the current step's label shows. Back / primary action in the footer. |
| `AdminShell` | `active`, `user` | From 1024 px: a sticky 16rem sidebar (grouped nav, "Lihat halamanku", ID/EN, theme, log out). Below 1024 px: a top bar, a fixed 4-slot bottom nav (Ringkasan, Riwayat, Halaman, Menu) and a right drawer with the full nav. |
| `PageHeader` | `title`, `description`, `actions` | |
| `StatTile` | `label`, `value`, `delta?`, `feature?` | `tabular-nums`. The month-on-month delta comes from `thisMonth` / `lastMonth`. |
| `ItemList` row | `avatar`, `title`, `meta`, `aside`, `message` | Recent tips on the dashboard. |
| `FilterBar` + `FilterChips` | `status`, `dateRange`, `query`, `onClear` | One row from 768 px. |
| `ExportDialog` | `range`, `state`: idle · exporting | CSV export. |
| `CopyField` | `value`, `masked?`, `onReveal`, `onCopy` | Copied state + toast. Used for the Midtrans notification URL. |
| `SecretField` | `saved: boolean`, `onReveal?` | Write-only. When a value is stored, the empty field shows the placeholder "•••••••• (tersimpan)" / "(saved)". Leaving it empty keeps the stored value. |
| `IntegrationCard` | `kind` midtrans; `status`; `onTest`, `onSave`, `onDisconnect` | Status badge, test result, disconnect confirm. |
| `AccentPicker` | `value`, `presets` (6, from `tokens.json` → `accent.presets`), `onChange` | Swatches + colour input + hex field, light and dark previews, contrast badges, warning box. Uses `kkAccent()`. |
| `CoffeePricePreview` | `price` | 1 / 3 / 5 × price. |
| `Dropzone` / `UploadTile` | `kind` avatar · cover, `progress`, `error` | 413 and type errors shown inline. |
| `SocialLinksEditor` | `links[]` | https only. |
| `SaveBar` | `dirty`, `saving`, `onSave`, `onDiscard` | Sticky; uses the inverse surface. |

---

## 6. i18n (EN/ID)

- **Library and catalogs**: i18next + react-i18next. Catalogs `packages/shared/src/i18n/id.json` and `en.json` are shared with the API for error messages. The fallback chain is the requested locale, then `id`.
- **Key convention**: `<surface>.<section>.<item>` in camelCase, where surface ∈ `common, public, payment, setup, admin, errors`. Examples: `public.tipBox.submit`, `payment.status.paid.title`, `errors.not_accepting_tips`. Plurals use i18next suffixes (`public.tipBox.coffees_one` / `_other`). Interpolation uses `{{name}}`.
- **Where to get the strings.** In the design files, the Indonesian text is the element content and the English is in `data-en`, `data-en-placeholder` and `data-en-label`. Each pair is a first-draft catalog entry. Give each pair a key from the screen and section it sits in, for example the tip box submit button in `creator-page.html` → `public.tipBox.submit`. Every setup and admin file also has EN, so there is no ID-only screen any more.
- **Language choice:** `?lang=` → `kk_lang` cookie (1 year, set by the switch) → `settings.default_locale`. `<html lang>` follows it. Note: the preview helper `theme.js` stores `kk_lang` in **localStorage**; the app uses the cookie.
- **Where the switch sits.** Public pages: floating on the cover (creator page), in the header (payment status). The wizard has it in its top bar. In the admin it is in the sidebar, or in the Menu drawer below 1024 px.
- **Word list:**

  | Concept | ID | EN |
  |---|---|---|
  | tip | tip | tip |
  | supporter | pendukung | supporter |
  | creator | kreator | creator |
  | coffee | kopi (no plural) | coffee, plural-aware ("1 coffee" / "3 coffees") |
  | anonymous | Anonim | Anonymous |

  Never use "donasi", and never call the user "streamer".
- **Formats.** Rupiah is `Rp5.000` or `Rp1.230.000` (id-ID grouping, no space) in both languages. Dates are in Asia/Jakarta through `Intl`: "5 Nov 2026, 19.05 WIB" (id) / "5 Nov 2026, 19:05 WIB" (en).
- **Expansion.** EN strings are often longer than ID. The screens were checked at 360/375 px with `?lang=en` and nothing overflowed. Buttons wrap rather than truncate.

---

## 7. Responsive breakpoints (mobile-first)

| Token | Width | What changes |
|---|---|---|
| (base) | 360–479 | Single column. Gutter 16 px. Dialogs are bottom sheets. Wizard stepper shows only the current step's label. |
| `xs` (as `max-xs:`) | < 480 | Dialog, form and wizard action buttons go full width. The admin filter bar stacks. Social-link rows wrap. |
| `sm` | ≥ 640 | Two-column form rows. Centred dialogs. Toasts move bottom-right. `card-lg` padding grows. |
| `md` | ≥ 768 | Taller cover (15rem). Tables become rows (cards below 768). The filter bar fits on one row. |
| `lg` | ≥ 1024 | Creator page goes to 2 columns, with a sticky tip box (25rem) on the right and a 17.5rem cover. Admin sidebar becomes permanent and the bottom nav goes away. Wizard step 3 splits, with a sticky accent preview. Gutter 32 px. |
| `xl` | ≥ 1280 | Content stays at `max-w-page` (72rem). Only the whitespace grows. |

Mobile order on the creator page: profile → tip box.

---

## 8. Left to the coder's judgement

- Relative-time rules. Suggestion: relative under 24 h ("2 jam lalu"), "Kemarin" up to 48 h, then a date.
- Animation details (steam on the pending cup, skeleton shimmer). They are suggestions, as long as reduced motion is respected.
- How the creator page loads: one skeleton for the whole page (as drawn) or progressive.
- Cover crop. It is drawn as `object-fit: cover`: 10rem tall on mobile, 15rem from 768 px, 17.5rem from 1024 px. Recommend 1600 × 600 uploads.
- Component file structure, state management, and the split between shared primitives and feature components.
- Exact final copy, and i18n key names within the key convention (§6).
- Whether `components.html`'s live `kkAudit()` becomes a Playwright test (recommended: a test asserts that `--kk-accent-on-computed` is set and passes 4.5:1).
- Icon delivery: an inline sprite (as in the screens) or per-icon React components generated from `icons.svg`. Either way the icons keep `currentColor`.
- The dashboard "Status integrasi" card: fill it from the Midtrans settings, or drop it.

---

## 9. Open decisions

None of these blocks implementation; the design works either way. The default stands unless decided otherwise.

| # | Issue | Default in the design |
|---|---|---|
| O1 | Should the thank-you page name the supporter? | **Decided (MVP plan):** yes. `GET /api/tips/:orderId` returns `{orderId, status, amount, coffees, name}`, with `name` null for anonymous tips. Named: "Terima kasih, Dewi!"; anonymous: "Terima kasih!". |
| O2 | Default accent `#b4532a` plus 6 presets. Any hex is still allowed. | As drawn. |
| O3 | Not verified: Safari and Firefox rendering. All checks ran in headless Chromium. | Check before release. |

---

## 10. Assumptions in the screens

- **Creator page:** the thank-you heading names the supporter, or says "Terima kasih!" for anonymous tips (O1). The default price is Rp5.000 per coffee. Tiles show at most 3 cup icons; the number under them is the real count. A custom amount deselects the options, and submit is disabled while the amount is out of range. Anonymous means the name is not stored.
- **Payment status:** shows only what `GET /api/tips/:orderId` returns; the browser never decides the status. There is no "re-open payment" button, because the Snap token isn't kept.
- **Setup and admin:** see `screens/admin/README.md`. In short: validation copy (password ≥ 10 chars, price per coffee Rp5.000–Rp1.000.000, https-only social links); rate-limit copy built from `retryAfterSeconds`; after a failed Midtrans test, Save is disabled; the dashboard shows the month-on-month change; the admin language follows the same ID/EN switch.
- **Emoji** in supporter messages are user content; the UI copy uses none.

---

## 11. Fonts and icons: licence summary

The details and file hashes are in `licences.md`.

| Asset | Source | Licence | MIT-compatible |
|---|---|---|---|
| Fraunces (variable, SOFT axis, latin) | Undercase Type, via `@fontsource-variable/fraunces` 5.3.0 | SIL OFL 1.1 (`fonts/OFL-Fraunces.txt`) | Yes. Bundle it with its licence file; don't sell it on its own. |
| Plus Jakarta Sans (variable, latin) | Tokotype (an Indonesian foundry), via `@fontsource-variable/plus-jakarta-sans` 5.3.0 | SIL OFL 1.1 (`fonts/OFL-PlusJakartaSans.txt`) | Yes |
| System monospace (code) | the user's own system fonts | – | not distributed |
| Logo mark, wordmark treatment, 67 UI icons (`icons.svg`), empty-state art, bean cover pattern, payment hero cups | drawn for this project | MIT (the project's licence) | Yes |
| Social glyphs (`kk-s-*`) | our own simplified drawings, not the official logos; the brand names are only link labels | MIT | Yes |
| Payment method (QRIS) | named in text only, no logo | – | – |

Fonts are self-hosted (CSP `font-src 'self'`). There is no CDN, no stock photo and no third-party illustration. There are no Buy Me a Coffee assets: no logo, no cup illustration, no script wordmark and no `#FFDD00`. If the app adds an icon library, it must be MIT or ISC (for example Lucide, ISC) and be listed in `licences.md`.

---

## 12. Verification

The checks below ran on the full package before it was trimmed to the MVP: every state at 375/1280 px, light/dark and EN, in headless Chromium. They found 0 page errors, 0 horizontal overflow, 0 non-local requests and 0 WCAG AA text-contrast failures. `accent.js` was checked on 25,832 colours with 0 failures, and Tailwind 4 compiled `tokens.css` + `tailwind-theme.css`. The verification scripts are not in this repo, and the trimmed screens have not been re-run.
