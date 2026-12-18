#!/usr/bin/env bash
# Downloads the original campaign site (letithash.emcd.io) for the migration:
#   1. reference/original/  — full copy of the original HTML/CSS/JS/assets (for 1:1 visual comparison)
#   2. site/assets/, site/favicon*, site/og-image.jpg — original campaign images, replacing placeholders
# Run in GitHub Actions ("Import original site" workflow) or locally: bash scripts/import-original.sh
set -euo pipefail

ORIGIN="${ORIGIN:-https://letithash.emcd.io}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REF="$ROOT/reference/original"
TMP="$(mktemp -d)"
UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"

echo "→ Mirroring $ORIGIN"
cd "$TMP"
HOST="$(echo "$ORIGIN" | sed -E 's#https?://##; s#/.*##; s#:.*##')"
HOSTDIR="dl"
wget --mirror --page-requisites --no-parent --adjust-extension --restrict-file-names=windows \
     --no-host-directories -P "$HOSTDIR" \
     -e robots=off --user-agent="$UA" --timeout=30 --tries=3 \
     --domains "$HOST" "$ORIGIN/" || true
[ -f "$HOSTDIR/index.html" ] || { echo "✖ Nothing downloaded from $ORIGIN"; exit 1; }

# Extra files referenced from CSS/JS that wget may miss (lazy images, url(...) in CSS, JS-loaded assets)
grep -rhoE "(/assets/[A-Za-z0-9._/@-]+|url\(['\"]?[^)'\"]+['\"]?\)|/[A-Za-z0-9._-]+\.(png|jpe?g|webp|svg|ico|gif|woff2?|ttf|otf|json|mp4|webm|lottie))" "$HOSTDIR" 2>/dev/null \
  | sed -E "s#url\(['\"]?##; s#['\"]?\)##" | grep -E "^/" | sed 's/[?#].*//' | sort -u > extra.txt || true
for f in /favicon.ico /favicon.svg /favicon.png /apple-touch-icon.png /og-image.jpg /site.webmanifest /manifest.json /robots.txt; do echo "$f" >> extra.txt; done
while read -r p; do
  [ -z "$p" ] && continue
  [ -f "$HOSTDIR$p" ] && continue
  mkdir -p "$(dirname "$HOSTDIR$p")"
  wget -q --user-agent="$UA" -O "$HOSTDIR$p" "$ORIGIN$p" || rm -f "$HOSTDIR$p"
done < extra.txt

# Strip ?v=2 style suffixes from saved filenames (wget --restrict-file-names=windows uses @)
find "$HOSTDIR" -name '*@*' | while read -r f; do mv -f "$f" "${f%%@*}"; done

echo "→ Saving reference copy to reference/original/"
rm -rf "$REF"; mkdir -p "$REF"
cp -R "$HOSTDIR"/. "$REF"/
rm -f "$REF/robots.txt"

echo "→ Copying campaign assets into site/"
mkdir -p "$ROOT/site/assets"
[ -d "$HOSTDIR/assets" ] && cp -R "$HOSTDIR/assets"/. "$ROOT/site/assets"/
for f in favicon.ico favicon.svg favicon.png apple-touch-icon.png og-image.jpg; do
  [ -s "$HOSTDIR/$f" ] && cp "$HOSTDIR/$f" "$ROOT/site/$f" && echo "  ✓ $f"
done

echo "→ Inventory"
( cd "$REF" && find . -type f | sort ) | tee "$ROOT/reference/INVENTORY.txt"
grep -rhoE "GTM-[A-Z0-9]+|G-[A-Z0-9]{6,}|UA-[0-9-]+|mc\.yandex|ym\(|fbq\(|clarity" "$REF" 2>/dev/null | sort -u \
  | sed 's/^/  tracking found: /' | tee "$ROOT/reference/TRACKING-FOUND.txt" || true
grep -rhoE "https?://[A-Za-z0-9.-]+(/[^\"' <>)]*)?" "$REF" --include='*.html' --include='*.js' 2>/dev/null | sort -u > "$ROOT/reference/EXTERNAL-URLS.txt" || true
grep -rhoE "fetch\(|XMLHttpRequest|/api/[A-Za-z0-9/_-]+" "$REF" 2>/dev/null | sort -u | sed 's/^/  backend call: /' | tee "$ROOT/reference/BACKEND-CALLS.txt" || true

rm -rf "$TMP"
echo "✔ Done. Review reference/ and site/assets/, then commit."
