#!/bin/sh
set -eu

BASE=/mnt/userdata/argon
HOOK=$BASE/hook-sbin
STATE=$BASE/deploy.state

mkdir -p "$HOOK"
rm -f "$HOOK"/*
for f in /sbin/*; do
  name=${f##*/}
  [ "$name" = "global.sh" ] && continue
  ln -s "$f" "$HOOK/$name"
done
cp "$BASE/boot-hook/global.sh" "$HOOK/global.sh"
chmod 755 "$HOOK/global.sh"

if [ ! -f "$STATE" ]; then
  {
    echo "THEME_WAS_MOUNTED=0"
    echo "ORIGINAL_PATH_SH=$(nv get path_sh 2>/dev/null || echo /sbin)"
  } > "$STATE"
fi

nv set path_sh="$HOOK"
nv save
[ "$(nv get path_sh 2>/dev/null)" = "$HOOK" ] || {
  echo "failed to persist path_sh" >&2
  exit 1
}
sync
echo "boot hook enabled: $HOOK"
