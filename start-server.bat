@echo off
cd /d "%~dp0"
title CodePulse AI Server
echo Starting CodePulse AI at httpi://localhost:5173
node server.js
pause
