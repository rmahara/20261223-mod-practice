@echo off
setlocal
pushd "%~dp0" || exit /b 1
echo Claude Code: /locking plain or /locking
node start.mjs
if errorlevel 1 pause
popd
