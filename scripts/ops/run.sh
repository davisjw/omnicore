#!/usr/bin/env bash
# Start OmniCore (Docker Compose or the native Node process) and wait until /health answers.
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

log() { printf '[run %s] %s\n' "$(date '+%H:%M:%S')" "$*"; }

has_systemd_unit() {
  local unit="$1"
  command -v systemctl >/dev/null 2>&1 || return 1
  systemctl cat "${unit}" >/dev/null 2>&1
}

compose() {
  docker compose -f "${OMNICORE_COMPOSE_FILE}" --project-directory "${OMNICORE_COMPOSE_DIR}" "$@"
}

pick_mode() {
  if [[ -n "${OMNICORE_MODE}" ]]; then
    printf '%s' "${OMNICORE_MODE}"
    return
  fi
  if command -v docker >/dev/null 2>&1 && [[ -f "${OMNICORE_COMPOSE_FILE}" ]]; then
    printf 'docker'
  else
    printf 'native'
  fi
}

wait_healthy() {
  local deadline=$((SECONDS + 120))
  until curl -sf --max-time 3 "${OMNICORE_HEALTH_URL}" >/dev/null 2>&1; do
    if (( SECONDS > deadline )); then
      log "health not ready at ${OMNICORE_HEALTH_URL}"
      return 1
    fi
    sleep 2
  done
  log "healthy at ${OMNICORE_HEALTH_URL}"
}

start_docker() {
  command -v docker >/dev/null 2>&1 || { log "docker is not installed"; return 1; }
  [[ -f "${OMNICORE_COMPOSE_FILE}" ]] || { log "missing compose file: ${OMNICORE_COMPOSE_FILE}"; return 1; }
  log "starting compose in ${OMNICORE_COMPOSE_DIR}"
  compose up -d --build
  wait_healthy || { compose ps || true; return 1; }
  compose ps || true
}

start_native() {
  export OMNICORE_HOST OMNICORE_PORT
  if has_systemd_unit "omnicore.service"; then
    log "starting systemd unit omnicore"
    systemctl enable omnicore >/dev/null 2>&1 || true
    systemctl restart omnicore
    return 0
  fi
  mkdir -p "$(dirname "${OMNICORE_PIDFILE}")" "$(dirname "${OMNICORE_LOG}")"
  if [[ -f "${OMNICORE_PIDFILE}" ]] && kill -0 "$(cat "${OMNICORE_PIDFILE}")" 2>/dev/null; then
    log "already running pid=$(cat "${OMNICORE_PIDFILE}")"
    return 0
  fi
  log "starting node ${OMNICORE_HOST}:${OMNICORE_PORT}"
  (
    cd "${OMNICORE_ROOT}"
    nohup node scripts/ops/serve.mjs >>"${OMNICORE_LOG}" 2>&1 &
    echo $! >"${OMNICORE_PIDFILE}"
  )
  log "pid=$(cat "${OMNICORE_PIDFILE}") log=${OMNICORE_LOG}"
}

start_agent() {
  if has_systemd_unit "${OMNICORE_AGENT_UNIT}.service"; then
    log "starting systemd unit ${OMNICORE_AGENT_UNIT}"
    systemctl enable --now "${OMNICORE_AGENT_UNIT}" || systemctl restart "${OMNICORE_AGENT_UNIT}" || true
    return 0
  fi
  local agent_env="${OMNICORE_AGENT_ENV:-${OPS_DIR}/agent.env}"
  if [[ -z "${OMNICORE_AGENT_CMD}" && -f "${agent_env}" ]]; then
    # shellcheck disable=SC1090
    source "${agent_env}"
    local bin="${OMNICORE_AGENT_BIN:-/usr/local/bin/omnicore-agent}"
    if [[ -x "${bin}" ]]; then
      OMNICORE_AGENT_CMD="${bin}"
    fi
  fi
  if [[ -z "${OMNICORE_AGENT_CMD}" ]]; then
    log "no local agent configured"
    return 0
  fi
  mkdir -p "$(dirname "${OMNICORE_AGENT_PIDFILE}")" /var/lib/omnicore 2>/dev/null || mkdir -p "$(dirname "${OMNICORE_AGENT_PIDFILE}")"
  if [[ -f "${OMNICORE_AGENT_PIDFILE}" ]] && kill -0 "$(cat "${OMNICORE_AGENT_PIDFILE}")" 2>/dev/null; then
    log "agent already running pid=$(cat "${OMNICORE_AGENT_PIDFILE}")"
    return 0
  fi
  log "starting agent: ${OMNICORE_AGENT_CMD}"
  # shellcheck disable=SC2086
  env OMNICORE_BACKEND_URL="${OMNICORE_BACKEND_URL:-http://127.0.0.1:${OMNICORE_PORT}}" \
    OMNICORE_REGISTRATION_TOKEN="${OMNICORE_REGISTRATION_TOKEN:-}" \
    OMNICORE_ACCESS_TOKEN="${OMNICORE_ACCESS_TOKEN:-}" \
    OMNICORE_TOKEN_PATH="${OMNICORE_TOKEN_PATH:-/var/lib/omnicore/agent.token}" \
    OMNICORE_BUFFER_PATH="${OMNICORE_BUFFER_PATH:-/var/lib/omnicore/agent-buffer.db}" \
    bash -c "${OMNICORE_AGENT_CMD}" >>"${OMNICORE_ROOT}/var/omnicore-agent.log" 2>&1 &
  echo $! >"${OMNICORE_AGENT_PIDFILE}"
  log "agent pid=$(cat "${OMNICORE_AGENT_PIDFILE}")"
}

MODE="$(pick_mode)"
log "mode ${MODE} root ${OMNICORE_ROOT}"
case "${MODE}" in
  docker) start_docker ;;
  native) start_native; wait_healthy ;;
  *) log "unknown OMNICORE_MODE=${MODE}"; exit 1 ;;
esac
start_agent
log "done"
