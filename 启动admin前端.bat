@echo off
rem ============================================================
rem  Start shiguang-bookstore-admin dev server (npm run dev)
rem  Close this window to stop the dev server.
rem ============================================================
cd /d "%~dp0shiguang-bookstore-admin"
set "PATH=D:\Èí¼þ\node;%PATH%"
title shiguang-bookstore-admin (npm run dev)
call npm run dev
echo.
echo [dev server stopped, press any key to close]
pause >nul
