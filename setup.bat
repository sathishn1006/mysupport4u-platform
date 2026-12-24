@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js 20+ is required.& exit /b 1)
where py >nul 2>nul || (echo Python 3.11+ is required.& exit /b 1)
node --version
py -3 --version
if not exist .env copy agency-workspace\marketing-agency-dashboard\.env.example .env
if not exist .venv py -3 -m venv .venv
call .venv\Scripts\activate.bat
python -m pip install --upgrade pip
python -m pip install -r agency-workspace\marketing-agency-dashboard\data-science\requirements.txt
call npm install
if not exist local-data mkdir local-data
echo Setup complete. Edit .env passwords, then run run.bat
endlocal
