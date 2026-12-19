@echo off
setlocal
pushd "%~dp0" || exit /b 1
node reset.mjs
set "status=%errorlevel%"
if not "%status%"=="0" echo Reset stopped. Check the message above.
popd
pause
exit /b %status%
