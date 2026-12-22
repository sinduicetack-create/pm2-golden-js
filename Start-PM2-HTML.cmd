@echo off
rem PM2 HTML preview launcher: serves the project over http://127.0.0.1 and auto-loads the local ISO.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js not found. Please install Node.js 20 or newer.
  pause
  exit /b 1
)
node webtest\serve-local.cjs
pause
