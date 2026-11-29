#!/bin/sh
set -eu

BASE=/mnt/userdata/argon
WEB=/etc_ro/web
RUNTIME_TARGET=$WEB/runtime
STATE=$BASE/deploy.state
THEME=$BASE/layout-theme-default.css
THEME_TARGET=$WEB/assets/layout-theme-default.css
HOOK=$BASE/hook-sbin
STATUSD=$BASE/statusd.sh

is_argon_web_mounted() {
  busybox awk '$4=="/argon/app" && $5=="/etc_ro/web" {found=1} END {exit found?0:1}' /proc/self/mountinfo 2>/dev/null
}

is_argon_runtime_mounted() {
  busybox awk '$4=="/argon-runtime" && $5=="/etc_ro/web/runtime" {found=1} END {exit found?0:1}' /proc/self/mountinfo 2>/dev/null
}

[ -f "$STATUSD" ] && sh "$STATUSD" stop >/dev/null 2>&1 || true

if [ "$(nv get path_sh 2>/dev/null || true)" = "$HOOK" ]; then
  old=/sbin
  [ -f "$STATE" ] && old=$(sed -n 's/^ORIGINAL_PATH_SH=//p' "$STATE" | head -n 1)
  [ -n "$old" ] || old=/sbin
  nv set path_sh="$old"
  nv save
fi

is_argon_runtime_mounted && umount "$RUNTIME_TARGET" || true
is_argon_web_mounted && umount "$WEB" || true
grep -q ' /etc_ro/web/assets/layout-theme-default.css ' /proc/self/mountinfo 2>/dev/null && umount "$THEME_TARGET" || true

theme_was=0
[ -f "$STATE" ] && theme_was=$(sed -n 's/^THEME_WAS_MOUNTED=//p' "$STATE" | head -n 1)
if [ "$theme_was" = "1" ] && [ -f "$THEME" ]; then
  mount --bind "$THEME" "$THEME_TARGET"
fi

sync
echo "original web restored"
