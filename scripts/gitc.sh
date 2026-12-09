#!/usr/bin/env bash
# gitc.sh — protocol-wrapped git commit helper for IMuslim Browser Betaz
# Usage: gitc.sh "description line" ["optional body line" ...]
set -euo pipefail
P="Bismillah Ar-Rahman Ar-Raheem. Ash-hadu an laa ilaaha illa-Llah wahdaHu la sharika laH, wa ash-hadu anna Muhammadan Abduhu wa Rasooluh. Laa hawla wa laa quwwata illaa biLLAH. Hasbiyallaahu laa ilaaha illaa Huwa, 'alayhi tawakkaltu wa Huwa Rabbul-'Arshil-'Azeem. SubhaanALLAH wa bihamdih, SubhaanALLAHil-'azeem, AlhamduliLLAH, Laa ilaaha illa-ALLAH, wa ALLAHU AKBAR, walaa hawla walaa quwwata illaa biLLAH. Astaghfirullaaha wa atoobu ilayh."
if [ $# -lt 1 ]; then echo "usage: gitc.sh DESC [BODY...]" >&2; exit 1; fi
DESC="$1"; shift
MSG="$P"$'\n\n'"$DESC"$'\n'
if [ $# -gt 0 ]; then MSG+=$'\n'"$(printf '%s\n' "$@")"$'\n'; fi
MSG+=$'\n'"$P"$'\n'
git commit -F - <<< "$MSG"
