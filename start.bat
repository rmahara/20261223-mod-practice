@echo off
setlocal
pushd "%~dp0" || exit /b 1
start "" http://127.0.0.1:41224
node app\server.mjs
if errorlevel 1 pause
popd
