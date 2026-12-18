/*!
 * Let It Hash — page logic. Ported 1:1 from the original the original campaign site script.
 * Changes vs the original:
 *  - CONFIG comes from config/site.config.json (window.LIH_CONFIG), texts from site/i18n/*.json (window.LIH_I18N)
 *  - analytics moved to analytics.js (GTM/dataLayer); UTM tagging of .reg links happens there too
 *  - additions: language-aware T&C and social links, consent-aware mobile CTA, analytics hooks, snow overlay
 */
(function () {
"use strict";
var C = window.LIH_CONFIG || {};
var I18N = window.LIH_I18N || { en: {} };
var track = function (e, p) { if (window.LIH && window.LIH.track) window.LIH.track(e, p || {}); };

/* ===================== CONFIG ===================== */
var CONFIG = {
  regUrl: C.links.registration.split("?")[0],
  promo: C.campaign.promo_code,
  start: Date.parse(C.campaign.start),
  end: Date.parse(C.campaign.join_deadline)
};

var LANGS = { en: "en", ru: "ru", es: "es", zh: "zh-Hans" };
var TIERS = C.campaign.tiers.map(function (t, i) { return { n: i + 1, min: t.min, prize: t.prize, w: t.winners }; });
var lang = window.LIH_LANG || "en";
// RU typesetting rule: no hanging 1–2 letter words — glue them to the next word
var glue = function (s) { return lang === "ru" ? s.replace(/(^|[\s(«—])([А-Яа-яЁёA-Za-z]{1,2})\s/g, "$1$2\u00a0").replace(/ — /g, "\u00a0— ") : s; };
var t = function (k, v) {
  v = v || {};
  var s = (I18N[lang] && I18N[lang][k] != null) ? I18N[lang][k] : (I18N.en[k] != null ? I18N.en[k] : k);
  return glue(String(s).replace(/\{(\w+)\}/g, function (_, x) { return v[x]; }));
};
var fmt = function (n) { return lang === "ru" ? n.toLocaleString("ru-RU") : lang === "es" ? n.toLocaleString("es-ES") : n.toLocaleString("en-US"); };

/* ===================== LANGUAGE ===================== */
function applyLang(l, userAction) {
  var prev = lang;
  lang = I18N[l] ? l : "en";
  window.LIH_LANG = lang;
  document.documentElement.lang = LANGS[lang];
  document.querySelectorAll("[data-i18n]").forEach(function (el) { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-html]").forEach(function (el) { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll("[data-promo]").forEach(function (el) { el.textContent = CONFIG.promo; });
  document.querySelectorAll(".seg button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.lang === lang); });
  try { localStorage.setItem("lih_lang", lang); } catch (e) {}
  // additions: T&C + social links follow the language
  var termsUrl = (C.terms && C.terms.urls && C.terms.urls[lang]) || "/terms/";
  document.querySelectorAll("a[data-terms]").forEach(function (a) {
    a.href = termsUrl;
    if (/^https?:/.test(termsUrl)) { a.target = "_blank"; a.rel = "noopener"; } else { a.removeAttribute("target"); }
  });
  var soc = (C.links && C.links.social) || {};
  document.querySelectorAll("a[data-social]").forEach(function (a) {
    var v = soc[a.dataset.social];
    if (v && typeof v === "object") v = v[lang] || v.en;
    if (v) a.href = v;
  });
  document.documentElement.classList.remove("i18n-pending");
  if (userAction && prev !== lang) {
    try { var u = new URL(location.href); u.searchParams.set("lang", lang); history.replaceState(null, "", u.pathname + u.search + u.hash); } catch (e) {}
    track("language_select", { language_from: prev, language_to: lang });
  }
  tick(); calc();
}
document.querySelectorAll(".seg button").forEach(function (b) { b.addEventListener("click", function () { applyLang(b.dataset.lang, true); }); });

/* ===================== COUNTDOWN ===================== */
var pad = function (n) { return String(n).padStart(2, "0"); };
function tick() {
  var now = Date.now(), target, key;
  if (now < CONFIG.start) { target = CONFIG.start; key = "cd.before"; }
  else if (now <= CONFIG.end) { target = CONFIG.end; key = "cd.during"; }
  else { target = now; key = "cd.after"; }
  var d = Math.max(0, target - now);
  document.querySelector("[data-cd-title]").textContent = t(key);
  document.querySelector('[data-cd="d"]').textContent = pad(Math.floor(d / 864e5));
  document.querySelector('[data-cd="h"]').textContent = pad(Math.floor(d / 36e5) % 24);
  document.querySelector('[data-cd="m"]').textContent = pad(Math.floor(d / 6e4) % 60);
  document.querySelector('[data-cd="s"]').textContent = pad(Math.floor(d / 1e3) % 60);
}
setInterval(tick, 1000);

/* ===================== TIER CALCULATOR ===================== */
var th = document.getElementById("th"), thr = document.getElementById("thr"), calcTimer = null;
function calc(userMethod) {
  var v = Math.max(0, Math.round(+th.value || 0));
  var tier = null;
  for (var i = TIERS.length - 1; i >= 0; i--) if (v >= TIERS[i].min) { tier = TIERS[i]; break; }
  var $ = function (id) { return document.getElementById(id); };
  if (userMethod) {
    clearTimeout(calcTimer);
    calcTimer = setTimeout(function () {
      track("tier_calculator", { hashrate_ths: v, tier: tier ? "tier" + tier.n : "below_threshold", method: userMethod });
    }, 800);
  }
  if (!tier) {
    $("outTier").textContent = t("calc.none"); $("outPrize").textContent = t("calc.noneP");
    $("outDesc").textContent = t("calc.noneD"); $("outNext").textContent = t("calc.toFirst", { x: fmt(TIERS[0].min - v) });
    return;
  }
  $("outTier").textContent = t("calc.tier", { n: tier.n });
  $("outPrize").textContent = tier.prize;
  $("outDesc").textContent = t("calc.desc", { w: tier.w });
  var next = TIERS[tier.n];
  $("outNext").textContent = next ? t("calc.toNext", { x: fmt(next.min - v), n: next.n, p: next.prize }) : t("calc.max");
}
th.addEventListener("input", function () { thr.value = Math.min(3000, +th.value || 0); calc("input"); });
thr.addEventListener("input", function () { th.value = thr.value; calc("slider"); });
document.querySelectorAll(".chip").forEach(function (b) { b.addEventListener("click", function () { th.value = thr.value = b.dataset.v; calc("example"); }); });

/* ===================== COPY PROMO ===================== */
var toast = document.getElementById("toast");
document.querySelectorAll("[data-copy]").forEach(function (b) {
  b.addEventListener("click", function () {
    var done = function () {
      toast.textContent = t("promo.copied") + ": " + CONFIG.promo;
      toast.classList.add("show"); clearTimeout(toast._t); toast._t = setTimeout(function () { toast.classList.remove("show"); }, 1800);
    };
    var fallback = function () {
      var ta = document.createElement("textarea"); ta.value = CONFIG.promo; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      ta.remove(); done();
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(CONFIG.promo).then(done, fallback); else fallback();
    track("promo_code_copy", { click_location: b.dataset.copyLocation || "page" });
  });
});

/* ===================== TIMELINE STATE ===================== */
(function () {
  var items = [].slice.call(document.querySelectorAll(".tl-item")), now = Date.now(), last = -1;
  items.forEach(function (it, i) { if (Date.parse(it.dataset.date) <= now) { it.classList.add("done"); last = i; } });
  if (now >= CONFIG.start && items[last + 1]) items[last + 1].classList.add("now");
})();

/* ===================== FAQ (analytics) ===================== */
document.querySelectorAll("#faq details").forEach(function (d, i) {
  d.addEventListener("toggle", function () { if (d.open) track("faq_open", { faq_id: "q" + (i + 1) }); });
});

/* ===================== MOBILE STICKY CTA ===================== */
var mcta = document.getElementById("mcta"), heroCta = document.querySelector(".hero-ctas"), consentBox = document.getElementById("consent");
var mctaTicking = false;
function updateMcta() {
  mctaTicking = false;
  var consentOpen = consentBox && !consentBox.hidden;
  mcta.classList.toggle("show", !consentOpen && heroCta.getBoundingClientRect().bottom < 0 && (innerHeight + scrollY) < document.body.scrollHeight - 200);
}
addEventListener("scroll", function () { if (!mctaTicking) { mctaTicking = true; requestAnimationFrame(updateMcta); } }, { passive: true });
document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[data-consent]")) setTimeout(updateMcta, 0); });

/* ===================== SNOW (addition): twinkling flakes above everything, never blocks clicks ===================== */
(function snow() {
  var c = document.getElementById("snow");
  if (!c || !c.getContext || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
  var ctx = c.getContext("2d"), flakes = [], W, H, running = true, last = 0;
  var mobile = window.matchMedia && matchMedia("(max-width: 860px)").matches;
  function rand(a, b) { return a + Math.random() * (b - a); }
  function make(y) {
    var sparkle = Math.random() < 0.08;
    return {
      x: Math.random() * W, y: y == null ? Math.random() * H : y,
      r: sparkle ? rand(1.4, 2.4) : rand(0.5, 1.6),
      vy: rand(0.25, 0.9) * (sparkle ? 0.7 : 1), sway: rand(0.2, 0.7), d: Math.random() * 6.28,
      tw: rand(1.2, 3.2), ph: Math.random() * 6.28, a: rand(0.35, 0.85), sparkle: sparkle,
      hue: Math.random() < 0.25 ? "201,170,255" : "255,255,255"
    };
  }
  function size() {
    W = c.clientWidth; H = c.clientHeight;
    c.width = W; c.height = H;                       // 1× resolution: flakes are tiny, keeps GPU/CPU cost low
    var n = Math.round(Math.min(mobile ? 60 : 130, W * H / (mobile ? 9000 : 11000)));
    flakes = []; for (var i = 0; i < n; i++) flakes.push(make());
  }
  function frame(ts) {
    if (!running) return;
    var dt = Math.min(2, last ? (ts - last) / 16.7 : 1); last = ts;
    var s = ts / 1000;
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.vy * dt; f.d += 0.012 * dt; f.x += Math.sin(f.d) * f.sway * dt;
      if (f.y > H + 6) { flakes[i] = make(-6); continue; }
      if (f.x < -6) f.x = W + 6; else if (f.x > W + 6) f.x = -6;
      var tw = 0.5 + 0.5 * Math.sin(s * f.tw + f.ph);
      ctx.fillStyle = "rgba(" + f.hue + "," + (f.a * (0.35 + 0.65 * tw)).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.2832); ctx.fill();
      if (f.sparkle && tw > 0.72) {
        var k = (tw - 0.72) / 0.28, L = f.r * (3 + 4 * k);
        ctx.fillStyle = "rgba(" + f.hue + "," + (0.18 * k).toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 3.2, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255," + (0.75 * k).toFixed(3) + ")"; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(f.x - L, f.y); ctx.lineTo(f.x + L, f.y); ctx.moveTo(f.x, f.y - L); ctx.lineTo(f.x, f.y + L); ctx.stroke();
      }
    }
    requestAnimationFrame(frame);
  }
  document.addEventListener("visibilitychange", function () { running = !document.hidden; last = 0; if (running) requestAnimationFrame(frame); });
  var rt; addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(size, 150); });
  // start after first paint so the animation never delays loading
  var start = function () { size(); requestAnimationFrame(frame); };
  if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 1200 }); else setTimeout(start, 300);
})();

/* ===================== INIT ===================== */
applyLang(lang, false);
})();
