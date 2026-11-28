@echo off
echo ========================================
echo  MindMate - Secure Backend Deployment
echo ========================================
echo.
echo This deploys the Edge Functions and stores the AI key on the server.
echo The key is typed here and never saved in this file.
echo.

set /p UNROUTER_KEY=Paste your NEW UnRouter API key and press Enter: 
if "%UNROUTER_KEY%"=="" (
    echo ERROR: No key entered.
    pause
    exit /b 1
)

echo.
echo Step 1: Saving API key as a Supabase secret...
call npx supabase secrets set UNROUTER_API_KEY=%UNROUTER_KEY%
if %errorlevel% neq 0 goto :fail
set UNROUTER_KEY=

echo.
echo Step 2: Deploying ai-chat function...
call npx supabase functions deploy ai-chat
if %errorlevel% neq 0 goto :fail

echo.
echo Step 3: Deploying admin-users function...
call npx supabase functions deploy admin-users
if %errorlevel% neq 0 goto :fail

echo.
echo Step 4: Deploying coping-resources function...
call npx supabase functions deploy coping-resources
if %errorlevel% neq 0 goto :fail

echo.
echo ========================================
echo  Deployment complete.
echo  Next: run these in the Supabase SQL Editor, in order, if not done yet:
echo    supabase\migrations\20261128000000_deployment_readiness.sql
echo    supabase\migrations\20261128010000_fix_anon_rpc_access.sql
echo    supabase\migrations\20261128020000_privacy_hardening.sql
echo ========================================
pause
exit /b 0

:fail
set UNROUTER_KEY=
echo ERROR: Deployment step failed. See the message above.
pause
exit /b 1
