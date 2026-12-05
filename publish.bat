@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

where git >nul 2>nul
if errorlevel 1 (
  echo Git не найден. Установи его: https://git-scm.com/download/win
  pause & exit /b 1
)

set REPO=kill-fx
set DESC=Плагин для After Effects: красивый текст, авто-субтитры по голосу и 110+ пресетов

for /f "delims=" %%i in ('git config user.name') do set GUSER=%%i
if "%GUSER%"=="" (
  set /p GUSER=Твоё имя для коммитов: 
  git config user.name "%GUSER%"
)
for /f "delims=" %%i in ('git config user.email') do set GMAIL=%%i
if "%GMAIL%"=="" (
  set /p GMAIL=Твоя почта с GitHub: 
  git config user.email "%GMAIL%"
)

if not exist ".git" git init -b main
git add .
git commit -m "kill.Fx 0.1.0" 2>nul

where gh >nul 2>nul
if errorlevel 1 goto manual

gh auth status >nul 2>nul
if errorlevel 1 gh auth login

gh repo create %REPO% --public --source . --remote origin --push --description "%DESC%"
if errorlevel 1 goto manual

gh repo edit --add-topic after-effects --add-topic adobe --add-topic cep --add-topic subtitles --add-topic whisper --add-topic motion-graphics --add-topic text-animation --add-topic ios-style
git tag v0.1.0
git push origin v0.1.0
echo.
echo Готово! Репозиторий создан, релиз v0.1.0 соберётся сам (вкладка Actions).
gh repo view --web
pause & exit /b 0

:manual
echo.
echo 1) Создай пустой репозиторий на https://github.com/new  (имя: %REPO%, без README)
set /p URL=2) Вставь сюда ссылку на него (https://github.com/ТЫ/%REPO%.git): 
git remote remove origin 2>nul
git remote add origin %URL%
git push -u origin main
git tag v0.1.0
git push origin v0.1.0
echo.
echo Готово! Релиз v0.1.0 соберётся сам (вкладка Actions).
pause
