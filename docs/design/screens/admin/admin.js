/*
 * KirimKopi admin.js — preview behaviour for the static setup + admin design files.
 * NOT production code: the app rebuilds this in React. No dependencies; works from file://.
 * Load after ../../accent.js and ../../theme.js (theme.js handles ?theme= ?lang= ?accent=).
 *
 * URL params
 *   ?state=<name>   which state of the screen to show (list: <body data-states="…">)
 *   ?chrome=0       hide the review bar (used for screenshots)
 *
 * Markup hooks
 *   data-only="a b"        element shown only in states a or b
 *   data-hide-on="a b"     element hidden in states a or b
 *   <dialog data-open-in="a b">   opened (showModal) when the state is a or b
 *   data-open-dialog="id"  button that opens <dialog id>; data-close closes the nearest dialog
 *   data-open-drawer       opens the mobile nav drawer (<dialog class="admin-drawer">)
 *   data-copy              copy button inside .copy-field (marks it copied + shows the toast)
 *   data-reveal            toggles the password input in the same .input-reveal
 *   data-accent-input / data-swatch="#hex" / data-accent-preview / data-ratio / data-warning
 *   data-price-input / data-price-x="1|3|5"
 */
(function () {
  "use strict";
  const html = document.documentElement;
  const q = new URLSearchParams(location.search);
  html.dataset.chrome = q.get("chrome") === "0" ? "0" : "1";

  const rupiah = (n) => "Rp" + Math.round(n).toLocaleString("id-ID");

  function boot() {
    const body = document.body;
    const states = (body.dataset.states || "default").split(",").map((s) => s.trim()).filter(Boolean);
    const state = states.includes(q.get("state")) ? q.get("state") : states[0];
    body.dataset.state = state;

    const inList = (attr) => attr.split(/\s+/).includes(state);
    document.querySelectorAll("[data-only]").forEach((el) => { el.hidden = !inList(el.dataset.only); });
    document.querySelectorAll("[data-hide-on]").forEach((el) => { if (inList(el.dataset.hideOn)) el.hidden = true; });

    /* ---------- review bar ---------- */
    if (html.dataset.chrome === "1") {
      const bar = document.createElement("nav");
      bar.className = "review-bar";
      bar.setAttribute("aria-label", "Pratinjau desain (bukan bagian UI)");
      const link = (params, label, current) => {
        const p = new URLSearchParams(location.search);
        Object.entries(params).forEach(([k, v]) => p.set(k, v));
        return `<a href="?${p.toString()}"${current ? ' aria-current="true"' : ""}>${label}</a>`;
      };
      const theme = html.getAttribute("data-theme") || q.get("theme") || "system";
      bar.innerHTML =
        `<b>Pratinjau</b><span class="rb-group">${states.map((s) => link({ state: s }, s, s === state)).join("")}</span>` +
        `<span class="rb-group">${["light", "dark"].map((t) => link({ theme: t }, t === "light" ? "Terang" : "Gelap", theme === t)).join("")}</span>` +
        `<span class="rb-group">${["id", "en"].map((l) => link({ lang: l }, l.toUpperCase(), (q.get("lang") || html.lang) === l)).join("")}</span>`;
      body.prepend(bar);
    }

    /* ---------- dialogs + drawer ---------- */
    document.querySelectorAll("dialog[data-open-in]").forEach((d) => { if (inList(d.dataset.openIn) && d.showModal) d.showModal(); });
    document.addEventListener("click", (e) => {
      const t = e.target.closest("[data-open-dialog], [data-close], [data-open-drawer], [data-copy], [data-reveal], [data-swatch]");
      if (!t) return;
      if (t.dataset.openDialog) { const d = document.getElementById(t.dataset.openDialog); d && d.showModal(); }
      else if (t.hasAttribute("data-open-drawer")) { const d = document.querySelector(".admin-drawer"); d && d.showModal(); }
      else if (t.hasAttribute("data-close")) { const d = t.closest("dialog"); d && d.close(); }
      else if (t.hasAttribute("data-copy")) {
        const f = t.closest(".copy-field"); if (f) f.dataset.copied = "true";
        const val = f && f.querySelector("code, .copy-value");
        if (val && navigator.clipboard) navigator.clipboard.writeText(val.textContent.trim()).catch(() => {});
        const toast = document.getElementById("toast-copied");
        if (toast) { toast.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => { toast.hidden = true; }, 2400); }
      } else if (t.hasAttribute("data-reveal")) {
        const inp = t.closest(".input-reveal").querySelector("input");
        const show = inp.type === "password";
        inp.type = show ? "text" : "password";
        t.setAttribute("aria-pressed", String(show));
      } else if (t.dataset.swatch) setAccent(t.dataset.swatch);
    });

    /* ---------- accent picker (uses accent.js) ---------- */
    function setAccent(hex) {
      if (!window.KKAccent) return;
      const a = window.KKAccent.kkAccent(hex);
      if (!a) {
        document.querySelectorAll("[data-accent-invalid]").forEach((el) => (el.hidden = false));
        return;
      }
      document.querySelectorAll("[data-accent-invalid]").forEach((el) => (el.hidden = true));
      document.querySelectorAll("[data-accent-input]").forEach((el) => { if (el.value.toLowerCase() !== a.accent) el.value = a.accent; });
      document.querySelectorAll("[data-swatch]").forEach((s) => s.setAttribute("aria-pressed", String(s.dataset.swatch.toLowerCase() === a.accent)));
      document.querySelectorAll("[data-accent-preview]").forEach((el) => window.KKAccent.applyAccent(a.accent, el));
      document.querySelectorAll("[data-ratio]").forEach((el) => { el.textContent = a.ratios[el.dataset.ratio].toFixed(2) + ":1"; });
      document.querySelectorAll("[data-warning]").forEach((el) => {
        el.hidden = !a.warnings.some((w) => w.startsWith(el.dataset.warning));
      });
      const any = document.querySelector("[data-warning-box]");
      if (any) any.hidden = a.warnings.length === 0;
      const ok = document.querySelector("[data-accent-ok]");
      if (ok) ok.hidden = a.warnings.length !== 0;
    }
    document.querySelectorAll("[data-accent-input]").forEach((el) =>
      el.addEventListener("input", () => {
        let v = el.value.trim();
        if (!v.startsWith("#")) v = "#" + v;
        if (/^#[0-9a-fA-F]{6}$/.test(v)) setAccent(v);
        else document.querySelectorAll("[data-accent-invalid]").forEach((x) => (x.hidden = v.length < 7));
      }));
    const start = document.querySelector("[data-accent-start]");
    if (start) {
      const forced = document.querySelector(`[data-accent-state~="${state}"]`);
      setAccent(forced ? forced.dataset.accentValue : start.dataset.accentStart);
    }

    /* ---------- price per coffee preview ---------- */
    const price = document.querySelector("[data-price-input]");
    const renderPrice = () => {
      const n = parseInt(String(price.value).replace(/\D/g, ""), 10) || 0;
      document.querySelectorAll("[data-price-x]").forEach((el) => { el.textContent = rupiah(n * Number(el.dataset.priceX)); });
    };
    if (price) { price.addEventListener("input", renderPrice); renderPrice(); }

    /* ---------- stacked-table labels follow the language (theme.js swaps [data-en] only) ---------- */
    const cells = document.querySelectorAll("[data-en-cell]");
    const syncCells = () => cells.forEach((td) => {
      if (td.dataset.idCell == null) td.dataset.idCell = td.dataset.label;
      td.dataset.label = html.lang === "en" ? td.dataset.enCell : td.dataset.idCell;
    });
    if (cells.length) { syncCells(); new MutationObserver(syncCells).observe(html, { attributes: true, attributeFilter: ["lang"] }); }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
