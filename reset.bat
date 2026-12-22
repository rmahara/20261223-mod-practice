@echo off
setlocal
pushd "%~dp0" || exit /b 1
node setup.mjs reset
pause
popd
