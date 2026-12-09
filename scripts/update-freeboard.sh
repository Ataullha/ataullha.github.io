#!/usr/bin/env bash
# Rebuild FreeBoard from a checkout of Ataullha/FreeBoard and copy the result into
# this site's FreeBoard/ folder, which GitHub Pages then serves at /FreeBoard/.
#
#   scripts/update-freeboard.sh /path/to/FreeBoard-checkout
#
# Run it from the root of this repository, then commit the changes in FreeBoard/.
# It needs Node 22.12 or newer and npm, and runs the same checks the old publishing
# workflow ran (formatting, TypeScript, tests, production build, dependency audit).
#
# If the dependency audit reports high or critical advisories the script stops before
# changing anything. After you have judged that the advisories do not affect the built
# app, run it again with ALLOW_AUDIT_FAILURE=1 to publish anyway.
set -euo pipefail

src="${1:?usage: scripts/update-freeboard.sh /path/to/FreeBoard-checkout}"
site="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

[ -f "$src/package.json" ] || { echo "No package.json in $src" >&2; exit 1; }
node -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit(a>22||(a===22&&b>=12)?0:1)' \
  || { echo "Node 22.12 or newer is required (found $(node -v))" >&2; exit 1; }

commit="$(git -C "$src" rev-parse --short HEAD 2>/dev/null || echo unknown)"
echo "Building FreeBoard $commit from $src"

audit_ok=1
(
  cd "$src"
  npm ci --no-fund
  npm run format:check
  npm run check
) || exit 1
(cd "$src" && npm audit --omit=dev --audit-level=high) || audit_ok=0
if [ "$audit_ok" = 0 ]; then
  if [ "${ALLOW_AUDIT_FAILURE:-}" = 1 ]; then
    echo "WARNING: the dependency audit reported advisories; continuing because ALLOW_AUDIT_FAILURE=1." >&2
  else
    echo "The dependency audit reported high or critical advisories (see above); nothing was changed." >&2
    echo "Fix them in FreeBoard, or re-run with ALLOW_AUDIT_FAILURE=1 once you have judged them harmless." >&2
    exit 1
  fi
fi

test -s "$src/dist/index.html" && test -s "$src/dist/sw.js" && test -s "$src/dist/manifest.webmanifest" \
  || { echo "The build is missing index.html, sw.js or manifest.webmanifest" >&2; exit 1; }

rm -rf "$site/FreeBoard"
mkdir -p "$site/FreeBoard"
cp -a "$src/dist/." "$site/FreeBoard/"
# _headers is a Cloudflare/Netlify file; GitHub Pages cannot use it.
rm -f "$site/FreeBoard/_headers"
# Files such as assets/_commonjsHelpers-*.js start with an underscore, so Jekyll must stay off.
touch "$site/.nojekyll"

# Remember which FreeBoard commit is deployed, so it is easy to see later whether the site is behind.
{
  echo "repository:   https://github.com/Ataullha/FreeBoard"
  echo "commit:       $(git -C "$src" rev-parse HEAD 2>/dev/null || echo unknown)"
  echo "commit date:  $(git -C "$src" log -1 --format=%cs 2>/dev/null || echo unknown)"
  echo "subject:      $(git -C "$src" log -1 --format=%s 2>/dev/null || echo unknown)"
  echo "built:        $(date -u +%Y-%m-%d)"
} > "$site/scripts/freeboard-source.txt"

echo "Done: FreeBoard $commit is in $site/FreeBoard ($(find "$site/FreeBoard" -type f | wc -l) files)."
echo "Review with 'git status', then commit FreeBoard/ and note the FreeBoard commit above."
