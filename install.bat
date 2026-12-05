@echo off
set EXT=%APPDATA%\Adobe\CEP\extensions
if exist "%EXT%\TextFXStudio" rmdir /S /Q "%EXT%\TextFXStudio"
if exist "%EXT%\killFx" rmdir /S /Q "%EXT%\killFx"
xcopy /E /I /Y "%~dp0killFx" "%EXT%\killFx"
for %%v in (9 10 11 12 13) do reg add HKCU\Software\Adobe\CSXS.%%v /v PlayerDebugMode /t REG_SZ /d 1 /f
echo.
echo Done. Restart After Effects: Window - Extensions - kill.Fx
echo For speech recognition you need Python 3 (python.org, tick "Add to PATH").
pause
