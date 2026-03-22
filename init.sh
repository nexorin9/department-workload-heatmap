#!/bin/bash
# 科室工作量晴雨表 - 启动脚本 (Linux/Mac)
# 使用方式: ./init.sh

echo "=== 科室工作量晴雨表 启动脚本 ==="

# 检查 node_modules 是否已安装
if [ ! -d "node_modules" ]; then
    echo "[1/3] 安装依赖..."
    npm install
else
    echo "[1/3] 依赖已安装，跳过..."
fi

echo "[2/3] 编译 TypeScript..."
npm run build

echo "[3/3] 启动 Web 服务..."
echo "服务地址: http://localhost:3000/web"
npm run web