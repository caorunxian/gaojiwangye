@echo off
rem ============================================
rem  姓名：【caorunxian】 | 学号：【24001010213】
rem  时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
rem  作用：启动后端服务（端口 213）并打开首页
rem ============================================
chcp 65001 >nul
cd /d %~dp0backend

if not exist "node_modules" (
  echo 正在安装依赖...
  call npm install
)

if not exist "db\crx.db" (
  echo 正在初始化数据库...
  call npm run seed
)

echo 正在启动后端服务（端口 213）...
start "crx-backend" cmd /c "npm start"

set CRX_RETRY=0
:crx_wait
timeout /t 1 /nobreak >nul
powershell -NoProfile -Command "try { Invoke-WebRequest http://localhost:213/api/health -UseBasicParsing | Out-Null; exit 0 } catch { exit 1 }" >nul 2>&1
if %errorlevel%==0 goto crx_ready
set /a CRX_RETRY+=1
if %CRX_RETRY% LSS 30 goto crx_wait
echo 服务启动超时，请检查依赖是否安装完成。
pause
exit /b 1

:crx_ready
echo 服务已就绪，正在打开 http://localhost:213 ...
start "" http://localhost:213
echo 服务在标题为 crx-backend 的窗口中运行，可关闭本窗口。
pause
