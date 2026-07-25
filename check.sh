#!/usr/bin/env bash
# Všechny kontroly projektu v jednom. Bez argumentů = plná sada.
#   ./check.sh          syntaxe + node --test + UI smoke test (když je playwright)
#   ./check.sh --fast   bez UI testu (bez prohlížeče)
set -uo pipefail
cd "$(dirname "$0")"

fail=0
step() { printf '\n\033[1m== %s\033[0m\n' "$1"; }
bad() { printf '\033[31mFAIL\033[0m %s\n' "$1"; fail=1; }
ok() { printf '\033[32mok\033[0m   %s\n' "$1"; }

step "syntaxe"
node --check model.js && ok "model.js" || bad "model.js"
node --check i18n.js && ok "i18n.js" || bad "i18n.js"
# inline <script> z index.html vytáhnout a zkontrolovat zvlášť
# (přípona .js musí být, jinak node --check spadne na ERR_UNKNOWN_FILE_EXTENSION)
tmp="$(mktemp -t kalk-inline)"
mv "$tmp" "$tmp.js"
tmp="$tmp.js"
awk '/<script>/{f=1;next} /<\/script>/{f=0} f' index.html >"$tmp"
node --check "$tmp" && ok "inline script v index.html" || bad "inline script v index.html"
rm -f "$tmp"

step "model (node --test)"
node --test && ok "testy modelu" || bad "testy modelu"

if [ "${1:-}" = "--fast" ]; then
  step "UI"
  printf 'přeskočeno (--fast)\n'
else
  step "UI (playwright)"
  if python3 -c "import playwright" 2>/dev/null; then
    python3 test/ui-check.py && ok "UI smoke test" || bad "UI smoke test"
  else
    printf 'přeskočeno — chybí playwright (pip install playwright && playwright install chromium)\n'
  fi
fi

step "výsledek"
if [ "$fail" -eq 0 ]; then
  printf '\033[32mVŠE OK\033[0m\n'
else
  printf '\033[31mNĚCO SPADLO\033[0m\n'
fi
exit "$fail"
