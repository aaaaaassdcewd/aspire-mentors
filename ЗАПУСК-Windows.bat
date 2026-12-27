@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Сначала установите Node.js с сайта https://nodejs.org (кнопка LTS), потом запустите этот файл снова. & start https://nodejs.org & pause & exit /b)
start "" http://localhost:3000
node server.js
pause
