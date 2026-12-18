/*!
 * Let It Hash — analytics layer (Google Tag Manager → GA4).
 * Everything goes through window.dataLayer exactly once; GTM forwards it to GA4 (G-TK6M5N27DJ, property "emcd.io web").
 * Event names/params of the original the original campaign site are kept, so existing GA4 reports continue:
 *
 *   sign_up_click     cta (= data-utm of the button, same values as the original), language, link_url,
 *                     cta_location, cta_text                                   ← click on any registration button
 *   outbound_click    link_url, link_domain, outbound_type (social | emcd | external), social_network
 *   terms_click       click_location, language, link_url
 *   language_select   language_from, language_to
 *   promo_code_copy   click_location (hero | final)
 *   tier_calculator   hashrate_ths, tier (tier1..3 | below_threshold), method (input | slider | example)
 *   faq_open          faq_id (q1..q6)
 *   nav_click         nav_target
 *   section_view      section_id — once per section per page view (engagement)
 * Every event also carries campaign_id and page_language.
 *
 * sign_up_click is a click, NOT a registration, promo activation or campaign participation —
 * those are measured by EMCD (GA4 events on emcd.io and product analytics by promo code LETITHASH).
 */
(function () {
  "use strict";
  var CFG = window.LIH_CONFIG || {};
  var A = CFG.analytics || {};
  var U = A.utm || { source: "landing", medium: "website", campaign: "let_it_hash_2026" };
  var dl = (window.dataLayer = window.dataLayer || []);
  var SS_KEY = "lih_attribution";
  var lastFire = typeof WeakMap === "function" ? new WeakMap() : null;

  function lang() { return window.LIH_LANG || "en"; }

  function track(event, params) {
    var payload = { event: event, campaign_id: CFG.campaign && CFG.campaign.id, page_language: lang() };
    for (var k in params) if (Object.prototype.hasOwnProperty.call(params, k) && params[k] !== undefined) payload[k] = params[k];
    dl.push(payload);
    if (A.debug && window.console) console.info("[LIH analytics]", payload);
  }

  // One element → at most one event per 500 ms (double clicks, touch + click)
  function recentlyFired(el) {
    if (!lastFire) return false;
    var now = Date.now(), prev = lastFire.get(el);
    lastFire.set(el, now);
    return prev && now - prev < 500;
  }

  /* ---------- Attribution: remember the visitor's landing tags for the whole session ---------- */
  var CAPTURE = ["utm_source", "utm_medium", "utm_campaign", "utm_content"].concat(A.passthrough_params || []);
  var attribution = (function () {
    var out = {}, found = false;
    try {
      var sp = new URLSearchParams(location.search);
      CAPTURE.forEach(function (p) { var v = sp.get(p); if (v) { out[p] = v.slice(0, 200); found = true; } });
      if (found) sessionStorage.setItem(SS_KEY, JSON.stringify(out));
      else out = JSON.parse(sessionStorage.getItem(SS_KEY) || "{}") || {};
    } catch (e) {}
    return out;
  })();

  function slug(s) { return String(s || "").toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_|_$/g, "").slice(0, 40); }
  function isEmcd(url) {
    var host = url.hostname.replace(/^www\./, "");
    return (A.decorate_domains || []).some(function (d) { return host === d || host.slice(-(d.length + 1)) === "." + d; });
  }
  function isRegistration(a, url) {
    return a.classList.contains("reg") || a.hasAttribute("data-utm") || (isEmcd(url) && /registration|signup|sign-up/i.test(url.pathname));
  }
  function sectionOf(el) {
    var s = el.closest("[data-section],section,header,footer,.m-cta");
    if (!s) return "page";
    if (s.dataset.section) return s.dataset.section;
    if (s.id) return s.id;
    if (s.classList.contains("m-cta")) return "mobile_sticky";
    return s.classList[0] || s.tagName.toLowerCase();
  }
  function ctaId(a) { return a.getAttribute("data-utm") || a.getAttribute("data-cta") || slug(sectionOf(a) + "_" + a.textContent); }

  /* ---------- UTM on every link to emcd.io (same scheme as the original page) ---------- */
  function decorate(a) {
    var url;
    try { url = new URL(a.getAttribute("href"), location.href); } catch (e) { return; }
    if (!/^https?:$/.test(url.protocol) || !isEmcd(url)) return;
    if (isRegistration(a, url) && CFG.campaign && CFG.campaign.promo_code) url.searchParams.set("promo", CFG.campaign.promo_code);
    url.searchParams.set("utm_source", attribution.utm_source || U.source);
    url.searchParams.set("utm_medium", attribution.utm_medium || U.medium);
    url.searchParams.set("utm_campaign", U.campaign);
    url.searchParams.set("utm_content", ctaId(a) + (attribution.utm_content ? "__" + attribution.utm_content : ""));
    (A.passthrough_params || []).forEach(function (k) { if (attribution[k]) url.searchParams.set(k, attribution[k]); });
    a.setAttribute("href", url.toString());
  }
  function decorateAll() { document.querySelectorAll("a[href]").forEach(decorate); }

  /* ---------- Clicks (one delegated listener, capture phase) ---------- */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || recentlyFired(a)) return;
    var url;
    try { url = new URL(a.getAttribute("href"), location.href); } catch (err) { return; }
    var loc = sectionOf(a), text = (a.textContent || "").trim().slice(0, 80);

    if (a.hasAttribute("data-terms-lang")) {
      track("language_select", { language_from: lang(), language_to: a.getAttribute("data-terms-lang"), click_location: "terms" });
      return;
    }
    if (url.host === location.host && url.pathname === location.pathname && url.hash) {
      track("nav_click", { nav_target: url.hash.slice(1), click_location: loc });
      return;
    }
    if (a.hasAttribute("data-terms") || (url.host === location.host && /^\/terms(\/|$)/.test(url.pathname)) ||
        (CFG.terms && CFG.terms.urls && Object.keys(CFG.terms.urls).some(function (l) { return CFG.terms.urls[l] && /^https?:/.test(CFG.terms.urls[l]) && url.href.indexOf(CFG.terms.urls[l]) === 0; }))) {
      track("terms_click", { click_location: a.getAttribute("data-terms") || loc, language: lang(), link_url: url.href });
      return;
    }
    if (isEmcd(url)) decorate(a);                       // make sure the tags are fresh right before leaving
    if (isRegistration(a, url)) {
      track("sign_up_click", { cta: ctaId(a), language: lang(), link_url: a.href, cta_location: loc, cta_text: text });
      return;
    }
    if (url.host && url.host !== location.host && /^https?:$/.test(url.protocol)) {
      track("outbound_click", {
        link_url: url.href, link_domain: url.hostname, click_location: loc,
        outbound_type: a.hasAttribute("data-social") ? "social" : (isEmcd(url) ? "emcd" : "external"),
        social_network: a.getAttribute("data-social") || undefined
      });
    }
  }, true);

  /* ---------- Engagement: which sections were actually seen ---------- */
  function observeSections() {
    if (!("IntersectionObserver" in window)) return;
    var seen = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = sectionOf(en.target);
        if (!seen[id]) { seen[id] = true; track("section_view", { section_id: id }); }
        io.unobserve(en.target);
      });
    }, { threshold: 0.35 });
    document.querySelectorAll("main > section, [data-section], footer").forEach(function (s) { io.observe(s); });
  }

  /* ---------- Consent banner (Google Consent Mode v2) ---------- */
  function setConsent(state) {
    try { localStorage.setItem("lih_consent", state); } catch (e) {}
    var v = state === "granted" ? "granted" : "denied";
    if (window.gtag) window.gtag("consent", "update", { analytics_storage: v, ad_storage: v, ad_user_data: v, ad_personalization: v });
  }
  function initConsent() {
    var box = document.getElementById("consent");
    if (!box) return;
    var C = CFG.consent || {}, stored = null;
    try { stored = localStorage.getItem("lih_consent"); } catch (e) {}
    if (C.banner === "none" || stored) return;
    var pp = document.getElementById("consent-privacy");
    if (pp && C.privacy_policy_url) { pp.href = C.privacy_policy_url; pp.hidden = false; }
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
