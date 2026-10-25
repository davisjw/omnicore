#!/usr/bin/env bash
# Shared helpers for the Ubuntu installer.
log() { printf '[install %s] %s\n' "$(date '+%H:%M:%S')" "$*"; }
die() { printf '[install:error] %s\n' "$*" >&2; exit 1; }

need_root() {
  if [[ "$(id -u)" -ne 0 ]]; then
    die "Run as root: sudo ./scripts/install/install.sh"
  fi
}

need_ubuntu() {
  if [[ -r /etc/os-release ]]; then
    # shellcheck disable=SC1091
    source /etc/os-release
  fi
  if [[ "${ID:-}" != "ubuntu" ]]; then
    die "This installer targets Ubuntu. Detected ${ID:-unknown}."
  fi
  log "Ubuntu ${VERSION_ID:-unknown}"
}
