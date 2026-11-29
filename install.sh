#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
ADB=${ADB:-adb}
REMOTE=/mnt/userdata/argon

say() { printf '%s\n' "[argon-cpe] $*"; }
die() { printf '%s\n' "[argon-cpe] ERROR: $*" >&2; exit 1; }

command -v "$ADB" >/dev/null 2>&1 || die "找不到 adb；可用 ADB=/path/to/adb 指定。"
[ -f "$ROOT/app/index.html" ] || die "安装包不完整：缺少 app/index.html。"
[ -f "$ROOT/app/assets/argon.png" ] && [ -f "$ROOT/app/assets/bg1.webp" ] || die "安装包不完整：缺少 Argon 资源。"

say "检查设备…"
[ "$("$ADB" get-state 2>/dev/null || true)" = "device" ] || die "ADB 设备未连接。"
"$ADB" shell 'id' 2>/dev/null | grep -q 'uid=0' || die "设备 shell 不是 root。"

# 上一轮升级留下的 app.prev 只供当次回滚；下次预检前先回收，
# 否则小容量 userdata 会因重复升级而被旧副本占满。
"$ADB" shell "rm -rf '$REMOTE/app.new' '$REMOTE/app.prev'"

need_kb=$(du -sk "$ROOT/app" | awk '{print $1}')
free_kb=$("$ADB" shell 'df -k /mnt/userdata 2>/dev/null' | tail -n 1 | tr -d '\r' | awk '{print $4}')
[ -n "$free_kb" ] || die "无法读取 /mnt/userdata 剩余空间。"
[ "$free_kb" -ge $((need_kb + 24)) ] || die "userdata 空间不足：需要约 $((need_kb + 24)) KiB，当前 ${free_kb} KiB。"

say "上传轻量后台（${need_kb} KiB）…"
"$ADB" shell "mkdir -p '$REMOTE/app.new' '$REMOTE/boot-hook'"
"$ADB" push "$ROOT/app/." "$REMOTE/app.new/" >/dev/null
"$ADB" push "$ROOT/device/apply.sh" "$REMOTE/apply.sh" >/dev/null
"$ADB" push "$ROOT/device/rollback.sh" "$REMOTE/rollback.sh" >/dev/null
"$ADB" push "$ROOT/device/install-device.sh" "$REMOTE/install-device.sh" >/dev/null
"$ADB" push "$ROOT/device/statusd.sh" "$REMOTE/statusd.sh" >/dev/null
"$ADB" push "$ROOT/device/enable-boot-hook.sh" "$REMOTE/enable-boot-hook.sh" >/dev/null
"$ADB" push "$ROOT/device/disable-boot-hook.sh" "$REMOTE/disable-boot-hook.sh" >/dev/null
"$ADB" push "$ROOT/device/boot-global.sh" "$REMOTE/boot-hook/global.sh" >/dev/null

say "原子切换 Web 根目录…"
if ! "$ADB" shell "sh '$REMOTE/install-device.sh'"; then
  say "切换失败，尝试自动回滚。"
  "$ADB" shell "sh '$REMOTE/rollback.sh'" >/dev/null 2>&1 || true
  die "安装失败，已执行回滚。"
fi

say "验证挂载与页面…"
"$ADB" shell "busybox awk '\$4==\"/argon/app\" && \$5==\"/etc_ro/web\" {web=1} \$4==\"/argon-runtime\" && \$5==\"/etc_ro/web/runtime\" {runtime=1} END {exit !(web&&runtime)}' /proc/self/mountinfo && grep -q '<title>Argon · WIFIAdmin</title>' /etc_ro/web/index.html && test -s /tmp/argon-runtime/status.json" || die "设备端校验失败。"

if command -v curl >/dev/null 2>&1; then
  n=0
  while [ "$n" -lt 5 ]; do
    if curl -fsS --max-time 3 'http://192.168.0.1/index.html?v=argon-luci' 2>/dev/null | grep -q '<title>Argon · WIFIAdmin</title>' && \
       curl -fsS --max-time 3 'http://192.168.0.1/runtime/status.json' 2>/dev/null | grep -q '"hostname"'; then
      say "安装完成：http://192.168.0.1/"
      exit 0
    fi
    n=$((n + 1)); sleep 1
  done
  say "设备端已安装；HTTP 探测暂未成功，请手动刷新 http://192.168.0.1/。"
else
  say "安装完成：http://192.168.0.1/"
fi
