#!/bin/sh
set -eu

BASE=/mnt/userdata/argon
STATE=$BASE/deploy.state
old=/sbin
[ -f "$STATE" ] && old=$(sed -n 's/^ORIGINAL_PATH_SH=//p' "$STATE" | head -n 1)
[ -n "$old" ] || old=/sbin
nv set path_sh="$old"
nv save
[ "$(nv get path_sh 2>/dev/null)" = "$old" ] || {
  echo "failed to persist path_sh" >&2
  exit 1
}
sync
echo "boot hook disabled: path_sh=$old"
