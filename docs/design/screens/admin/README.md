# KirimKopi v1: setup wizard + admin screens

Static, mobile-first design files for the first-run wizard and the admin area.
Open any file directly in a browser (file://, no build, no network). Each file covers 375 px to desktop,
light and dark mode, and Indonesian (primary) with English via the ID/EN switch.

Styles: `../../tokens.css` → `../../base.css` → `admin.css` only (no new tokens).
Scripts: `../../accent.js`, `../../theme.js` (shared), `admin.js` (preview behaviour only, not production code).

## Preview parameters

| Param | Values | What it does |
|---|---|---|
| `?state=` | see the table below | shows that state (dialogs open automatically) |
| `?theme=` | `light`, `dark` | forces a theme (otherwise `prefers-color-scheme`; the toggle also works) |
| `?lang=` | `id`, `en` | copy language (the ID/EN switch also works) |
| `?accent=` | `%23rrggbb` | creator accent colour |
| `?chrome=0` | | hides the black "Pratinjau" review bar (it is a review tool, not part of the UI) |

## Screens → routes → states

| File | Route | States (`?state=`) |
|---|---|---|
| `../setup/setup-wizard.html` | – | index of the wizard files |
| `../setup/step-1-admin.html` | `/setup` step 1 | default, invalid, secret-error, rate-limited, submitting |
| `../setup/step-2-midtrans.html` | `/setup` step 2 | default, invalid, testing, test-ok, test-unauthorized, test-unreachable, production-sandbox-key, skip-confirm |
| `../setup/step-3-profile.html` | `/setup` step 3 | default, invalid, upload-error, accent-warning, finishing |
| `../setup/step-4-done.html` | finish → `/admin` | default, midtrans-skipped |
| `login.html` | `/admin/login` | default, wrong, rate-limited, submitting, logged-out |
| `dashboard.html` | `/admin` | default, loading, empty, error, not-accepting |
| `tips.html` | `/admin/tips` | default, filtered, loading, empty, empty-filtered, error, export, exporting |
| `page-settings.html` | `/admin/page` | default, unsaved, invalid, accent-warning, upload-error, saving, saved, loading, error |
| `integrations.html` | `/admin/integrations` | default, midtrans-missing, disconnect-confirm, loading, error |
| `account.html` | `/admin/account` | default, wrong-password, invalid, saving, saved |

Tip history (`tips.html`) and the dashboard have empty, loading (skeleton) and error states.

## Layout and responsive rules

- **Admin shell** (`.admin`): ≥ 1024 px a sticky 16 rem sidebar (`--kk-width-admin-nav`) with grouped nav, "View my page",
  log out, ID/EN and theme. < 1024 px a sticky top bar plus a fixed 4-slot bottom nav (Overview, History, Page, Menu);
  "Menu" opens a right-side drawer (native `<dialog>`) with the full nav.
- **Wizard shell** (`.wizard`): logo + ID/EN + theme on top, a 3-step indicator (`.stepper`, bars + numbered dots;
  < 480 px only the current step's label shows), one card per step, Back / primary action at the bottom.
  Step 3 is two columns ≥ 1024 px with the accent picker in a sticky aside.
- **Tables** (`tips.html`) use `.table-stack`: < 768 px each row becomes a card with label/value lines (`data-label`).
- Breakpoints: 480 (buttons go full width below), 640, 768 (filters to one row, tables), 1024 (sidebar, two columns).

## Components for the coder (React)

AdminShell (sidebar / top bar / bottom nav / drawer), WizardShell + Stepper, PageHeader, StatTile, ItemList row
(avatar · body · aside, message spans below), FilterBar + FilterChips, CopyField (code + copy button, copied state + toast),
SecretField (write-only, "saved" placeholder, reveal), IntegrationCard (`.int-card`: icon, title, status badge, form,
Test, Disconnect), AccentPicker (presets, colour input, hex field, two live page previews in light and dark, contrast
badges, warning box; uses `accent.js`), CoffeePricePreview (1/3/5 × price), SaveBar (sticky, unsaved changes),
ConfirmDialog (Cancel is autofocused; destructive button uses `.btn-danger`). Primitives (btn, field, card, badge, table,
modal, toast, skeleton, empty-state, toggle, segmented, tabs, progress, alert) come from `base.css` unchanged.

## Assumptions

- Wizard validation copy: password ≥ 10 chars, display name must not stay "Creator" (409 `profile_incomplete`),
  price per coffee Rp5.000–Rp1.000.000, https-only social links. Step 1 asks for the `KIRIMKOPI_SECRET` set at deploy,
  masked with a reveal button. A forgotten password is reset by deleting the admin row in the D1 console and running setup again.
- Rate-limit copy shows minutes left from `retryAfterSeconds`; login shows remaining attempts before the lock
  (5 failures / 15 min). If the API doesn't return attempts left, drop that sentence.
- Step 2 "Save & continue" is disabled after a failed test, and "Skip for now" asks for confirmation.
  The admin Midtrans card reuses the step-2 form instead of a second design.
- Dashboard "this month" card shows the change vs last month in percent (from `thisMonth` / `lastMonth`).
- The admin language follows the same ID/EN switch as the public pages; admin EN copy is provided for every screen.
- Page settings add a "Kontak & ketentuan" section (legal name, email, WhatsApp, city) for the Ketentuan page,
  and a switch for the "Dibuat dengan kirimkopi" footer credit (on by default).
- Midtrans takes QRIS only, so step 2 and the integrations card show one fixed "QRIS" line instead of a method picker.
- Preset accent swatches (Kayu Manis, Gula Aren, Pandan, Laut, Talas, Rosela) are product data shown in the picker,
  not design tokens; the default is the token default `#b4532a`.
