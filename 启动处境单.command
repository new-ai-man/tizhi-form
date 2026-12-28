#!/bin/bash
# 双击启动本地页面：优先 8765，被占就顺延
cd "$(dirname "$0")" || exit 1
PORT=8765
while lsof -iTCP:"$PORT" -sTCP:LISTEN -P -n >/dev/null 2>&1; do PORT=$((PORT+1)); done
URL="http://127.0.0.1:$PORT/"
echo "体制内处境单：$URL"
echo "关掉这个终端窗口或按 Ctrl+C 停止。"
(sleep 0.6; open "$URL") &
exec python3 -m http.server "$PORT" --bind 127.0.0.1
