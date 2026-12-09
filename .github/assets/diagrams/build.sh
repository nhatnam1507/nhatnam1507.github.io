#!/usr/bin/env bash
# Compile every diagram IR to light/dark static SVGs suited to a README <img>.
set -euo pipefail
C="$HOME/.claude/skills/ak-diagram/scripts/compiler/compile.mjs"
cd "$(dirname "$0")"
for f in *.json; do
  n="${f%.json}"
  for t in light dark; do
    node "$C" --input "$f" --format svg --out "$n.$t.svg" --preset classic --theme "$t" >/dev/null
    perl -0pi -e '
      s/viewBox="(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)" width="100%" height="auto"/viewBox="$1 $2 $3 $4" width="$3" height="$4"/;
      s/ data-animate="[^"]*"//g; s/ data-motion="play"//;
      s/--ak-font-sans:[^;]*;/--ak-font-sans:Arial, Helvetica, "Liberation Sans", sans-serif;/g;
    ' "$n.$t.svg"
  done
done
