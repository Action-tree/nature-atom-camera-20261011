#!/bin/bash
# 板子 WiFi/服务器/连接码 配网脚本（由家庭成员本机运行；助手不代跑）
# 用法: ./provision-board.sh <WiFi名> <服务器URL> <32位hex连接码>
# 红线：WiFi 密码只在本脚本进程内存在，read -s 不回显、不写入任何文件/日志/聊天。
set -euo pipefail
SSID="${1:?用法: provision-board.sh <WiFi名> <服务器URL> <32位hex连接码>}"
SERVER="${2:?缺少服务器URL，如 http://192.168.x.x:5173}"
CODE="${3:?缺少32位hex连接码}"
case "$SERVER" in http://*|https://*) ;; *) echo "server 需以 http:// 或 https:// 开头"; exit 1;; esac
[[ "$CODE" =~ ^[a-f0-9]{32}$ ]] || { echo "连接码须为32位hex"; exit 1; }
printf '请输入家庭WiFi密码（输入不回显）: '
read -s WIFI_PASSWORD
echo
PY=/Users/gaomai/.platformio/penv/bin/python
"$PY" - "$SSID" "$SERVER" "$CODE" "$WIFI_PASSWORD" <<'EOF'
import json, sys, time
import serial
ssid, server, code, password = sys.argv[1:5]
payload = json.dumps({"ssid": ssid, "password": password, "server": server, "code": code}, ensure_ascii=False)
port = serial.Serial('/dev/cu.usbmodem14401', 115200, timeout=2)
port.write((payload + '\n').encode())
print('配置已发送，等待板子确认（密码不回显、不打印）...')
deadline = time.time() + 25
seen = b''
while time.time() < deadline:
    chunk = port.read(256)
    if chunk:
        seen += chunk
        if b'Configuration saved' in seen:
            print('Configuration saved; restarting. Credentials not echoed.')
            break
else:
    print('25秒内未见确认行。板子最近串口输出（不含密码）：')
    print(seen.decode('utf-8', 'replace')[-500:])
EOF
