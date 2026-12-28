#!/bin/zsh
cd "$(dirname "$0")"
if command -v node >/dev/null 2>&1; then
  (sleep 1 && open "http://127.0.0.1:8843/campus/") &
  exec node serve.mjs
elif command -v python3 >/dev/null 2>&1; then
  echo "正在使用 Python 启动本地服务：http://127.0.0.1:8843/campus/"
  (sleep 1 && open "http://127.0.0.1:8843/campus/") &
  exec python3 -m http.server 8843 --bind 127.0.0.1 --directory web
else
  echo "未找到 node 或 python3，请安装其中任一环境后运行。"
  read -k 1
fi
