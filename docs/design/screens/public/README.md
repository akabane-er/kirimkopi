# KirimKopi v1 · public screens

Static HTML/CSS. Open any file directly in a browser; no build step and no network. Every file loads only
`../../tokens.css` → `../../base.css` → `public.css` (plus `../../accent.js`, `../../theme.js`, and `review.js`, the review helper).

| File | Route | States (`?state=`) |
|---|---|---|
| `creator-page.html` | `/` | `default` (3 coffees picked) · `custom-amount` (Rp20.000) · `amount-error` (outside min/max) · `anonymous` · `submitting` · `submit-error` (502 from POST /api/tips) · **`not-accepting`** ("not accepting tips yet": Midtrans not set up, or Production with empty contact fields; no form) · `sandbox` ("Mode sandbox" badge) · `page-loading` (skeleton) · `page-error`. Footer: Ketentuan link and the "Dibuat dengan kirimkopi" credit. |
| `payment-status.html` | `/tip/:orderId` | `pending` (QRIS steps, polling) · `loading` · `poll-error` · `pending-timeout` (after 30 min) · `paid` ("Terima kasih, Dewi!") · `paid-custom` (custom amount, anonymous: "Terima kasih!") · `failed` · `expired` · `not-found` |
| `ketentuan.html` | `/ketentuan` | `default`. Terms generated in ID and EN from the creator's contact fields (legal name, email, WhatsApp, city). |
| `public.css` | – | Page styles for all three screens (`pp-*` creator page, `ps-*` payment status). Role tokens only. |
| `review.html` | – | Review tool: one screen and state at 375 px and 1280 px, light and dark, side by side. |
| `review.js` | – | Review tool: `?state=` switching and the small black "Pratinjau desain" bar. Not part of the design. |

"Not accepting tips yet" is a state of the creator page, not of `/tip/:orderId`: when `GET /api/page` returns
`tipping.acceptingTips: false`, the form is hidden.

## URL params (all files)

`?state=<one or more states joined by +>&theme=light|dark&lang=id|en&accent=%23rrggbb&chrome=0`

Examples: `creator-page.html?state=anonymous+submit-error&theme=dark&lang=en`,
`creator-page.html?accent=%232f7a4f`. `chrome=0` hides the review bar.

The **ID/EN switch** and the **light/dark toggle** on each page work with no params. They come from
`theme.js`: copy is swapped from `data-en`, `data-en-placeholder` and `data-en-label`, and `<html lang>` is set.
Indonesian is the copy in the markup; English is in the attributes.

## Copy and data rules shown

- "kreator" / "creator", never "streamer".
- Rp is always formatted `id-ID` (`Rp5.000`), in both languages.
- Tips are "dukungan", "traktir" or "tip", never "donasi".
- The default price is Rp5.000 per coffee; a custom amount is Rp5.000–Rp10.000.000.
- Anonymous → the name is not stored.
- The status page shows only what `GET /api/tips/:orderId` returns. The browser never decides the status.

## Tokens

No new tokens. Hairlines, rings and nudges use `--kk-border-thin`, `--kk-focus-width` and `--kk-space-*`. Media queries use
the `--kk-bp-*` values written out (640 / 768 / 1024 px), because CSS custom properties can't be used in media queries.

## Assumptions

- The thank-you heading names the supporter ("Terima kasih, Dewi!"): `GET /api/tips/:orderId` returns
  `{orderId, status, amount, coffees, name}`, with `name` null for anonymous tips, which get "Terima kasih!" (O1 in `design-notes.md`).
- The 1/3/5 tiles show at most 3 cup icons; the number under them is the real count.
