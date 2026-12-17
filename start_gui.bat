@echo off
cd /d "%~dp0"
start "" http://127.0.0.1:8080
python gui\server.py --host 127.0.0.1 --port 8080
pause
