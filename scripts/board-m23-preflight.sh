#!/bin/bash
# M23 只读预检：不打开串口、不上传、不擦除、不 repack。
set -euo pipefail
PORT="${1:-}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BIN="$ROOT/firmware/.pio/build/nature_atom/firmware.bin"
[ "$PORT" = "/dev/cu.usbmodem14401" ] || {
  echo "拒绝：必须显式指定已核实的 ESP32 /dev/cu.usbmodem14401；不操作 14301" >&2
  exit 1
}
[ -c "$PORT" ] || { echo "目标串口不存在：$PORT" >&2; exit 1; }
[ -s "$BIN" ] || { echo "固件缺失：$BIN" >&2; exit 1; }
SOURCES=(
  firmware/include/JourneyLogic.h
  firmware/include/JourneyScreen.h
  firmware/include/JourneySyncLogic.h
  firmware/include/Journey.h
  firmware/src/Journey.cpp
  firmware/src/Display.cpp
  firmware/src/Network.cpp
  firmware/src/main.cpp
)
for source in "${SOURCES[@]}"; do
  [ "$BIN" -nt "$ROOT/$source" ] || {
    echo "固件不是最新：请先重新编译，源码较新的是 $source" >&2
    exit 1
  }
done
APP_FOUND=false
while IFS=, read -r name type subtype offset size flags; do
  if [ "$name" = "app0" ] && [ "$type" = "app" ]; then
    echo "app 分区目标：$name ($subtype)，offset=${offset}，size=$size"
    [ "$offset" = "0x10000" ] || { echo "app0 offset 异常，停止" >&2; exit 1; }
    APP_FOUND=true
  fi
done < "$ROOT/firmware/partitions.csv"
[ "$APP_FOUND" = true ] || { echo "未找到 app0 分区" >&2; exit 1; }
echo "目标串口：${PORT}（仅存在性检查，未打开、未写入）"
echo "预检通过：串口、固件新鲜度和 app0 目标符合要求"
echo "outbox/WAV 板内基线仍需另行只读取得；本脚本不判定保护数据完整，也未授权烧录"
