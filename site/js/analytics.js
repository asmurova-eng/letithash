/*!
 * Let It Hash — analytics layer.
 * All tracking goes through window.dataLayer (Google Tag Manager). This file never talks to GA4 directly,
 * so every event is sent exactly once and GTM decides where it goes.
 *
 * Events (all carry campaign_id + page_language):
 *   cta_click         cta_id, cta_text, cta_location, link_url
 *   outbound_click    link_url, link_domain, outbound_type (emcd_registration | emcd | social | external), social_network
 *   terms_click       click_location, terms_language
 *   language_select   language_from, language_to
 *   promo_code_copy   click_location
 *   tier_calculator   hashrate_ths, tier
 *   faq_open          faq_id
 *   nav_click         nav_target
 *   section_view      section_id   (once per section per page view — engagement)
 *
 * NB: cta_click is a click on a button, NOT a mining activation or campaign participation.
 *     Real participation (promo activation, hashrate) is measured in EMCD product analytics.
 */
(function () {
  "use strict";
  var CFG = window.LIH_CONFIG || {};
  var A = CFG.analytics || {};
  var dl = (window.dataLayer = window.dataLayer || []);
  var SS_KEY = "lih_attribution";
  var lastFire = typeof WeakMap === "function" ? new WeakMap() : null;

  function lang() { return window.LIH_LANG || (CFG.site && CFG.site.default_language) || "en"; }

  function track(event, params) {
    var payload = { event: event, campaign_id: CFG.campaign && CFG.campaign.id, page_language: lang() };
    for (var k in params) if (Object.prototype.hasOwnProperty.call(params, k)) payload[k] = params[k];
    dl.push(payload);
    if (A.debug && window.console) console.info("[LIH analytics]", payload);
  }

  // Guard against double-firing from the same element (double clicks, touch + click).
  function recentlyFired(el) {
    if (!lastFire) return false;
    var now = Date.now(), t = lastFire.get(el);
    lastFire.set(el, now);
    return t && now - t < 500;
  }

  /* ---------- Attribution: capture landing params, pass them on to emcd.io ---------- */
  function readLandingParams() {
    var out = {}, found = false;
    try {
      var sp = new URLSearchParams(window.location.search);
      (A.passthrough_params || []).forEach(function (p) {
        var v = sp.get(p);
        if (v) { out[p] = v.slice(0, 200); found = true; }
      });
    } catch (e) {}
    return found ? out : null;
  }

  function getAttribution() {
    var landed = readLandingParams();
    try {
      if (landed) sessionStorage.setItem(SS_KEY, JSON.stringify(landed));
      else landed = JSON.parse(sessionStorage.getItem(SS_KEY) || "null");
    } catch (e) {}
    return landed;
  }

  var attribution = getAttribution();

  function shouldDecorate(url) {
    var host = url.hostname.replace(/^www\./, "");
    return (A.decorate_domains || []).some(function (d) { return host === d || host.slice(-(d.length + 1)) === "." + d; });
  }

  /*
   * Every link to emcd.io gets UTM tags:
   *   utm_source / utm_medium / utm_campaign / utm_term — where the visitor originally came from
   *       (their own UTM tags on arrival; if none — defaults from config: letithash.com / referral / let_it_hash)
   *   utm_content — WHICH BUTTON was clicked (data-cta id, e.g. hero_start_mining).
   *       If the visitor arrived with their own utm_content (e.g. an ad creative), it is kept: "<theirs>__<button>".
   *   Click IDs (gclid, fbclid, yclid) and utm_id are passed through unchanged. promo=LETITHASH is never touched.
   */
  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term"];
  function ctaIdFor(a) {
    return a.getAttribute("data-cta") || slug(sectionOf(a) + "_" + (a.textContent || "").trim());
  }
  function decorate(a) {
    var url;
    try { url = new URL(a.getAttribute("href"), window.location.href); } catch (e) { return; }
    if (!/^https?:$/.test(url.protocol) || !shouldDecorate(url)) return;
    var p = attribution || {}, d = A.utm_defaults || {};
    var hasOwn = !!p.utm_source;
    UTM_KEYS.forEach(function (k) {
      var v = hasOwn ? p[k] : d[k];
      if (v) url.searchParams.set(k, v); else url.searchParams.delete(k);
    });
    var cta = ctaIdFor(a);
    url.searchParams.set("utm_content", p.utm_content ? p.utm_content + "__" + cta : cta);
    (A.passthrough_params || []).forEach(function (k) {
      if (UTM_KEYS.indexOf(k) === -1 && k !== "utm_content" && p[k]) url.searchParams.set(k, p[k]);
    });
    a.setAttribute("href", url.toString());
  }

  function decorateAll() {
    var links = document.querySelectorAll("a[href]");
    for (var i = 0; i < links.length; i++) decorate(links[i]);
  }

  /* ---------- Classification helpers ---------- */
  function slug(s) {
    return String(s || "").toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_|_$/g, "").slice(0, 40);
  }
  function sectionOf(el) {
    var s = el.closest("[data-section]");
    if (s) return s.getAttribute("data-section");
    s = el.closest("section[id],header,footer");
    return s ? (s.id || s.tagName.toLowerCase()) : "page";
  }
  function isTermsLink(a, url) {
    if (a.hasAttribute("data-terms")) return true;
    var urls = (CFG.terms && CFG.terms.urls) || {};
    for (var l in urls) if (urls[l] && url.href.indexOf(new URL(urls[l], location.href).href) === 0) return true;
    return /\/terms(\/|$)/.test(url.pathname) && url.host === location.host;
  }
  function registrationLike(url) {
    return shouldDecorate(url) && /registration|signup|sign-up|auth/i.test(url.pathname);
  }

  /* ---------- Click delegation ---------- */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || recentlyFired(a)) return;
    var url;
    try { url = new URL(a.getAttribute("href"), location.href); } catch (err) { return; }
    var loc = sectionOf(a);
    var text = (a.textContent || "").trim().slice(0, 80);

    if (a.hasAttribute("data-terms-lang")) {
      track("language_select", { language_from: lang(), language_to: a.getAttribute("data-terms-lang"), click_location: "terms" });
      return;
    }

    if (url.host === location.host && url.hash && url.pathname === location.pathname) {
      track("nav_click", { nav_target: url.hash.slice(1), click_location: loc });
      return;
    }

    if (shouldDecorate(url)) { decorate(a); url = new URL(a.getAttribute("href"), location.href); }

    if (a.hasAttribute("data-cta") || registrationLike(url)) {
      track("cta_click", {
        cta_id: a.getAttribute("data-cta") || slug(loc + "_" + text),
        cta_text: text,
        cta_location: loc,
        link_url: url.href
      });
    }

    if (isTermsLink(a, url)) {
      track("terms_click", { click_location: a.getAttribute("data-terms") || loc, terms_language: lang(), link_url: url.href });
    }

    if (url.host && url.host !== location.host && /^https?:$/.test(url.protocol)) {
      track("outbound_click", {
        link_url: url.href,
        link_domain: url.hostname,
        outbound_type: a.hasAttribute("data-social") ? "social" : (registrationLike(url) ? "emcd_registration" : (shouldDecorate(url) ? "emcd" : "external")),
        social_network: a.getAttribute("data-social") || undefined,
        click_location: loc
      });
    }
  }, true);

  /* ---------- Engagement: sections seen ---------- */
  function observeSections() {
    if (!("IntersectionObserver" in window)) return;
    var seen = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var id = en.target.getAttribute("data-section");
        if (en.isIntersecting && !seen[id]) { seen[id] = true; track("section_view", { section_id: id }); io.unobserve(en.target); }
      });
    }, { threshold: 0.35 });
    document.querySelectorAll("[data-section]").forEach(function (s) { io.observe(s); });
  }

  /* ---------- Consent banner (Consent Mode v2) ---------- */
  function setConsent(state) {
    try { localStorage.setItem("lih_consent", state); } catch (e) {}
    var v = state === "granted" ? "granted" : "denied";
    window.gtag && window.gtag("consent", "update", {
      analytics_storage: v, ad_storage: v, ad_user_data: v, ad_personalization: v
    });
  }
  function initConsent() {
    var box = document.getElementById("consent");
    if (!box) return;
    var C = CFG.consent || {};
    var stored = null;
    try { stored = localStorage.getItem("lih_consent"); } catch (e) {}
    if (C.banner === "none" || stored) return;
    var pp = document.getElementById("consent-privacy");
    if (pp && C.privacy_policy_url) { pp.href = C.privacy_policy_url; pp.hidden = false; pp.target = "_blank"; pp.rel = "noopener"; }
    box.hidden = false;
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-consent]");
      if (!b) return;
      setConsent(b.getAttribute("data-consent"));
      box.hidden = true;
    });
  }

  window.LIH = window.LIH || {};
  window.LIH.track = track;
  window.LIH.decorateAll = decorateAll;

  function ready(fn) { document.readyState !== "loading" ? fn() : document.addEventListener("DOMContentLoaded", fn); }
  ready(function () { decorateAll(); observeSections(); initConsent(); });
})();
