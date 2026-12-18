#!/usr/bin/env node
/**
 * Build: site/ + config/ + content/ → dist/ (static, ready for GitHub Pages or any static host).
 *
 * Env overrides (optional, e.g. GitHub repo Variables):
 *   SITE_URL  — overrides config site.url (e.g. https://letithash.com)
 *   GTM_ID    — overrides config analytics.gtm_id
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { marked } from "marked";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = path.join(ROOT, "site");
const DIST = path.join(ROOT, "dist");
const read = (p) => fs.readFileSync(p, "utf8");

/* ---------- Config ---------- */
const cfg = JSON.parse(read(path.join(ROOT, "config/site.config.json")));
if (process.env.SITE_URL) cfg.site.url = process.env.SITE_URL;
if (process.env.GTM_ID) cfg.analytics.gtm_id = process.env.GTM_ID;
cfg.site.url = cfg.site.url.replace(/\/+$/, "");
const LANGS = cfg.site.languages;
const GTM_VALID = /^GTM-[A-Z0-9]{4,10}$/.test(cfg.analytics.gtm_id) && cfg.analytics.gtm_id !== "GTM-XXXXXXX";

/* ---------- i18n ---------- */
const i18n = {};
for (const l of LANGS) {
  const f = path.join(SITE, "i18n", `${l}.json`);
  i18n[l] = fs.existsSync(f) ? JSON.parse(read(f)) : {};
}

/* ---------- Terms: internal pages unless an external URL is configured ---------- */
const termsUrls = {};
for (const l of LANGS) {
  const ext = (cfg.terms.external_url || {})[l];
  termsUrls[l] = ext && ext.trim() ? ext.trim() : (l === cfg.site.default_language ? "/terms/" : `/terms/${l}/`);
}

/* ---------- Language pages: / (en, x-default), /ru/, /es/, /zh/ ---------- */
const DEF = cfg.site.default_language;
const homeUrl = (l) => (l === DEF ? "/" : `/${l}/`);
const HTML_LANG = { en: "en", ru: "ru", es: "es", zh: "zh-Hans" };
const OG_LOCALE = { en: "en_US", ru: "ru_RU", es: "es_ES", zh: "zh_CN" };
const OG_IMAGE = (l) => (fs.existsSync(path.join(SITE, "og", `og-${l}.jpg`)) ? `/og/og-${l}.jpg` : `/og/og-${DEF}.jpg`);
const FONT_PRELOAD = { ru: "inter-cyrillic-wght-normal.woff2" };
function pageMeta(l) {
  const d = { ...i18n[DEF], ...i18n[l] };
  return {
    lang: l, html_lang: HTML_LANG[l] || l, url: cfg.site.url + homeUrl(l),
    title: d["meta.title"], description: d["meta.description"],
    og_title: d["og.title"] || d["meta.title"], og_description: d["og.description"] || d["meta.description"],
    og_image: cfg.site.url + OG_IMAGE(l), og_image_alt: d["og.image_alt"] || d["og.title"] || "",
    og_locale: OG_LOCALE[l] || l, font_preload: FONT_PRELOAD[l] || "inter-latin-wght-normal.woff2"
  };
}
const hreflangBlock = LANGS.map((l) => `<link rel="alternate" hreflang="${HTML_LANG[l] || l}" href="${cfg.site.url}${homeUrl(l)}">`).join("\n  ")
  + `\n  <link rel="alternate" hreflang="x-default" href="${cfg.site.url}/">`;
const ogAltBlock = (l) => LANGS.filter((x) => x !== l).map((x) => `<meta property="og:locale:alternate" content="${OG_LOCALE[x] || x}">`).join("\n  ");

/* ---------- Helpers ---------- */
function get(obj, dotted) {
  return dotted.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
}
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function copyDir(src, dst, skip = () => false) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (skip(s, e)) continue;
    e.isDirectory() ? copyDir(s, d, skip) : fs.copyFileSync(s, d);
  }
}
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    e.isDirectory() ? walk(p, out) : out.push(p);
  }
  return out;
}

