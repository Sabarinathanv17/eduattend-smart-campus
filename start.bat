@echo off
echo ============================================
echo  EduAttend - Full Stack College Management
echo ============================================
start "Django Backend" cmd /c "cd /d %~dp0backend && py manage.py runserver 127.0.0.1:8000"
start "React Frontend" cmd /c "cd /d %~dp0frontend && npm run dev"
echo Frontend: http://localhost:5173
echo Backend:  http://127.0.0.1:8000/api/
pause
