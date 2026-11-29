#!/bin/sh
set -eu

BASE=/mnt/userdata/argon
APP=$BASE/app
NEW=$BASE/app.new
OLD=$BASE/app.prev
STATE=$BASE/deploy.state
THEME=$BASE/layout-theme-default.css
THEME_TARGET=/etc_ro/web/assets/layout-theme-default.css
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

[ -f "$NEW/index.html" ] && [ -f "$NEW/app.css" ] && [ -f "$NEW/app.js" ] && [ -f "$NEW/assets/argon.png" ] && [ -f "$STATUSD" ] || {
  echo "staged app is incomplete" >&2
  exit 1
}

if [ ! -f "$STATE" ]; then
  theme_mounted=0
  grep -q ' /argon/layout-theme-default.css /etc_ro/web/assets/layout-theme-default.css ' /proc/self/mountinfo 2>/dev/null && theme_mounted=1
  {
    echo "THEME_WAS_MOUNTED=$theme_mounted"
    echo "ORIGINAL_PATH_SH=$(nv get path_sh 2>/dev/null || echo /sbin)"
  } > "$STATE"
fi

# Unmount nested mounts before their parent when upgrading.
is_argon_runtime_mounted && umount "$RUNTIME_TARGET" || true
is_argon_web_mounted && umount "$WEB" || true
grep -q ' /etc_ro/web/assets/layout-theme-default.css ' /proc/self/mountinfo 2>/dev/null && umount "$THEME_TARGET" || true

rm -rf "$OLD"
[ -d "$APP" ] && mv "$APP" "$OLD"

if ! mv "$NEW" "$APP"; then
  [ -d "$OLD" ] && mv "$OLD" "$APP"
  [ -f "$THEME" ] && mount --bind "$THEME" "$THEME_TARGET" || true
  exit 1
fi

# Runtime values live in tmpfs: no five-second writes touch the tiny JFFS2
# userdata partition. A nested bind keeps GoAhead on a normal static path.
mkdir -p "$APP/runtime" "$RUNTIME_DIR"
chmod 755 "$STATUSD"
sh "$STATUSD" stop >/dev/null 2>&1 || true
sh "$STATUSD" start

if ! mount --bind "$APP" "$WEB"; then
  rm -rf "$APP"
  [ -d "$OLD" ] && mv "$OLD" "$APP"
  [ -f "$THEME" ] && mount --bind "$THEME" "$THEME_TARGET" || true
  exit 1
fi

if ! mount --bind "$RUNTIME_DIR" "$RUNTIME_TARGET"; then
  umount "$WEB" || true
  sh "$STATUSD" stop >/dev/null 2>&1 || true
  rm -rf "$APP"
  [ -d "$OLD" ] && mv "$OLD" "$APP"
  [ -f "$THEME" ] && mount --bind "$THEME" "$THEME_TARGET" || true
  exit 1
fi

chmod 755 "$BASE" "$APP" "$APP/runtime" "$RUNTIME_DIR"
chmod 644 "$APP/index.html" "$APP/app.css" "$APP/app.js"
chmod 755 "$APP/assets"
chmod 644 "$APP/assets/"*
sync
echo "argon-cpe mounted"
