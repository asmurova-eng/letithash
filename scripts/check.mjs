#!/usr/bin/env node
/**
 * Post-build checks (run in CI before every deploy). Fails the build on:
 *  - unresolved {{placeholders}}
 *  - any reference to the original subdomain (letithash.emcd.io)
 *  - internal links/assets that point to missing files
 *  - in-page anchors (#id) that don't exist
 *  - i18n keys missing in any language
 * Warns on: placeholder GTM ID, missing optional campaign images, external links (listed for review).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist");
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, "config/site.config.json"), "utf8"));
const originHost = new URL(cfg.site.original_url).host;
const errors = [], warnings = [], external = new Set();

if (!fs.existsSync(DIST)) { console.error("dist/ not found — run npm run build first"); process.exit(1); }
const walk = (d, o = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p, o) : o.push(p); } return o; };
const files = walk(DIST);
const rel = (f) => path.relative(DIST, f);

function resolveInternal(u) {
  const clean = decodeURI(u.split(/[?#]/)[0]);
  let p = path.join(DIST, clean);
  if (clean.endsWith("/")) p = path.join(p, "index.html");
  return fs.existsSync(p) && fs.statSync(p).isFile() ? p : (fs.existsSync(path.join(p, "index.html")) ? path.join(p, "index.html") : null);
}

for (const f of files.filter((f) => /\.(html|css|js|xml|txt)$/.test(f))) {
  const s = fs.readFileSync(f, "utf8");
  if (/\{\{\s*[\w.]+\s*\}\}/.test(s)) errors.push(`${rel(f)}: unresolved {{placeholder}}`);
  if (s.includes(originHost)) errors.push(`${rel(f)}: still references ${originHost}`);
}

for (const f of files.filter((f) => f.endsWith(".html"))) {
  const s = fs.readFileSync(f, "utf8");
  const ids = new Set([...s.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  for (const m of s.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const u = m[1];
    if (/^(mailto:|tel:|data:|javascript:)/.test(u)) continue;
    if (/^https?:\/\//.test(u) || u.startsWith("//")) { external.add(u.replace(/&amp;/g, "&")); continue; }
    if (u.startsWith("#")) {
      if (u.length > 1 && !ids.has(u.slice(1))) errors.push(`${rel(f)}: anchor ${u} not found`);
      continue;
    }
    if (u.startsWith("/")) {
      if (!resolveInternal(u)) {
        const optional = /\/assets\//.test(u);
        (optional ? warnings : errors).push(`${rel(f)}: ${optional ? "campaign asset missing (run 'Import original site assets')" : "broken internal link"} ${u}`);
      }
    }
  }
}

// i18n completeness
const i18nDir = path.join(ROOT, "site/i18n");
const dicts = Object.fromEntries(cfg.site.languages.map((l) => [l, JSON.parse(fs.readFileSync(path.join(i18nDir, `${l}.json`), "utf8"))]));
const allKeys = new Set(Object.values(dicts).flatMap(Object.keys));
const html = fs.readFileSync(path.join(ROOT, "site/index.html"), "utf8");
for (const m of html.matchAll(/data-i18n="([^"]+)"/g)) allKeys.add(m[1]);
for (const [l, d] of Object.entries(dicts)) for (const k of allKeys) if (!(k in d)) errors.push(`i18n/${l}.json: missing key "${k}"`);

if (!/^GTM-[A-Z0-9]{4,10}$/.test(cfg.analytics.gtm_id) || cfg.analytics.gtm_id === "GTM-XXXXXXX")
  warnings.push(`analytics.gtm_id is a placeholder (${cfg.analytics.gtm_id}) — analytics will not be sent`);
for (const f of ["og-image.jpg", "favicon.ico", "favicon.svg", "apple-touch-icon.png", "site.webmanifest"]) if (!fs.existsSync(path.join(DIST, f))) errors.push(`missing ${f}`);

if (!fs.existsSync(path.join(DIST, "fonts/roobert/RoobertPRO-Regular.woff2")))
  warnings.push("Roobert PRO web fonts not found in site/fonts/roobert/ — using the original Onest font");
const uniqWarn = [...new Set(warnings)], uniqErr = [...new Set(errors)];
console.log(`External links (${external.size}):`); for (const u of [...external].sort()) console.log("  ↗", u);
if (uniqWarn.length) { console.log(`\nWarnings (${uniqWarn.length}):`); uniqWarn.forEach((w) => console.log("  ⚠", w)); }
if (uniqErr.length) { console.log(`\nErrors (${uniqErr.length}):`); uniqErr.forEach((e) => console.log("  ✖", e)); process.exit(1); }
console.log("\n✔ All checks passed");
