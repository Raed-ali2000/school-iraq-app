@echo off
chcp 65001 >nul
title نظام المدارس العراقية - الخادم المحلي

echo.
echo ╔══════════════════════════════════════════╗
echo ║   نظام إدارة المدارس العراقية           ║
echo ║   تشغيل الخادم المحلي...                ║
echo ╚══════════════════════════════════════════╝
echo.

cd /d "%~dp0"

if not exist node_modules (
    echo [!] تثبيت المكتبات...
    npm install
    echo.
)

echo [✓] بدء تشغيل الخادم على المنفذ 3000
echo [✓] افتح المتصفح على: http://localhost:3000
echo.

node server.js

pause