/* ---------- Analytics snippets ---------- */
function headSnippet(forcedLang) {
  const regions = JSON.stringify(cfg.consent.denied_regions || []);
  const langs = JSON.stringify(LANGS);
  const gtm = GTM_VALID
    ? `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${cfg.analytics.gtm_id}');</script>`
    : `<!-- GTM disabled: set analytics.gtm_id in config/site.config.json (currently "${esc(cfg.analytics.gtm_id)}") -->`;
  return `<script>
(function(){
  var L=${langs},D=${JSON.stringify(cfg.site.default_language)},l=${forcedLang ? JSON.stringify(forcedLang) : "null"};
  if(!l){try{l=new URLSearchParams(location.search).get("lang")}catch(e){}
    if(L.indexOf(l)<0){try{l=localStorage.getItem("lih_lang")}catch(e){}}
    if(L.indexOf(l)<0){var n=((navigator.languages&&navigator.languages[0])||navigator.language||"").toLowerCase().slice(0,2);l=L.indexOf(n)>-1?n:D}}
  window.LIH_LANG=l;
  var h=document.documentElement;h.lang=l==="zh"?"zh-Hans":l;
  if(${forcedLang ? "false" : "l!==D"}){h.className+=" i18n-pending";setTimeout(function(){h.classList.remove("i18n-pending")},1500)}
  window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){dataLayer.push(arguments)};
  var G="granted",X="denied";
  gtag("consent","default",{analytics_storage:G,ad_storage:G,ad_user_data:G,ad_personalization:G,functionality_storage:G,security_storage:G,wait_for_update:500});
  gtag("consent","default",{analytics_storage:X,ad_storage:X,ad_user_data:X,ad_personalization:X,region:${regions}});
  var c=null;try{c=localStorage.getItem("lih_consent")}catch(e){}
  if(c){var v=c===G?G:X;gtag("consent","update",{analytics_storage:v,ad_storage:v,ad_user_data:v,ad_personalization:v})}
  dataLayer.push({page_language:l,campaign_id:${JSON.stringify(cfg.campaign.id)}});
})();
</script>
<style>.i18n-pending body{visibility:hidden}</style>
${gtm}`;
}
const bodySnippet = GTM_VALID
  ? `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${cfg.analytics.gtm_id}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`
  : "";

/* ---------- Clean & copy ---------- */
fs.rmSync(DIST, { recursive: true, force: true });
copyDir(SITE, DIST, (s) => s.startsWith(path.join(SITE, "i18n")) || /\.md$/i.test(s));

{
  const tpl = read(path.join(DIST, "index.html"));
  for (const l of LANGS) {
    const out = l === DEF ? path.join(DIST, "index.html") : path.join(DIST, l, "index.html");
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, `<!--PAGE_LANG:${l}:${l === DEF ? "auto" : "forced"}-->\n` + tpl);
  }
}

const fontSrc = path.join(ROOT, "node_modules/@fontsource-variable/inter/files");
fs.mkdirSync(path.join(DIST, "fonts"), { recursive: true });
for (const f of ["inter-latin-wght-normal.woff2", "inter-latin-ext-wght-normal.woff2", "inter-cyrillic-wght-normal.woff2", "inter-cyrillic-ext-wght-normal.woff2"]) {
  fs.copyFileSync(path.join(fontSrc, f), path.join(DIST, "fonts", f));
}

// Brand font: keep url() sources only for Roobert files that actually exist (no 404s before fonts are added)
{
  const fcss = path.join(DIST, "css/fonts.css");
  const css = read(fcss).replace(/,url\((\/fonts\/roobert\/[^)]+)\) format\("woff2"\)/g, (m, u) =>
    fs.existsSync(path.join(DIST, u)) ? m : "");
  fs.writeFileSync(fcss, css);
}

/* ---------- Generated JS ---------- */
const publicCfg = {
  site: { url: cfg.site.url, default_language: cfg.site.default_language, languages: LANGS },
  campaign: cfg.campaign,
  links: cfg.links,
  terms: { version: cfg.terms.version, urls: termsUrls },
  analytics: {
    gtm_enabled: GTM_VALID,
    debug: !!cfg.analytics.debug,
    utm: { source: cfg.analytics.utm.source, medium: cfg.analytics.utm.medium, campaign: cfg.analytics.utm.campaign },
    passthrough_params: cfg.analytics.passthrough_params,
    decorate_domains: cfg.analytics.decorate_domains
  },
  consent: { banner: cfg.consent.banner, privacy_policy_url: cfg.consent.privacy_policy_url }
};
fs.mkdirSync(path.join(DIST, "js"), { recursive: true });
fs.writeFileSync(path.join(DIST, "js/config.js"), `/* generated from config/site.config.json — edit that file, not this one */\nwindow.LIH_CONFIG=${JSON.stringify(publicCfg)};\n`);
fs.writeFileSync(path.join(DIST, "js/i18n.js"), `/* generated from site/i18n/*.json */\nwindow.LIH_I18N=${JSON.stringify(i18n)};\n`);

