#!/bin/sh
set -eu

BASE=/mnt/userdata/argon
APP=$BASE/app
WEB=/etc_ro/web
RUNTIME_DIR=/tmp/argon-runtime
RUNTIME_TARGET=$WEB/runtime
THEME_TARGET=$WEB/assets/layout-theme-default.css
STATUSD=$BASE/statusd.sh

is_argon_web_mounted() {
  busybox awk '$4=="/argon/app" && $5=="/etc_ro/web" {found=1} END {exit found?0:1}' /proc/self/mountinfo 2>/dev/null
}

is_argon_runtime_mounted() {
  busybox awk '$4=="/argon-runtime" && $5=="/etc_ro/web/runtime" {found=1} END {exit found?0:1}' /proc/self/mountinfo 2>/dev/null
}

[ -f "$APP/index.html" ] || exit 1

mkdir -p "$APP/runtime" "$RUNTIME_DIR"
[ -f "$STATUSD" ] && sh "$STATUSD" start || true

if ! is_argon_web_mounted; then
  grep -q ' /etc_ro/web/assets/layout-theme-default.css ' /proc/self/mountinfo 2>/dev/null && umount "$THEME_TARGET" || true
  mount --bind "$APP" "$WEB"
fi

is_argon_runtime_mounted || mount --bind "$RUNTIME_DIR" "$RUNTIME_TARGET"
echo "argon-cpe mounted" > /tmp/argon-cpe-boot.log
