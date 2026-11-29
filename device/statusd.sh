#!/bin/sh

PIDFILE=/tmp/argon-statusd.pid
OUTDIR=/tmp/argon-runtime
OUT=$OUTDIR/status.json
LOG=/tmp/argon-statusd.log
CPU_PREV=$OUTDIR/cpu.prev

json_escape() {
  printf '%s' "$1" | busybox sed 's/\\/\\\\/g; s/"/\\"/g'
}

write_status() {
  busybox mkdir -p "$OUTDIR"
  set -- $(busybox cat /proc/uptime 2>/dev/null)
  uptime_seconds=${1%%.*}
  set -- $(busybox cat /proc/loadavg 2>/dev/null)
  load_1=${1:-0}; load_5=${2:-0}; load_15=${3:-0}; load_tasks=${4:-0/0}
  set -- $(busybox awk '/^cpu /{total=0; for(i=2;i<=NF;i++) total+=$i; print total, $5+$6; exit}' /proc/stat)
  cpu_total=${1:-0}; cpu_idle=${2:-0}; cpu_percent=0
  if [ -f "$CPU_PREV" ]; then
    set -- $(busybox cat "$CPU_PREV" 2>/dev/null)
    prev_total=${1:-0}; prev_idle=${2:-0}
    cpu_percent=$(busybox awk -v total="$cpu_total" -v idle="$cpu_idle" -v ptotal="$prev_total" -v pidle="$prev_idle" 'BEGIN { dt=total-ptotal; di=idle-pidle; if (dt>0) printf "%.1f", (dt-di)*100/dt; else print "0.0" }')
  fi
  printf '%s %s\n' "$cpu_total" "$cpu_idle" > "$CPU_PREV"
  mem_total=$(busybox awk '/^MemTotal:/{print $2}' /proc/meminfo)
  mem_free=$(busybox awk '/^MemFree:/{print $2}' /proc/meminfo)
  mem_buffers=$(busybox awk '/^Buffers:/{print $2}' /proc/meminfo)
  mem_cached=$(busybox awk '/^Cached:/{print $2}' /proc/meminfo)
  # This vendor shell is built without POSIX arithmetic expansion support.
  # Keep the helper compatible by doing the tiny sum in BusyBox awk.
  mem_available=$(busybox awk -v free="${mem_free:-0}" -v buffers="${mem_buffers:-0}" -v cached="${mem_cached:-0}" 'BEGIN { printf "%.0f", free + buffers + cached }')
  hostname=$(busybox cat /proc/sys/kernel/hostname 2>/dev/null)
  kernel=$(busybox uname -r 2>/dev/null)
  model=$(nv get product_model 2>/dev/null)
  [ -n "$model" ] || model=$(nv get zcgmm 2>/dev/null)
  firmware=$(nv get cr_version 2>/dev/null)
  local_time=$(busybox date '+%Y-%m-%d %H:%M:%S %Z' 2>/dev/null)
  arp_json=$(busybox awk 'NR>1 && $3=="0x2" && $4!="00:00:00:00:00:00" { if (seen++) printf ","; printf "{\"ip\":\"%s\",\"mac\":\"%s\",\"device\":\"%s\"}", $1, tolower($4), $6 }' /proc/net/arp 2>/dev/null)
  tmp="${OUT}.$$"
  {
    printf '{'
    printf '"hostname":"%s",' "$(json_escape "$hostname")"
    printf '"model":"%s",' "$(json_escape "$model")"
    printf '"firmware":"%s",' "$(json_escape "$firmware")"
    printf '"kernel":"%s",' "$(json_escape "$kernel")"
    printf '"local_time":"%s",' "$(json_escape "$local_time")"
    printf '"uptime_seconds":%s,' "${uptime_seconds:-0}"
    printf '"cpu_percent":%s,' "${cpu_percent:-0}"
    printf '"load_1":%s,"load_5":%s,"load_15":%s,"load_tasks":"%s",' "$load_1" "$load_5" "$load_15" "$(json_escape "$load_tasks")"
    printf '"mem_total_kb":%s,"mem_free_kb":%s,"mem_available_kb":%s,' "${mem_total:-0}" "${mem_free:-0}" "$mem_available"
    printf '"arp":[%s]' "$arp_json"
    printf '}\n'
  } > "$tmp" && busybox mv "$tmp" "$OUT"
}

case "${1:-start}" in
  start)
    if [ -f "$PIDFILE" ]; then
      pid=$(busybox cat "$PIDFILE" 2>/dev/null)
      [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null && exit 0
    fi
    # adbd closes the controlling shell after installation. Ignore HUP before
    # forking so the sampler remains alive without a nohup/setsid applet.
    trap '' HUP
    busybox mkdir -p "$OUTDIR"
    "$0" run >>"$LOG" 2>&1 &
    echo $! > "$PIDFILE"
    ;;
  stop)
    if [ -f "$PIDFILE" ]; then
      pid=$(busybox cat "$PIDFILE" 2>/dev/null)
      [ -n "$pid" ] && kill "$pid" 2>/dev/null || true
    fi
    busybox rm -f "$PIDFILE" "$OUT" "$CPU_PREV"
    ;;
  once)
    write_status
    ;;
  run)
    trap '' HUP
    echo $$ > "$PIDFILE"
    # An upgrade can stop an old sampler and start a new one almost at once.
    # Only remove the pidfile if it still belongs to this process.
    trap 'current=$(busybox cat "$PIDFILE" 2>/dev/null); [ "$current" = "$$" ] && busybox rm -f "$PIDFILE"; trap - INT TERM; exit 0' INT TERM
    while :; do write_status; busybox sleep 5; done
    ;;
  *)
    echo "usage: $0 {start|stop|once|run}" >&2
    exit 2
    ;;
esac
