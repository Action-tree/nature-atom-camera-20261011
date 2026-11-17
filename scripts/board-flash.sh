#!/bin/bash
# 烧录现有固件到 ESP32-S3-ePaper-3.97（复用，不重写）
set -e
PIO="$HOME/.platformio/penv/bin/python"
WRAP="$(cd "$(dirname "$0")" && pwd)/pio-run.py"
PORT="${1:-$(ls /dev/cu.usbmodem* 2>/dev/null | head -1)}"
[ -z "$PORT" ] && { echo "未找到板子串口（cu.usbmodem*）。检查数据线/电源。"; exit 1; }
[ -x "$PIO" ] || { echo "PlatformIO 未就绪：$PIO"; exit 1; }
echo "烧录到 $PORT ..."
cd "$(dirname "$0")/../firmware"
"$PIO" "$WRAP" run -t upload --upload-port "$PORT"
echo "烧录完成。下一步：bash scripts/board-provision.sh $PORT"