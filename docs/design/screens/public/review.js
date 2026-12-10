/*
 * KirimKopi public screens — review helper (NOT part of the design, NOT production code).
 * Load after ../../accent.js and ../../theme.js.
 *
 * States: <body data-states="default,submitting,…"> lists the states of a file.
 *   [data-when="a b"]    shown only when one of the states a / b is active
 *   [data-unless="a b"]  hidden when one of the states a / b is active
 *   Several states can be combined: ?state=anonymous+submitting (or "," / space).
 *
 * URL params (all files): ?state=…  &theme=light|dark  &lang=id|en  &accent=%23rrggbb  &chrome=0
 *   chrome=0 hides the review bar (used for screenshots).
 * The review bar (bottom-left, dark, labelled "Pratinjau desain") switches state and accent.
 */
(function () {
  "use strict";
  const q = new URLSearchParams(location.search);
  const PRESETS = [["Kayu Manis", "#b4532a"], ["Rosella", "#8f3b4f"], ["Pandan", "#2f7a4f"], ["Biru Tinta", "#2f5d8a"], ["Ungu Talas", "#6a4bb0"], ["Gula Aren", "#e0a23a"]];
  let active = [];

  function apply(states) {
    const first = (document.body.dataset.states || "default").split(",")[0].trim();
    active = states.filter((s) => s && s !== "default");
    if (!active.length) active = [first];   /* the first listed state is the file's default */
    document.body.setAttribute("data-state", active.join(" "));
    const on = (attr) => attr.split(/[\s,]+/).some((s) => active.includes(s));
    document.querySelectorAll("[data-when]").forEach((el) => { el.hidden = !on(el.dataset.when); });
    document.querySelectorAll("[data-unless]").forEach((el) => { if (on(el.dataset.unless)) el.hidden = true; else if (!el.dataset.when) el.hidden = false; });
    document.querySelectorAll("[data-when][data-unless]").forEach((el) => { el.hidden = !on(el.dataset.when) || on(el.dataset.unless); });
    document.dispatchEvent(new CustomEvent("kk:state", { detail: active }));
    const sel = document.getElementById("rv-state");
    if (sel) sel.value = active.join("+");
  }

  function bar() {
    const all = (document.body.dataset.states || "default").split(",").map((s) => s.trim());
    const el = document.createElement("div");
    el.className = "rv-bar";
    el.setAttribute("data-theme", "dark");
    el.setAttribute("aria-label", "Design review tool (not part of the design)");
    el.innerHTML =
      '<details><summary>Pratinjau desain</summary><div class="rv-body">' +
      '<label>State <select id="rv-state">' + all.map((s) => '<option value="' + s + '">' + s + "</option>").join("") + "</select></label>" +
      '<span class="rv-sw" role="group" aria-label="Accent">' + PRESETS.map(([n, c]) => '<button type="button" title="' + n + " " + c + '" style="background:' + c + '" data-c="' + c + '"></button>').join("") + "</span>" +
      '<a href="review.html">Bingkai 375 / desktop</a><small>Alat review, bukan bagian desain. URL: ?state= &amp;theme= &amp;lang= &amp;accent=</small></div></details>';
    document.body.appendChild(el);
    const sel = el.querySelector("#rv-state");
    if (!all.includes(active.join("+"))) { const o = document.createElement("option"); o.value = o.textContent = active.join("+"); sel.appendChild(o); }
    sel.value = active.join("+");
    sel.addEventListener("change", () => { apply(sel.value.split("+")); const u = new URL(location.href); u.searchParams.set("state", sel.value); history.replaceState(null, "", u); });
    el.addEventListener("click", (e) => { const b = e.target.closest("[data-c]"); if (b && window.KKAccent) window.KKAccent.applyAccent(b.dataset.c); });
    const css = document.createElement("style");
    css.textContent =
      ".rv-bar{position:fixed;left:8px;bottom:8px;z-index:2147483600;font:500 12px/1.4 system-ui,sans-serif;color:#f6ede3;background:#000;border-radius:10px;box-shadow:0 4px 16px rgb(0 0 0/.4);max-width:calc(100% - 16px)}" +
      ".rv-bar summary{cursor:pointer;padding:6px 10px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;font-size:11px}" +
      ".rv-body{display:grid;gap:8px;padding:0 10px 10px}.rv-body select{font:inherit;color:#000;background:#fff;border-radius:6px;padding:2px 4px;max-width:14rem}" +
      ".rv-sw{display:flex;gap:4px}.rv-sw button{width:20px;height:20px;border-radius:50%;border:2px solid #fff}.rv-body a{color:#f6ede3}.rv-body small{opacity:.75;max-width:16rem}";
    document.head.appendChild(css);
  }

  function start() {
    apply((q.get("state") || "default").split(/[+,\s]+/));
    if (q.get("chrome") !== "0" && window.top === window.self) bar();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
  window.KKReview = { apply, states: () => active.slice() };
})();
