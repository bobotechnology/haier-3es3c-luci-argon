#!/bin/sh
# Optional reversible boot hook. This file replaces only nv:path_sh/global.sh,
# then sources the immutable original implementation so network functions remain intact.

BASE=/mnt/userdata/argon
APP=$BASE/app
WEB=/etc_ro/web
RUNTIME_DIR=/tmp/argon-runtime
RUNTIME_TARGET=$WEB/runtime
STATUSD=$BASE/statusd.sh

is_argon_web_mounted() {
  busybox awk '$4=="/argon/app" && $5=="/etc_ro/web" {found=1} END {exit found?0:1}' /proc/self/mountinfo 2>/dev/null
}

is_argon_runtime_mounted() {
  busybox awk '$4=="/argon-runtime" && $5=="/etc_ro/web/runtime" {found=1} END {exit found?0:1}' /proc/self/mountinfo 2>/dev/null
}

if [ -f "$APP/index.html" ]; then
  mkdir -p "$APP/runtime" "$RUNTIME_DIR"
  [ -f "$STATUSD" ] && sh "$STATUSD" start || true
fi

if [ -f "$APP/index.html" ] && ! is_argon_web_mounted; then
  grep -q ' /etc_ro/web/assets/layout-theme-default.css ' /proc/self/mountinfo 2>/dev/null && umount "$WEB/assets/layout-theme-default.css" || true
  mount --bind "$APP" "$WEB" 2>/tmp/argon-cpe-boot.log || true
fi

if is_argon_web_mounted && ! is_argon_runtime_mounted; then
  mount --bind "$RUNTIME_DIR" "$RUNTIME_TARGET" 2>>/tmp/argon-cpe-boot.log || true
fi

. /sbin/global.sh
