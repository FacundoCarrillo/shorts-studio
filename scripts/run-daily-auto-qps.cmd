@echo off
cd /d "C:\Users\Usuario\Desktop\github\shorts-studio"
for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd"') do set TODAY=%%i
if not exist logs mkdir logs
call npm run daily-auto:qps >> "logs\scheduler-qps-%TODAY%.log" 2>&1
