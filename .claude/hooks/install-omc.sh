#!/bin/bash
# Instala oh-my-claudecode si no está instalado (sesiones remotas/contenedor limpio).
if ! claude plugin list 2>/dev/null | grep -q "oh-my-claudecode@omc"; then
  claude plugin marketplace add Yeachan-Heo/oh-my-claudecode >/dev/null 2>&1
  claude plugin install oh-my-claudecode@omc >/dev/null 2>&1
fi
exit 0
