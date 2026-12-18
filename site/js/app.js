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
    document.documentElement.lang = next === "zh" ? "zh-Hans" : next;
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
    var soc = (CFG.links && CFG.links.social) || {};
    document.querySelectorAll("a[data-social]").forEach(function (a) {
      var v = soc[a.getAttribute("data-social")];
      if (v && typeof v === "object") v = v[next] || v.en;
      if (v) a.setAttribute("href", v);
    });
    try { localStorage.setItem("lih_lang", next); } catch (e) {}
    if (userAction && prev !== next) {
      try {
        // each language has its own URL (/, /ru/, /es/, /zh/) with its own SEO title and share preview
        var u = new URL(location.href);
        u.searchParams.delete("lang");
        var def = (CFG.site && CFG.site.default_language) || "en";
        history.replaceState(null, "", (next === def ? "/" : "/" + next + "/") + u.search + u.hash);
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
      if (tier) badge.src = "/assets/campaign/badge-" + tier.id.replace(/_/g, "-") + "-160.webp";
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

  /* ---------- Snow: twinkling overlay above all content (pointer-events: none) ---------- */
  (function snow() {
    var c = document.getElementById("snow");
    if (!c || !c.getContext || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    var ctx = c.getContext("2d"), flakes = [], W, H, running = true, last = 0;
    var mobile = window.matchMedia && matchMedia("(max-width: 860px)").matches;
    var dpr = 1;                                   // 1× canvas: flakes are tiny, keeps GPU/CPU cost low on any screen
    function rand(a, b) { return a + Math.random() * (b - a); }
    function make(y) {
      var sparkle = Math.random() < 0.08;                 // a few bigger glinting flakes
      return {
        x: Math.random() * W, y: y == null ? Math.random() * H : y,
        r: sparkle ? rand(1.4, 2.4) : rand(0.5, 1.6),
        vy: rand(0.25, 0.9) * (sparkle ? 0.7 : 1), sway: rand(0.2, 0.7), d: Math.random() * 6.28,
        tw: rand(1.2, 3.2), ph: Math.random() * 6.28,     // twinkle speed / phase
        a: rand(0.35, 0.85), sparkle: sparkle,
        hue: Math.random() < 0.25 ? "200,188,255" : "255,255,255"   // some lavender flakes
      };
    }
    function size() {
      W = c.clientWidth; H = c.clientHeight;
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(mobile ? 70 : 150, W * H / (mobile ? 9000 : 11000)));
      flakes = []; for (var i = 0; i < n; i++) flakes.push(make());
    }
    function frame(t) {
      if (!running) return;
      var dt = Math.min(2, last ? (t - last) / 16.7 : 1); last = t;
      var s = t / 1000;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.vy * dt; f.d += 0.012 * dt; f.x += Math.sin(f.d) * f.sway * dt;
        if (f.y > H + 6) { flakes[i] = make(-6); continue; }
        if (f.x < -6) f.x = W + 6; else if (f.x > W + 6) f.x = -6;
        var tw = 0.5 + 0.5 * Math.sin(s * f.tw + f.ph);               // 0..1 shimmer
        var alpha = f.a * (0.35 + 0.65 * tw);
        ctx.fillStyle = "rgba(" + f.hue + "," + alpha.toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.2832); ctx.fill();
        if (f.sparkle && tw > 0.72) {                                   // glint: soft glow + cross rays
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
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(size, 150); });
    size(); requestAnimationFrame(frame);
  })();

  /* ---------- Swipe dots for tier / note carousels on mobile ---------- */
  document.querySelectorAll(".tiers,.notes").forEach(function (track) {
    var items = track.children, hint = document.createElement("div");
    hint.className = "swipe-hint"; hint.setAttribute("aria-hidden", "true");
    for (var i = 0; i < items.length; i++) hint.appendChild(document.createElement("i"));
    track.parentNode.insertBefore(hint, track.nextSibling);
    function upd() {
      if (getComputedStyle(track).display !== "flex") { hint.style.display = "none"; return; }
      hint.style.display = "";
      var mid = track.scrollLeft + track.clientWidth / 2, best = 0, bd = 1e9;
      for (var j = 0; j < items.length; j++) {
        var c = items[j].offsetLeft + items[j].offsetWidth / 2, dd = Math.abs(c - mid);
        if (dd < bd) { bd = dd; best = j; }
      }
      for (var k = 0; k < hint.children.length; k++) hint.children[k].classList.toggle("is-on", k === best);
    }
    track.addEventListener("scroll", function () { requestAnimationFrame(upd); }, { passive: true });
    window.addEventListener("resize", upd); upd();
  });

  /* ---------- Mobile sticky CTA: visible once the hero button is off-screen, hidden over the footer ---------- */
  (function sticky() {
    var bar = document.getElementById("sticky-cta");
    var hero = document.querySelector('[data-utm="hero"]');
    var foot = document.querySelector(".footer");
    if (!bar || !hero || !("IntersectionObserver" in window)) return;
    var heroVisible = true, footVisible = false;
    function upd() {
      var consent = document.getElementById("consent");
      var show = !heroVisible && !footVisible && !(consent && !consent.hidden);
      bar.classList.toggle("is-visible", show);
      bar.setAttribute("aria-hidden", String(!show));
      bar.querySelectorAll("a,button").forEach(function (el) { el.tabIndex = show ? 0 : -1; });
    }
    new IntersectionObserver(function (e) { heroVisible = e[0].isIntersecting; upd(); }).observe(hero);
    if (foot) new IntersectionObserver(function (e) { footVisible = e[0].isIntersecting; upd(); }).observe(foot);
    document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[data-consent]")) setTimeout(upd, 0); });
  })();

  applyLang(lang, false);
})();
