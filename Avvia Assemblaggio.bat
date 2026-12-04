@echo off
title Assemblaggio PC - server locale
cd /d "%~dp0"
echo.
echo  Assemblaggio PC in avvio su http://localhost:8801
echo  Lascia aperta questa finestra mentre usi l'app. Chiudila per spegnere.
echo.
start "" http://localhost:8801/index.html
python -m http.server 8801 --bind 127.0.0.1
pause
