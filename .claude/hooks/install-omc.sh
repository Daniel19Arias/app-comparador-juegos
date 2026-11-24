#!/bin/bash
# Instala oh-my-claudecode si no está instalado (sesiones remotas/contenedor limpio) y,
# si la caché del plugin llega sin compilar, genera los artefactos que faltan.
# Nunca falla la sesión (siempre exit 0). Log completo en $LOG; solo imprime una línea si repara o falla.
LOG="${TMPDIR:-/tmp}/install-omc.log"
: > "$LOG"

if ! claude plugin list 2>>"$LOG" | grep -q "oh-my-claudecode@omc"; then
  claude plugin marketplace add Yeachan-Heo/oh-my-claudecode >>"$LOG" 2>&1
  claude plugin install oh-my-claudecode@omc >>"$LOG" 2>&1 \
    || { echo "[install-omc] no se pudo instalar oh-my-claudecode (ver $LOG)"; exit 0; }
fi

# Última versión en caché (orden numérico)
CACHE="${CLAUDE_CONFIG_DIR:-$HOME/.claude}/plugins/cache/omc/oh-my-claudecode"
ROOT="$(ls -1 "$CACHE" 2>/dev/null | sort -V | tail -1)"
[ -n "$ROOT" ] || exit 0
ROOT="$CACHE/$ROOT"

REPAIRED=""
# Sin este archivo `omc-setup` aborta ("lacks the required coordinator artifact")
if [ ! -f "$ROOT/bridge/claude-md-coordinator.cjs" ] && [ -f "$ROOT/scripts/build-claude-md-coordinator.mjs" ]; then
  (cd "$ROOT" && node scripts/build-claude-md-coordinator.mjs) >>"$LOG" 2>&1 && REPAIRED="coordinador"
fi
# Sin dist/ el HUD no arranca. tsc tarda, así que va en segundo plano para no retrasar la sesión.
if [ ! -f "$ROOT/dist/hud/index.js" ] && [ -x "$ROOT/node_modules/.bin/tsc" ]; then
  (cd "$ROOT" && nohup timeout 600 node_modules/.bin/tsc >>"$LOG" 2>&1 &) 
  REPAIRED="${REPAIRED:+$REPAIRED, }dist (en segundo plano)"
fi

[ -n "$REPAIRED" ] && echo "[install-omc] caché del plugin reparada: $REPAIRED (log: $LOG)"
exit 0
