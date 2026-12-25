@echo off
title MUSE Canvas
cd /d "%~dp0"
echo Open http://127.0.0.1:5173/signin-with-chatgpt?return_to=/ after the server is ready.
call npm run dev
pause
