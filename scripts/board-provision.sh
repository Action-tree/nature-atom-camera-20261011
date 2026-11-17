#!/bin/bash
# 板子配网：本地静默输入 WiFi 密码（不进聊天），生成任务凭证，经串口下发。
# 用法：bash scripts/board-provision.sh [port]
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORT="${1:-$(ls /dev/cu.usbmodem* 2>/dev/null | head -1)}"
[ -z "$PORT" ] && { echo "未找到板子串口"; exit 1; }
LAN_IP="$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1)"
SERVER="http://${LAN_IP}:5173"
curl -s -o /dev/null -w "服务可达性 HTTP %{http_code}\n" "http://127.0.0.1:5173/" || { echo "先起服务：npm run dev"; exit 1; }

read -r -p "板子要加入的 WiFi 名称（SSID，须与本机同网段）: " SSID
read -r -s -p "WiFi 密码（静默输入，不回显不进聊天）: " PASSWORD; echo
[ -z "$SSID" ] && { echo "SSID 不能为空"; exit 1; }

CODE="$(cd "$ROOT" && node --input-type=module -e "
import {taskPack} from './src/logic.js';
const pack=taskPack('上海','park','鸟怎样落脚？');
const r=await fetch('http://127.0.0.1:5173/api/device/queue',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pack})});
if(!r.ok){console.error('queue failed '+r.status);process.exit(1);}
const j=await r.json();console.log(j.code);
")"
[ -z "$CODE" ] && { echo "凭证生成失败"; exit 1; }
echo "任务凭证 code=${CODE}（6小时有效）；server=${SERVER}"

stty -f "$PORT" 115200 raw -echo 2>/dev/null || true
SSID="$SSID" PASSWORD="$PASSWORD" SERVER="$SERVER" CODE="$CODE" PORT="$PORT" python3 - <<'PY'
import os,termios,time,json,sys
port=os.environ["PORT"]
line=json.dumps({"ssid":os.environ["SSID"],"password":os.environ["PASSWORD"],"server":os.environ["SERVER"],"code":os.environ["CODE"]},ensure_ascii=False)+"\n"
fd=os.open(port,os.O_RDWR|os.O_NOCTTY|os.O_NONBLOCK)
a=termios.tcgetattr(fd)
a[0]=0;a[1]=0;a[2]=termios.CS8|termios.CREAD|termios.CLOCAL;a[3]=0
a[4]=termios.B115200;a[5]=termios.B115200
a[6][termios.VMIN]=0;a[6][termios.VTIME]=5
termios.tcsetattr(fd,termios.TCSANOW,a)
time.sleep(0.3)
os.write(fd,line.encode())
print("已下发配网 JSON，等待板子回应（最多12秒）...")
buf=b"";end=time.time()+12
while time.time()<end:
    try:
        d=os.read(fd,256)
        if d: buf+=d; sys.stdout.write(d.decode(errors="replace")); sys.stdout.flush()
        if b"Configuration saved" in buf or b"READY" in buf: break
    except BlockingIOError: pass
    time.sleep(0.2)
os.close(fd)
print("\n配网结束。板子将重启并联网领取任务。")
PY
echo "验证：curl -s http://127.0.0.1:5173/api/device/${CODE}/status"