const buildHash = crypto.createHash("sha1")
  .update(walk(DIST).filter((f) => /\.(css|js|json)$/.test(f)).map((f) => read(f)).join("") + JSON.stringify(i18n))
  .digest("hex").slice(0, 8);

/* ---------- Terms pages ---------- */
const termsTpl = (l, title, html, note) => `<!doctype html>
<html lang="${l === "zh" ? "zh-Hans" : l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} — Let It Hash</title>
<meta name="description" content="${esc(title)}">
<meta name="theme-color" content="${cfg.site.theme_color}">
<link rel="canonical" href="${cfg.site.url}${termsUrls[l].startsWith("/") ? termsUrls[l] : "/terms/"}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.png" type="image/png">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="stylesheet" href="/css/fonts.css?v={{build.hash}}">
<link rel="stylesheet" href="/css/styles.css?v={{build.hash}}">
<!--ANALYTICS_HEAD:${l}-->
</head>
<body>
<!--ANALYTICS_BODY-->
<header class="header" data-section="header"><div class="container header__row">
  <a class="logo" href="${homeUrl(l)}" aria-label="EMCD"><img src="/assets/emcd-logo-white.svg" alt="EMCD" width="86" height="24" onerror="this.outerHTML='<span class=logo-text>EMCD</span>'"></a>
  <div class="header__right"><a class="btn btn--primary btn--sm" href="${esc(cfg.links.registration)}" data-utm="terms">${esc(i18n[l]["nav.join"] || i18n.en["nav.join"])}</a></div>
</div></header>
<main class="terms" data-section="terms"><div class="container container--narrow">
  <a class="terms__back" href="${homeUrl(l)}">${esc(i18n[l]["terms.back"] || i18n.en["terms.back"])}</a>
  <nav class="terms__langs" aria-label="Language">${LANGS.filter((x) => termsUrls[x].startsWith("/")).map((x) => `<a href="${termsUrls[x]}" data-terms-lang="${x}"${x === l ? ' aria-current="page"' : ""}>${esc(i18n[x]["lang.name"] || x.toUpperCase())}</a>`).join("")}</nav>
  ${note ? `<p class="terms__note">${esc(note)}</p>` : ""}
  <article class="prose">${html}</article>
</div></main>
<script src="/js/config.js?v={{build.hash}}"></script>
<script src="/js/analytics.js?v={{build.hash}}"></script>
</body>
</html>`;

