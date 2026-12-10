/*
 * KirimKopi accent algorithm — reference implementation (no dependencies, no build step).
 * --------------------------------------------------------------------------------------
 * The creator picks ONE colour (settings.accent_color, "#rrggbb"). kkAccent() derives every
 * accent token so that text stays >= 4.5:1 (WCAG 2.x AA, body text) in light AND dark mode.
 * The app ports this file to packages/shared (TypeScript) and calls applyAccent() on boot and
 * whenever /api/page returns a different accentColor. The admin colour picker calls kkAccent()
 * live to show the status and warnings (see accent-contrast.md "Guidance for the picker").
 *
 * Browser: <script src="accent.js"></script> → window.KKAccent.{kkAccent, applyAccent, contrast}
 * Node:    const { kkAccent } = require("./accent.js")
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.KKAccent = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const WHITE = "#ffffff";
  const ESPRESSO = "#1c120c";
  const MIN_TEXT = 4.5;
  /* Page surfaces per mode — must match tokens.css. The accent soft tints are added per accent. */
  const SURFACES = {
    light: { bg: "#fbf5ee", surface: "#ffffff", raised: "#ffffff", sunken: "#f4eadf" },
    dark: { bg: "#16100c", surface: "#201812", raised: "#2a2018", sunken: "#120d0a" },
  };
  const SOFT = 0.12, SOFT_STRONG = 0.22;   /* = color-mix(in oklab, accent N%, surface) */
  const HOVER_STEP = 0.06;                 /* OKLCH lightness step for hover */

  /* ---------- colour maths (sRGB <-> linear <-> OKLab/OKLCH, WCAG luminance) ---------- */
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  function hexToRgb(h) {
    h = h.replace("#", "");
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  }
  const rgbToHex = (rgb) => "#" + rgb.map((v) => Math.round(clamp01(v) * 255).toString(16).padStart(2, "0")).join("");
  const toLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const fromLin = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.sign(c) * Math.abs(c) ** (1 / 2.4) - 0.055);
  function luminance(hex) {
    const [r, g, b] = hexToRgb(hex).map(toLin);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function contrast(a, b) {
    const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  }
  function hexToOklab(hex) {
    const [r, g, b] = hexToRgb(hex).map(toLin);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
  }
  function oklabToHex([L, A, B]) {
    const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
    const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
    const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
    return rgbToHex([
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ].map(fromLin));
  }
  const lightness = (hex) => hexToOklab(hex)[0];
  /** color-mix(in oklab, a pct, b) */
  function mix(a, pct, b) {
    const x = hexToOklab(a), y = hexToOklab(b);
    return oklabToHex(x.map((v, i) => v * pct + y[i] * (1 - pct)));
  }
  /** Shift OKLCH lightness by delta, keeping chroma and hue (gamut-clipped to sRGB). */
  function shiftL(hex, delta) {
    const [L, A, B] = hexToOklab(hex);
    return oklabToHex([clamp01(L + delta), A, B]);
  }
  /** Step lightness (dir -1 darker / +1 lighter) until ok(hex). Always terminates: black/white pass. */
  function adjust(hex, dir, ok) {
    let out = hex, L = lightness(hex), guard = 0;
    const [, A, B] = hexToOklab(hex);
    while (!ok(out) && guard++ < 120) { L = clamp01(L + dir * 0.01); out = oklabToHex([L, A, B]); }
    if (!ok(out)) out = dir < 0 ? "#000000" : WHITE;   /* hard stop, never reached in tests */
    return out;
  }

  /** Every background accent-ink may sit on in a mode, including the accent tints. */
  function inkSurfaces(accent, mode) {
    const s = SURFACES[mode];
    return {
      ...s,
      soft: mix(accent, SOFT, s.surface),
      softStrong: mix(accent, SOFT_STRONG, s.surface),
    };
  }
  const minContrast = (hex, surfaces) => Math.min(...Object.values(surfaces).map((s) => contrast(hex, s)));

  /**
   * kkAccent("#rrggbb") → {
   *   accent, fill, on, hover, ink: {light, dark}, status: "ok" | "adjusted",
   *   warnings: string[], ratios: {...}
   * }   (returns null for invalid input — the API rejects it with 400 anyway)
   *
   *  1. on   = white if white text on the accent is >= 4.5:1, else espresso if that is >= 4.5:1.
   *  2. fill = accent. If neither text colour reaches 4.5:1 (mid-tones like #777777, #e0622a),
   *            darken the fill in OKLCH until white reaches 4.5:1 → status "adjusted".
   *  3. hover moves the fill AWAY from its text colour (darker under white, lighter under espresso),
   *            so hover contrast is always >= the resting contrast.
   *  4. ink (accent as text/icon/border/focus/progress) per mode: darken (light) or lighten (dark)
   *            until >= 4.5:1 against bg, surface, raised, sunken AND the two accent soft tints.
   */
  function kkAccent(input) {
    if (typeof input !== "string" || !/^#[0-9a-fA-F]{6}$/.test(input)) return null;
    const accent = input.toLowerCase();
    const warnings = [];
    let fill = accent, on, status = "ok";
    if (contrast(fill, WHITE) >= MIN_TEXT) on = WHITE;
    else if (contrast(fill, ESPRESSO) >= MIN_TEXT) on = ESPRESSO;
    else {
      status = "adjusted";
      on = WHITE;
      fill = adjust(fill, -1, (x) => contrast(x, WHITE) >= MIN_TEXT);
      warnings.push("fill_adjusted");
    }
    let hover = shiftL(fill, on === WHITE ? -HOVER_STEP : +HOVER_STEP);
    if (contrast(hover, on) < contrast(fill, on)) hover = fill;   /* gamut edge guard */

    const surf = { light: inkSurfaces(accent, "light"), dark: inkSurfaces(accent, "dark") };
    const ink = {
      light: adjust(accent, -1, (x) => minContrast(x, surf.light) >= MIN_TEXT),
      dark: adjust(accent, +1, (x) => minContrast(x, surf.dark) >= MIN_TEXT),
    };
    /* Informational warnings for the admin picker (never block saving). */
    for (const mode of ["light", "dark"]) {
      if (Math.abs(lightness(ink[mode]) - lightness(accent)) > 0.2) warnings.push("ink_shifted_" + mode);
      if (contrast(fill, SURFACES[mode].bg) < 1.5) warnings.push("low_presence_" + mode);
    }
    const r2 = (n) => Math.round(n * 100) / 100;
    return {
      accent, fill, on, hover, ink, status, warnings,
      ratios: {
        onFill: r2(contrast(fill, on)),
        onHover: r2(contrast(hover, on)),
        inkLight: r2(minContrast(ink.light, surf.light)),
        inkDark: r2(minContrast(ink.dark, surf.dark)),
        fillVsBgLight: r2(contrast(fill, SURFACES.light.bg)),
        fillVsBgDark: r2(contrast(fill, SURFACES.dark.bg)),
      },
      tints: {
        light: { soft: surf.light.soft, softStrong: surf.light.softStrong },
        dark: { soft: surf.dark.soft, softStrong: surf.dark.softStrong },
      },
    };
  }

  /** Write the computed tokens inline (default: on <html>). Returns the kkAccent() result. */
  function applyAccent(hex, el) {
    const a = kkAccent(hex);
    if (!a) return null;
    el = el || document.documentElement;
    const set = (k, v) => el.style.setProperty(k, v);
    set("--kk-accent", a.accent);
    set("--kk-accent-fill-computed", a.fill);
    set("--kk-accent-on-computed", a.on);
    set("--kk-accent-hover-computed", a.hover);
    set("--kk-accent-ink-light", a.ink.light);
    set("--kk-accent-ink-dark", a.ink.dark);
    el.setAttribute("data-kk-accent", a.status);
    return a;
  }

  return { kkAccent, applyAccent, contrast, mix, luminance, SURFACES, WHITE, ESPRESSO, MIN_TEXT };
});
