@echo off
setlocal
pushd "%~dp0" || exit /b 1
echo Claude Code: /invoice plain or /invoice
node start.mjs
if errorlevel 1 pause
popd
