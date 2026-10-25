#!/usr/bin/env bash
# Keep OmniCore answering /health, and apply a new zip dropped on OMNICORE_WATCH_FILE.
set -euo pipefail

OPS_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
chmod +x "${OPS_DIR}/run.sh" "${OPS_DIR}/rotate.sh" "${OPS_DIR}/monitor.sh" 2>/dev/null || true

REPO_ROOT="$(cd "${OPS_DIR}/../.." && pwd)"
export OMNICORE_ROOT="${OMNICORE_ROOT:-${REPO_ROOT}}"

# shellcheck disable=SC1091
[[ -f /etc/omnicore/ops.env ]] && source /etc/omnicore/ops.env
# shellcheck disable=SC1091
[[ -f "${OPS_DIR}/ops.env" ]] && source "${OPS_DIR}/ops.env"
# shellcheck disable=SC1091
source "${OPS_DIR}/ops.env.example"

log() { printf '[monitor %s] %s\n' "$(date '+%H:%M:%S')" "$*"; }

fingerprint() {
  if [[ -f "${OMNICORE_WATCH_FILE}" ]]; then
    stat -c '%s-%Y' "${OMNICORE_WATCH_FILE}"
  else
    echo missing
  fi
}

cleanup() {
  log "monitor exiting"
  exit 0
}
trap cleanup SIGINT SIGTERM

mkdir -p "$(dirname "${OMNICORE_WATCH_FILE}")"
log "ensuring the console is up"
"${OPS_DIR}/run.sh"

LAST="$(fingerprint)"
log "watching ${OMNICORE_WATCH_FILE} every ${OMNICORE_CHECK_INTERVAL}s (now: ${LAST})"

while true; do
  sleep "${OMNICORE_CHECK_INTERVAL}"
  if ! curl -sf --max-time 3 "${OMNICORE_HEALTH_URL}" >/dev/null 2>&1; then
    log "not healthy at ${OMNICORE_HEALTH_URL}; running run.sh"
    "${OPS_DIR}/run.sh" || log "run.sh failed"
  fi
  NOW="$(fingerprint)"
  if [[ "${NOW}" != "${LAST}" && "${NOW}" != missing ]]; then
    log "new zip detected (${LAST} -> ${NOW})"
    if "${OPS_DIR}/rotate.sh" "${OMNICORE_WATCH_FILE}"; then
      "${OPS_DIR}/run.sh" || log "restart after rotate failed"
      log "update applied"
    else
      log "rotate failed; leaving the previous tree running"
    fi
    LAST="$(fingerprint)"
  fi
done
