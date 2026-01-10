@echo off
echo 🚀 Building and Running Constelli Signals Suite Backend API
echo ==========================================================

REM Check if .NET is installed
dotnet --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ .NET SDK is not installed. Please install .NET 8.0 SDK first.
    pause
    exit /b 1
)

REM Check .NET version
for /f "tokens=*" %%i in ('dotnet --version') do set DOTNET_VERSION=%%i
echo ✅ .NET version: %DOTNET_VERSION%

REM Navigate to the API project directory
cd ConstelliAPI

echo.
echo 📦 Restoring NuGet packages...
dotnet restore
if %errorlevel% neq 0 (
    echo ❌ Failed to restore packages
    pause
    exit /b 1
)

echo.
echo 🔨 Building the project...
dotnet build
if %errorlevel% neq 0 (
    echo ❌ Build failed
    pause
    exit /b 1
)

echo.
echo ✅ Build successful!
echo.
echo 🌐 Starting the API...
echo    - API will be available at: https://localhost:7000/api
echo    - Swagger UI will be available at: https://localhost:7000/swagger
echo.
echo Press Ctrl+C to stop the application
echo.

REM Run the application
dotnet run

pause 