#!/usr/bin/env python3
# PlatformIO 包装：把硬编码的 10 秒连接超时调大，容忍慢速 GitHub 下载。
# 不改项目文件、不改 site-packages；仅运行时覆盖模块全局。
# 用法：~/.platformio/penv/bin/python scripts/pio-run.py run [-t upload --upload-port PORT]
import sys
import platformio.http as _h
_h.__default_requests_timeout__ = (60, 600)  # (connect, read)
from platformio.__main__ import main
sys.argv = ["platformio"] + sys.argv[1:]
main()