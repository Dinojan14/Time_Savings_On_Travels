@echo off
title Time Savings on Travels - Standalone Master Admin
echo Starting Standalone Master Admin App on http://localhost:3002 ...
cd /d "%~dp0.."
start "" http://localhost:3002
node server/admin.mjs
pause
