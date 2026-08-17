#!/usr/bin/env bash
set -Eeuo pipefail

public_url="${DSHHUB_PUBLIC_URL:-https://dshhub.cn}"
api_url="${DSHHUB_API_PUBLIC_URL:-https://api.dshhub.cn}"
retries="${DSHHUB_HEALTH_RETRIES:-1}"
retry_delay="${DSHHUB_HEALTH_RETRY_DELAY_SECONDS:-5}"

alert() {
  local message="$1"
  logger -t dshhub-healthcheck -- "${message}"
  if [[ -n "${DSHHUB_ALERT_WEBHOOK_URL:-}" ]]; then
    curl --fail --silent --show-error --max-time 10 \
      -H 'content-type: application/json' \
      --data "{\"text\":\"DSH Hub production health check failed\"}" \
      "${DSHHUB_ALERT_WEBHOOK_URL}" >/dev/null || true
  fi
}

on_error() {
  alert "Health check failed at line ${BASH_LINENO[0]}."
}
trap on_error ERR

check_url() {
  local url="$1"
  local attempt
  for ((attempt = 1; attempt <= retries; attempt += 1)); do
    if curl --fail --silent --show-error --max-time 10 "${url}" >/dev/null; then
      return 0
    fi
    if ((attempt < retries)); then sleep "${retry_delay}"; fi
  done
  return 1
}

check_url "${public_url}/api/health"
check_url "${api_url}/health/live"
check_url "${api_url}/health/ready"

if [[ -n "${METRICS_TOKEN:-}" ]]; then
  metrics="$(curl --fail --silent --show-error --max-time 10 \
    --retry "${retries}" --retry-delay "${retry_delay}" --retry-all-errors \
    -H "Authorization: Bearer ${METRICS_TOKEN}" "${api_url}/metrics")"
  grep -Eq '^dshhub_active_workers [1-9][0-9]*$' <<<"${metrics}"
fi

echo "DSH Hub production health check passed."
