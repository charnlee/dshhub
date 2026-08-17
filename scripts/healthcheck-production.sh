#!/usr/bin/env bash
set -Eeuo pipefail

public_url="${DSHHUB_PUBLIC_URL:-https://dshhub.cn}"
api_url="${DSHHUB_API_PUBLIC_URL:-https://api.dshhub.cn}"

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

curl --fail --silent --show-error --max-time 10 "${public_url}/api/health" >/dev/null
curl --fail --silent --show-error --max-time 10 "${api_url}/health/live" >/dev/null
curl --fail --silent --show-error --max-time 10 "${api_url}/health/ready" >/dev/null

if [[ -n "${METRICS_TOKEN:-}" ]]; then
  metrics="$(curl --fail --silent --show-error --max-time 10 \
    -H "Authorization: Bearer ${METRICS_TOKEN}" "${api_url}/metrics")"
  grep -Eq '^dshhub_active_workers [1-9][0-9]*$' <<<"${metrics}"
fi

echo "DSH Hub production health check passed."
