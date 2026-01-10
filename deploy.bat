@echo off
echo 🚀 Constelli Signals Suite - Deployment Script
echo ==============================================

REM Build the application
echo 📦 Building application...
call npm run build

if %errorlevel% neq 0 (
    echo ❌ Build failed! Please check for errors.
    pause
    exit /b 1
)

echo ✅ Build completed successfully!

REM Create deployment package
echo 📁 Creating deployment package...
if exist deployment-package rmdir /s /q deployment-package
mkdir deployment-package
xcopy dist\* deployment-package\ /E /I /Y

echo ✅ Deployment package created!

echo.
echo 🌐 Deployment Options:
echo ======================
echo 1. Netlify (Recommended):
echo    - Go to https://netlify.com
echo    - Drag and drop the 'deployment-package' folder
echo    - Your app will be live instantly!
echo.
echo 2. Vercel:
echo    - Go to https://vercel.com
echo    - Import the 'deployment-package' folder
echo    - Deploy automatically!
echo.
echo 3. Traditional Web Server:
echo    - Upload contents of 'deployment-package' to your web server
echo    - Ensure .htaccess is included for Apache servers
echo.
echo 4. GitHub Pages:
echo    - Create a new repository
echo    - Upload contents of 'deployment-package'
echo    - Enable GitHub Pages in settings
echo.

echo 📋 Post-Deployment Checklist:
echo ============================
echo ✅ Verify the application loads correctly
echo ✅ Test login functionality
echo ✅ Test product creation
echo ✅ Test product listing
echo ✅ Test product deletion
echo ✅ Verify API connectivity
echo ✅ Check mobile responsiveness
echo ✅ Test PWA installation
echo ✅ Verify HTTPS is working
echo ✅ Check browser console for errors
echo.
echo 🎉 Deployment package ready in 'deployment-package' folder!
echo 📖 See README_DEPLOYMENT.md for detailed instructions.
pause 