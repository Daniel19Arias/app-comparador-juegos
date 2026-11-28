#!/bin/bash
# Instala la skill find-skills (skills.sh, vercel-labs/skills) a nivel de usuario en sesiones remotas.
# Idempotente: si ya existe, no hace nada. Nunca falla la sesión (siempre exit 0).
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0

SKILL_DIR="${CLAUDE_CONFIG_DIR:-$HOME/.claude}/skills/find-skills"
[ -f "$SKILL_DIR/SKILL.md" ] && exit 0

LOG="${TMPDIR:-/tmp}/install-find-skills.log"
if ! npx --yes skills add vercel-labs/skills --skill find-skills -g -a claude-code -y >"$LOG" 2>&1; then
  echo "[install-find-skills] no se pudo instalar find-skills (ver $LOG)"
fi
exit 0
