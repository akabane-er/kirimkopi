/*
 * KirimKopi theme.js — tiny, optional preview helper (no build step, no dependencies).
 * Toggles light/dark and the document language for the static design files.
 * The app implements the same behaviour in React; this is not production code.
 *
 * Markup hooks
 *   <button data-kk-theme-toggle>              flips light <-> dark (from the resolved current mode)
 *   <button data-kk-theme-set="system|light|dark">  explicit choice; aria-pressed is kept in sync
 *   <button data-kk-lang="id|en">               sets <html lang>; aria-pressed is kept in sync
 *   <span data-en="English copy">Teks Indonesia</span>   copy swapped on language change
 *   <input data-en-placeholder="…" placeholder="…">      placeholder swapped too
 *
 * URL params (handy for screenshots): ?theme=light|dark|system  &lang=id|en  &accent=%23rrggbb
 * Storage: localStorage "kk_theme" (light|dark; absent = system) and "kk_lang".
 * If accent.js is loaded first, ?accent= is applied through KKAccent.applyAccent().
 */
(function () {
  "use strict";
  const html = document.documentElement;
  const q = new URLSearchParams(location.search);
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
  };
  const mql = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : { matches: false, addEventListener() {} };

  /* ---------- theme ---------- */
  const resolved = () => html.getAttribute("data-theme") || (mql.matches ? "dark" : "light");
  function setTheme(choice, persist) {
    if (choice === "light" || choice === "dark") html.setAttribute("data-theme", choice);
    else { html.removeAttribute("data-theme"); choice = "system"; }
    if (persist) store.set("kk_theme", choice === "system" ? null : choice);
    sync();
  }

  /* ---------- language ---------- */
  function setLang(lang, persist) {
    lang = lang === "en" ? "en" : "id";
    html.lang = lang;
    if (persist) store.set("kk_lang", lang);
    document.querySelectorAll("[data-en]").forEach((el) => {
      if (el.dataset.id == null) el.dataset.id = el.innerHTML;          /* remember the Indonesian copy */
      el.innerHTML = lang === "en" ? el.dataset.en : el.dataset.id;
    });
    document.querySelectorAll("[data-en-placeholder]").forEach((el) => {
      if (el.dataset.idPlaceholder == null) el.dataset.idPlaceholder = el.getAttribute("placeholder") || "";
      el.setAttribute("placeholder", lang === "en" ? el.dataset.enPlaceholder : el.dataset.idPlaceholder);
    });
    document.querySelectorAll("[data-en-label]").forEach((el) => {
      if (el.dataset.idLabel == null) el.dataset.idLabel = el.getAttribute("aria-label") || "";
      el.setAttribute("aria-label", lang === "en" ? el.dataset.enLabel : el.dataset.idLabel);
    });
    sync();
  }

  function sync() {
    const choice = html.getAttribute("data-theme") || "system";
    document.querySelectorAll("[data-kk-theme-set]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.kkThemeSet === choice)));
    document.querySelectorAll("[data-kk-theme-toggle]").forEach((b) => b.setAttribute("aria-pressed", String(resolved() === "dark")));
    document.querySelectorAll("[data-kk-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.kkLang === html.lang)));
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-kk-theme-toggle], [data-kk-theme-set], [data-kk-lang]");
    if (!t) return;
    if (t.hasAttribute("data-kk-theme-toggle")) setTheme(resolved() === "dark" ? "light" : "dark", true);
    else if (t.dataset.kkThemeSet) setTheme(t.dataset.kkThemeSet, true);
    else setLang(t.dataset.kkLang, true);
  });
  mql.addEventListener && mql.addEventListener("change", sync);

  /* ---------- boot ---------- */
  const start = () => {
    setTheme(q.get("theme") || store.get("kk_theme") || "system", false);
    setLang(q.get("lang") || store.get("kk_lang") || html.lang || "id", false);
    const accent = q.get("accent");
    if (accent && window.KKAccent) window.KKAccent.applyAccent(accent);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();

  window.KKTheme = { setTheme, setLang, resolved };
})();
