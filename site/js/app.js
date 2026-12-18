/*! Let It Hash — page behaviour: languages, countdown, promo copy, tier calculator, menu, snow. */
(function () {
  "use strict";
  var CFG = window.LIH_CONFIG || {};
  var I18N = window.LIH_I18N || {};
  var LANGS = (CFG.site && CFG.site.languages) || ["en"];
  var track = function (e, p) { window.LIH && window.LIH.track && window.LIH.track(e, p || {}); };
  var lang = window.LIH_LANG || "en";

  function t(key) { return (I18N[lang] && I18N[lang][key]) || (I18N.en && I18N.en[key]) || ""; }

  /* ---------- Language ---------- */
  function applyLang(next, userAction) {
    if (LANGS.indexOf(next) === -1) next = "en";
    var prev = lang;
    lang = window.LIH_LANG = next;
    document.documentElement.lang = next === "zh" ? "zh-CN" : next;
    var nodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) {
      var v = t(nodes[i].getAttribute("data-i18n"));
      if (v) nodes[i].textContent = v;
    }
    document.title = t("meta.title");
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute("content", t("meta.description"));
    document.querySelectorAll(".lang__btn").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === next));
    });
    var termsUrl = (CFG.terms && CFG.terms.urls && CFG.terms.urls[next]) || "/terms/";
    document.querySelectorAll("a[data-terms]").forEach(function (a) {
      a.setAttribute("href", termsUrl);
      if (/^https?:/.test(termsUrl)) { a.target = "_blank"; a.rel = "noopener"; } else { a.removeAttribute("target"); }
    });
    try { localStorage.setItem("lih_lang", next); } catch (e) {}
    if (userAction) {
      try {
        var u = new URL(location.href);
        u.searchParams.set("lang", next);
        history.replaceState(null, "", u.pathname + u.search + u.hash);
      } catch (e) {}
      track("language_select", { language_from: prev, language_to: next });
    }
    document.querySelectorAll("[data-tape]").forEach(function (tr) {
      var txt = t(tr.getAttribute("data-tape")), html = "";
      for (var j = 0; j < 12; j++) html += "<span>" + txt.replace(/[<>&]/g, "") + "</span>";
      tr.innerHTML = html;
    });
    updateCalc(false);
    tick();
    document.documentElement.classList.remove("i18n-pending");
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-lang]");
    if (b) applyLang(b.getAttribute("data-lang"), true);
  });

  /* ---------- Countdown ---------- */
  var cd = document.getElementById("countdown");
  var deadline = cd ? Date.parse(cd.getAttribute("data-deadline")) : NaN;
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function tick() {
    if (!cd || isNaN(deadline)) return;
    var ms = deadline - Date.now();
    var grid = cd.querySelector(".countdown__grid"), closed = cd.querySelector(".countdown__closed"), label = cd.querySelector(".countdown__label");
    if (ms <= 0) { grid.hidden = true; label.hidden = true; closed.hidden = false; return false; }
    var s = Math.floor(ms / 1000);
    var vals = { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
    for (var k in vals) { var el = cd.querySelector('[data-unit="' + k + '"]'); if (el) el.textContent = pad(vals[k]); }
    return true;
  }
  if (tick() !== false) var timer = setInterval(function () { if (tick() === false) clearInterval(timer); }, 1000);

  /* ---------- Promo code copy ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy") ? res() : rej(); } catch (e) { rej(e); }
      document.body.removeChild(ta);
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-copy]");
    if (!b) return;
    copyText(b.getAttribute("data-copy")).then(function () {
      var span = b.querySelector("[data-i18n]");
      b.classList.add("is-copied");
      if (span) span.textContent = t("hero.copied");
      setTimeout(function () { b.classList.remove("is-copied"); if (span) span.textContent = t("hero.copy"); }, 1800);
    }).catch(function () {});
    track("promo_code_copy", { click_location: b.getAttribute("data-location") || "page" });
  });

  /* ---------- Tier calculator ---------- */
  var range = document.getElementById("hashrate");
  var out = document.getElementById("hashrate-out");
  var res = document.getElementById("calc-result");
  var tiers = (CFG.campaign && CFG.campaign.tiers) || [];
  var calcTimer = null;
  function tierFor(v) {
    for (var i = tiers.length - 1; i >= 0; i--) if (v >= tiers[i].min) return tiers[i];
    return null;
  }
  function updateCalc(userAction, method) {
    if (!range) return;
    var v = parseInt(range.value, 10) || 0;
    var max = parseInt(range.max, 10);
    out.textContent = v >= max ? max.toLocaleString("en-US") + "+" : v.toLocaleString("en-US");
    range.style.setProperty("--p", (v / max * 100) + "%");
    var tier = tierFor(v);
    res.classList.toggle("is-below", !tier);
    document.getElementById("calc-tier").textContent = tier ? t("tier." + tier.id) : t("calc.below");
    document.getElementById("calc-prize").textContent = tier ? t("prize." + tier.id) : "";
    var badge = document.getElementById("calc-badge");
    if (badge) {
      badge.hidden = !tier;
      if (tier) badge.src = "/assets/campaign/badge-" + tier.id.replace(/_/g, "-") + ".webp";
    }
    document.querySelectorAll(".tier").forEach(function (el) { el.classList.toggle("is-active", !!tier && el.getAttribute("data-tier") === tier.id); });
    document.querySelectorAll(".chip").forEach(function (c) { c.classList.toggle("is-active", parseInt(c.getAttribute("data-hashrate"), 10) === v); });
    if (userAction) {
      clearTimeout(calcTimer);
      calcTimer = setTimeout(function () {
        track("tier_calculator", { hashrate_ths: v, tier: tier ? tier.id : "below_minimum", method: method || "slider" });
      }, 800);
    }
  }
  if (range) {
    range.addEventListener("input", function () { updateCalc(true, "slider"); });
    document.querySelectorAll(".chip[data-hashrate]").forEach(function (c) {
      c.addEventListener("click", function () { range.value = c.getAttribute("data-hashrate"); updateCalc(true, "example"); });
    });
  }

  /* ---------- FAQ ---------- */
  document.querySelectorAll("details[data-faq]").forEach(function (d) {
    d.addEventListener("toggle", function () { if (d.open) track("faq_open", { faq_id: d.getAttribute("data-faq") }); });
  });

  /* ---------- Mobile menu ---------- */
  var burger = document.querySelector(".burger"), nav = document.getElementById("nav");
  if (burger && nav) {
    burger.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      burger.setAttribute("aria-expanded", String(open));
    });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) { nav.classList.remove("is-open"); burger.setAttribute("aria-expanded", "false"); } });
  }

  /* ---------- Missing optional images: hide instead of showing a broken icon ---------- */
  document.querySelectorAll("img[data-optional]").forEach(function (img) {
    function hide() { img.style.display = "none"; }
    if (img.complete && img.naturalWidth === 0) hide(); else img.addEventListener("error", hide);
  });
  document.querySelectorAll('img[data-fallback="logo"]').forEach(function (img) {
    function swap() { var s = document.createElement("span"); s.className = "logo-text"; s.textContent = "EMCD"; img.replaceWith(s); }
    if (img.complete && img.naturalWidth === 0) swap(); else img.addEventListener("error", swap);
  });

  /* ---------- Snow ---------- */
  (function snow() {
    var c = document.getElementById("snow");
    if (!c || !c.getContext || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    var ctx = c.getContext("2d"), flakes = [], W, H, dpr = Math.min(window.devicePixelRatio || 1, 2), running = true;
    function size() {
      W = c.clientWidth; H = c.clientHeight; c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(120, W * H / 14000));
      flakes = [];
      for (var i = 0; i < n; i++) flakes.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.8 + .4, s: Math.random() * .6 + .25, d: Math.random() * Math.PI * 2 });
    }
    function frame() {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "rgba(255,255,255,.8)";
      ctx.beginPath();
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.s; f.d += .01; f.x += Math.sin(f.d) * .3;
        if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
        ctx.moveTo(f.x, f.y); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      }
      ctx.fill();
      requestAnimationFrame(frame);
    }
    document.addEventListener("visibilitychange", function () { running = !document.hidden; if (running) requestAnimationFrame(frame); });
    window.addEventListener("resize", size);
    size(); requestAnimationFrame(frame);
  })();

  applyLang(lang, false);
})();
