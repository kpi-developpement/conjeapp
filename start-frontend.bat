@echo off
cd /d "%~dp0frontend"
echo Demarrage du frontend Next.js (http://localhost:3000)...
call npm run dev
pause