const termsDir = path.join(ROOT, "content/terms");
for (const l of LANGS) {
  if (!termsUrls[l].startsWith("/")) continue; // external T&C for this language
  const own = path.join(termsDir, `${l}.md`);
  const src = fs.existsSync(own) ? own : path.join(termsDir, "en.md");
  const md = read(src);
  const title = (md.match(/^#\s+(.+)$/m) || [, "Terms and Conditions"])[1].replace(/\*\*/g, "");
  const note = fs.existsSync(own) ? "" : i18n[l]["terms.fallback_note"] || i18n.en["terms.fallback_note"];
  const html = marked.parse(md, { gfm: true, breaks: false });
  const outDir = path.join(DIST, termsUrls[l].replace(/^\//, ""));
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "index.html"), termsTpl(l, title, html, note));
}

/* ---------- Process every HTML file ---------- */
const originHost = new URL(cfg.site.original_url).host;
const ctx = { site: cfg.site, campaign: cfg.campaign, links: cfg.links, consent: cfg.consent, build: { hash: buildHash }, i18n };

for (const file of walk(DIST).filter((f) => f.endsWith(".html"))) {
  let html = read(file);
  let pageLang = null, pageMode = null;
  html = html.replace(/^<!--PAGE_LANG:(\w+):(\w+)-->\n/, (m, l, mode) => { pageLang = l; pageMode = mode; return ""; });
  const pctx = pageLang ? { ...ctx, page: pageMeta(pageLang) } : ctx;
  if (pageLang) {
    html = html.replace("<!--HREFLANG-->", hreflangBlock).replace("<!--OG_LOCALE_ALTERNATES-->", ogAltBlock(pageLang));
    if (pageMode === "forced") html = html.replace("<!--ANALYTICS_HEAD-->", `<!--ANALYTICS_HEAD:${pageLang}-->`);
  }

  // {{placeholders}} from config / i18n
  html = html.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (m, key) => {
    let v;
    if (key.startsWith("i18n.")) {
      const [, l, ...rest] = key.split(".");
      v = (i18n[l] || {})[rest.join(".")];
    } else v = get(pctx, key);
    if (v === undefined || v === null || typeof v === "object") throw new Error(`Unknown placeholder ${m} in ${path.relative(ROOT, file)}`);
    return esc(v);
  });

  // Pre-render default-language text into data-i18n elements (SEO, no-JS, no flash)
  const def = { ...i18n[DEF], ...(i18n[pageLang || DEF] || {}) };
  html = html.replace(/(<(\w+)\b[^>]*\bdata-i18n="([^"]+)"[^>]*>)([^<]*)(<\/\2>)/g, (m, open, tag, key, inner, close) =>
    def[key] !== undefined ? open + esc(def[key]) + close : m);

  // Analytics injection (markers, or fall back to </head> / <body> for pages without markers)
  html = html.replace(/<!--ANALYTICS_HEAD(?::(\w+))?-->/, (m, l) => headSnippet(l || null));
  if (!html.includes("window.LIH_LANG")) html = html.replace(/<\/head>/i, headSnippet(null) + "\n</head>");
  if (html.includes("<!--ANALYTICS_BODY-->")) html = html.replace("<!--ANALYTICS_BODY-->", bodySnippet);
  else if (bodySnippet && !html.includes("googletagmanager.com/ns.html")) html = html.replace(/<body([^>]*)>/i, `<body$1>${bodySnippet}`);

  // Registration links: bake the default UTM tags (original scheme) so links are complete even without JS.
  // analytics.js then swaps in the visitor's own utm_source/utm_medium and pass-through params.
  html = html.replace(/<a\b([^>]*)>/g, (m, attrs) => {
    const utm = (attrs.match(/\bdata-utm="([^"]+)"/) || [])[1];
    const hrefM = attrs.match(/\bhref="([^"]+)"/);
    if (!utm || !hrefM) return m;
    let u;
    try { u = new URL(hrefM[1].replace(/&amp;/g, "&")); } catch { return m; }
    const U = cfg.analytics.utm;
    u.searchParams.set("promo", cfg.campaign.promo_code);
    u.searchParams.set("utm_source", U.source);
    u.searchParams.set("utm_medium", U.medium);
    u.searchParams.set("utm_campaign", U.campaign);
    u.searchParams.set("utm_content", utm);
    return m.replace(hrefM[0], `href="${esc(u.toString())}"`);
  });

  // No dependencies on the original subdomain
  html = html.split(`https://${originHost}`).join(cfg.site.url).split(`//${originHost}`).join(cfg.site.url.replace(/^https?:/, ""));

  fs.writeFileSync(file, html);
}

/* ---------- Host files ---------- */
const host = new URL(cfg.site.url).host;
fs.writeFileSync(path.join(DIST, "CNAME"), host + "\n");
fs.writeFileSync(path.join(DIST, ".nojekyll"), "");
fs.writeFileSync(path.join(DIST, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${cfg.site.url}/sitemap.xml\n`);
const today = new Date().toISOString().slice(0, 10);
const alt = LANGS.map((l) => `    <xhtml:link rel="alternate" hreflang="${HTML_LANG[l] || l}" href="${cfg.site.url}${homeUrl(l)}"/>`).join("\n")
  + `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${cfg.site.url}/"/>`;
const homeEntries = LANGS.map((l) => `  <url>\n    <loc>${cfg.site.url}${homeUrl(l)}</loc>\n    <lastmod>${today}</lastmod>\n${alt}\n  </url>`);
const termsEntries = LANGS.map((l) => termsUrls[l]).filter((u, i, a) => u.startsWith("/") && a.indexOf(u) === i)
  .map((u) => `  <url>\n    <loc>${cfg.site.url}${u}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`);
fs.writeFileSync(path.join(DIST, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${[...homeEntries, ...termsEntries].join("\n")}\n</urlset>\n`);
if (!fs.existsSync(path.join(DIST, "404.html"))) {
  fs.writeFileSync(path.join(DIST, "404.html"),
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Let It Hash</title><meta http-equiv="refresh" content="0; url=/"><script>location.replace("/"+location.search+location.hash)</script></head><body><a href="/">Let It Hash</a></body></html>\n`);
}

console.log(`✔ Built dist/ for ${cfg.site.url}`);
console.log(`  GTM: ${GTM_VALID ? cfg.analytics.gtm_id : "disabled (placeholder) — events go to window.dataLayer only"}`);
console.log(`  Terms: ${LANGS.map((l) => `${l} → ${termsUrls[l]}`).join(", ")}`);
console.log(`  Build hash: ${buildHash}`);
