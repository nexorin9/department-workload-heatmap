# 科室工作量晴雨表 - 启动脚本 (Windows)
# 使用方式: .\init.ps1

Write-Host "=== 科室工作量晴雨表 启动脚本 ===" -ForegroundColor Cyan

# 检查 node_modules 是否已安装
if (-not (Test-Path "node_modules")) {
    Write-Host "[1/3] 安装依赖..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "依赖安装失败" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "[1/3] 依赖已安装，跳过..." -ForegroundColor Green
}

Write-Host "[2/3] 编译 TypeScript..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "编译失败" -ForegroundColor Red
    exit 1
}

Write-Host "[3/3] 启动 Web 服务..." -ForegroundColor Yellow
Write-Host "服务地址: http://localhost:3000/web" -ForegroundColor Cyan
npm run web