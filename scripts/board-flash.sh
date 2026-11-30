#!/bin/bash
# 烧录现有固件到 ESP32-S3-ePaper-3.97（复用，不重写）
set -e
PIO="$HOME/.platformio/penv/bin/python"
WRAP="$(cd "$(dirname "$0")" && pwd)/pio-run.py"
PORT="${1:-}"
[ -n "$PORT" ] || { echo "必须显式指定板子串口：bash scripts/board-flash.sh /dev/cu.usbmodem14401"; exit 1; }
[ "$PORT" = "/dev/cu.usbmodem14401" ] || { echo "拒绝：只允许已核实的 ESP32 /dev/cu.usbmodem14401；不操作 14301"; exit 1; }
[ -x "$PIO" ] || { echo "PlatformIO 未就绪：$PIO"; exit 1; }
echo "烧录到 $PORT ..."
cd "$(dirname "$0")/../firmware"
"$PIO" "$WRAP" run -t upload --upload-port "$PORT"
echo "烧录完成。下一步：bash scripts/board-provision.sh $PORT"