@echo off
echo ===================================================
echo   UrduGuard Moderation Pipeline Bootstrapper
echo ===================================================
echo.

:: Check for Python
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python is not installed or not added to your PATH.
    echo Please install Python 3.8+ to run the NLP backend server.
    pause
    exit /b 1
)

:: Setup Python Virtual Environment
if not exist "backend\.venv" (
    echo [INFO] Creating Python virtual environment in backend\.venv...
    python -m venv backend\.venv
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to create virtual environment.
        pause
        exit /b 1
      )
)

echo [INFO] Activating virtual environment and installing requirements...
call backend\.venv\Scripts\pip install -r backend\requirements.txt
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install python dependencies.
    pause
    exit /b 1
)

echo.
echo [SUCCESS] Python environment is ready.
echo [INFO] Starting FastAPI API server on http://127.0.0.1:8000 in a new window...
start "UrduGuard API Server" cmd /k "echo Starting FastAPI backend... && cd backend && .venv\Scripts\python -m uvicorn main:app --reload --port 8000"

echo.
echo [INFO] Starting Vite React frontend server on http://localhost:3000...
echo [INFO] The browser should open automatically. If not, navigate to http://localhost:3000
echo.
npm run dev

pause
