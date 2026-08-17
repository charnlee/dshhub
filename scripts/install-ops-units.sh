#!/usr/bin/env bash
set -Eeuo pipefail

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run this installer as root." >&2
  exit 1
fi

project_dir="${DSHHUB_PROJECT_DIR:-/opt/dshhub}"
install -m 0644 "${project_dir}/ops/systemd/dshhub-backup.service" /etc/systemd/system/
install -m 0644 "${project_dir}/ops/systemd/dshhub-backup.timer" /etc/systemd/system/
install -m 0644 "${project_dir}/ops/systemd/dshhub-healthcheck.service" /etc/systemd/system/
install -m 0644 "${project_dir}/ops/systemd/dshhub-healthcheck.timer" /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now dshhub-backup.timer dshhub-healthcheck.timer
systemctl start dshhub-backup.service dshhub-healthcheck.service
systemctl --no-pager status dshhub-backup.timer dshhub-healthcheck.timer
