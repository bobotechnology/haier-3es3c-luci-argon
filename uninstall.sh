#!/bin/sh
set -eu

ADB=${ADB:-adb}
REMOTE=/mnt/userdata/argon
PURGE=${1:-}

printf '%s\n' '[argon-cpe] 回滚 Web 根目录…'
"$ADB" shell "sh '$REMOTE/rollback.sh'"

if [ "$PURGE" = "--purge" ]; then
  printf '%s\n' '[argon-cpe] 清理新后台文件（保留旧主题 CSS）…'
  "$ADB" shell "rm -rf '$REMOTE/app' '$REMOTE/app.prev' '$REMOTE/app.new' '$REMOTE/hook-sbin' '$REMOTE/boot-hook'; rm -f '$REMOTE/apply.sh' '$REMOTE/rollback.sh' '$REMOTE/install-device.sh' '$REMOTE/statusd.sh' '$REMOTE/enable-boot-hook.sh' '$REMOTE/disable-boot-hook.sh' '$REMOTE/deploy.state'; sync"
fi

printf '%s\n' '[argon-cpe] 已恢复原后台：http://192.168.0.1/'
