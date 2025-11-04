@echo off
title Discord Bot Baslatici
color a
echo =================================================================
echo                MTTS Discord Botu Baslatiliyor...
echo =================================================================
echo   Botu satin almak icin dm atabilirsiniz iletisim dc oksijen0
echo =================================================================
echo                 Developed By OksijenKannabis
echo =================================================================

:run
node index.js
echo.
echo Bot kapandi veya hata aldi. Yeniden baslatiliyor...
timeout /t 10 >nul
goto run
