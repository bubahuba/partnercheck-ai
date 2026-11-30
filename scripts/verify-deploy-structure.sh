#!/usr/bin/env bash
# Run against the folder you uploaded to /ai/ on the server (local copy or SSH path).
set -euo pipefail
DIR="${1:-build}"

missing=0
for f in index.html appicon.png _app/immutable/entry/app.BYTIuVWw.js; do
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