@echo off
echo ========================================
echo  MindMate - Secure AI Backend Deployment (Groq)
echo ========================================
echo.
echo This saves your Groq API key on the Supabase server and deploys
echo the Edge Functions. The key is typed here only - it is never saved
echo in this file or sent to the website.
echo.
echo Get a key at: https://console.groq.com/keys
echo.

set /p GROQ_KEY=Paste your Groq API key (starts with gsk_) and press Enter: 
if "%GROQ_KEY%"=="" (
    echo ERROR: No key entered.
    pause
    exit /b 1
)

echo.
echo Step 1: Saving the Groq key as a Supabase secret...
rem The secret keeps its old name UNROUTER_API_KEY so no other settings change.
call npx supabase secrets set UNROUTER_API_KEY=%GROQ_KEY% --project-ref jkluwmbmooaqjmoxppgd
if %errorlevel% neq 0 goto :fail
set GROQ_KEY=

echo.
echo Step 2: Deploying ai-chat function...
call npx supabase functions deploy ai-chat --project-ref jkluwmbmooaqjmoxppgd
if %errorlevel% neq 0 goto :fail

echo.
echo Step 3: Deploying admin-users function...
call npx supabase functions deploy admin-users --project-ref jkluwmbmooaqjmoxppgd
if %errorlevel% neq 0 goto :fail

echo.
echo ========================================
echo  Done. Test the AI Chat and the assessment result page.
echo ========================================
pause
exit /b 0

:fail
set GROQ_KEY=
echo ERROR: Deployment step failed. See the message above.
pause
exit /b 1
