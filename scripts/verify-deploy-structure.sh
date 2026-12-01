#!/usr/bin/env bash
# Run against the folder you uploaded to /ai/ on the server (local copy or SSH path).
set -euo pipefail
DIR="${1:-build}"

missing=0
for f in index.html appicon.png collection/save.php _app/immutable/entry/app.BYTIuVWw.js; do
	if [[ ! -e "$DIR/$f" ]]; then
		echo "MISSING: $DIR/$f"
		missing=1
	fi
done
if [[ -d "$DIR/build" ]]; then
	echo "WARN: $DIR/build/ exists — you likely uploaded the build folder itself. Use contents of build/, not build/ as a subdirectory."
	missing=1
fi

if [[ "$missing" -eq 0 ]]; then
	echo "OK: layout looks correct for https://partnercheck.huba.sk/ai/"
else
	exit 1
fi

# Reading share cards must be square in the client bundle (not legacy 1440-tall export).
if compgen -G "$DIR/_app/immutable/nodes/*.js" > /dev/null; then
	if rg -q 'viewBox="0 0 \$\{r\} \$\{i\}"|,1440,' "$DIR"/_app/immutable/nodes/*.js 2>/dev/null; then
		echo "WARN: client bundle may still emit tall (non-square) reading SVGs — redeploy a fresh build."
	fi
	if rg -q 'pc-reading-panel|viewBox="0 0 \$\{r\} \$\{i\}"' "$DIR"/_app/immutable/nodes/*.js 2>/dev/null; then
		echo "OK: client bundle includes square reading-card export."
	fi
fi

if [[ -f "$DIR/collection/svg_normalize.php" ]]; then
	echo "OK: collection/svg_normalize.php present (square uploads + viewer)."
fi