#!/bin/bash
# 用法: ./shot.sh 页面.html 输出名 [查询参数]
C="/c/Program Files/Google/Chrome/Application/chrome.exe"
DIR=$(cygpath -m "$(pwd)")
"$C" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=1600,1000 \
  --virtual-time-budget=1500 --screenshot="$DIR/$2.png" "file:///$DIR/$1${3:+?$3}" 2>/dev/null
