@echo off
REM Solkair Launcher Installer Build Script
REM This script builds the complete installer with all documentation and integration files

echo ========================================
echo Solkair Launcher Installer Builder
echo ========================================
echo.
echo This will build:
echo - Spotify integration
echo - Discord integration
echo - Legal documents
echo - 10+ documentation files
echo - Windows installer (.exe)
echo.

REM Check if in correct directory
if not exist "d:\Solkair Client\packages\launcher-desktop\package.json" (
    echo Error: Not in correct directory
    echo Please run from: d:\Solkair Client
    exit /b 1
)

echo [1/5] Installing dependencies...
call npm install
if %errorlevel% neq 0 (
    echo Error during npm install
    exit /b 1
)
echo ✓ Dependencies installed

echo.
echo [2/5] Compiling TypeScript...
cd packages\launcher-desktop
call npm run build:electron
if %errorlevel% neq 0 (
    echo Error during TypeScript compilation
    exit /b 1
)
echo ✓ TypeScript compiled

echo.
echo [3/5] Type checking...
call npm run typecheck
if %errorlevel% neq 0 (
    echo Error during type checking
    exit /b 1
)
echo ✓ Type check passed

echo.
echo [4/5] Building Vite and assets...
call npm run build
if %errorlevel% neq 0 (
    echo Error during Vite build
    exit /b 1
)
echo ✓ Vite build complete

echo.
echo [5/5] Creating Windows Installer...
call npm run dist:win
if %errorlevel% neq 0 (
    echo Error during installer creation
    exit /b 1
)
echo ✓ Installer created

echo.
echo ========================================
echo ✓ BUILD COMPLETE
echo ========================================
echo.
echo Installer location:
echo   release\Solkair Launcher Setup 0.1.0.exe
echo.
echo Included files:
echo   - Spotify integration (modular, documented)
echo   - Discord integration
echo   - 10+ documentation files in docs\
echo   - Privacy Policy and Terms of Service
echo   - All branding assets
echo.
echo Next steps:
echo   1. Test the installer:
echo      "release\Solkair Launcher Setup 0.1.0.exe"
echo.
echo   2. Verify files installed:
echo      dir "C:\Program Files\Solkair Launcher\"
echo.
echo   3. Launch and test:
echo      "C:\Program Files\Solkair Launcher\Solkair Launcher.exe"
echo.
echo ========================================

pause
