@echo off
setlocal
cd /d "%~dp0"
if not exist .env (echo Missing .env. Run setup.bat first.& exit /b 1)
for /f "usebackq tokens=1,* delims==" %%A in (".env") do if not "%%A"=="" if not "%%A:~0,1"=="#" set "%%A=%%B"
if not exist local-data mkdir local-data
if exist .venv\Scripts\python.exe set "PYTHON_EXECUTABLE=%CD%\.venv\Scripts\python.exe"
node agency-workspace\marketing-agency-dashboard\server.mjs
endlocal
