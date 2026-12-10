@echo off
REM Spotify Client ID Verification Script

echo ====================================
echo Spotify Client ID Verification
echo ====================================
echo.

REM Check spotifySettings.ts
echo [1] Checking spotifySettings.ts...
powershell -NoProfile -Command "& {
    $file = 'D:\Solkair Client\packages\launcher-desktop\electron\spotifySettings.ts'
    $content = Get-Content $file -Raw
    $match = $content | Select-String 'DEFAULT_SPOTIFY_CLIENT_ID = \"([^\"]+)\"' 
    if ($match) {
        $clientId = $match.Matches[0].Groups[1].Value
        Write-Host 'Client ID found:' $clientId
        Write-Host 'Length: '$clientId.Length ' (should be 32)'
        if ($clientId.Length -eq 32 -and $clientId -eq '005c10a824fc412193c9dc599381bdf3') {
            Write-Host 'Status: OK ✓' -ForegroundColor Green
        } else {
            Write-Host 'Status: MISMATCH ✗' -ForegroundColor Red
        }
    }
}"
echo.

REM Check integrationSettings.ts
echo [2] Checking integrationSettings.ts...
powershell -NoProfile -Command "& {
    $file = 'D:\Solkair Client\packages\launcher-desktop\electron\integrationSettings.ts'
    $content = Get-Content $file -Raw
    $match = $content | Select-String 'DEFAULT_SPOTIFY_CLIENT_ID = \"([^\"]+)\"' 
    if ($match) {
        $clientId = $match.Matches[0].Groups[1].Value
        Write-Host 'Client ID found:' $clientId
        if ($clientId -eq '005c10a824fc412193c9dc599381bdf3') {
            Write-Host 'Status: OK ✓' -ForegroundColor Green
        } else {
            Write-Host 'Status: MISMATCH ✗' -ForegroundColor Red
        }
    }
}"
echo.

REM Check compiled spotifySettings.js
echo [3] Checking dist-electron/spotifySettings.js...
powershell -NoProfile -Command "& {
    $file = 'D:\Solkair Client\packages\launcher-desktop\dist-electron\spotifySettings.js'
    $content = Get-Content $file -Raw
    if ($content -like '*005c10a824fc412193c9dc599381bdf3*') {
        Write-Host 'Client ID found in compiled JS'
        Write-Host 'Status: OK ✓' -ForegroundColor Green
    } else {
        Write-Host 'Client ID NOT found or mismatched'
        Write-Host 'Status: MISMATCH ✗' -ForegroundColor Red
    }
}"
echo.

REM Check compiled integrationSettings.js
echo [4] Checking dist-electron/integrationSettings.js...
powershell -NoProfile -Command "& {
    $file = 'D:\Solkair Client\packages\launcher-desktop\dist-electron\integrationSettings.js'
    $content = Get-Content $file -Raw
    if ($content -like '*005c10a824fc412193c9dc599381bdf3*') {
        Write-Host 'Client ID found in compiled JS'
        Write-Host 'Status: OK ✓' -ForegroundColor Green
    } else {
        Write-Host 'Client ID NOT found or mismatched'
        Write-Host 'Status: MISMATCH ✗' -ForegroundColor Red
    }
}"
echo.

echo ====================================
echo Spotify OAuth URL Builder Test
echo ====================================
echo.
echo Expected URL structure:
echo https://accounts.spotify.com/authorize?client_id=005c10a824fc412193c9dc599381bdf3^&response_type=code^&redirect_uri=http://127.0.0.1:43821/callback^&scope=...
echo.

echo ====================================
echo Test URL (paste in browser):
echo ====================================
echo https://accounts.spotify.com/authorize?client_id=005c10a824fc412193c9dc599381bdf3^&response_type=code^&redirect_uri=http%%3A%%2F%%2F127.0.0.1%%3A43821%%2Fcallback^&scope=user-read-currently-playing%%20user-modify-playback-state^&state=test^&code_challenge_method=S256^&code_challenge=Fu7BvxGavpget5gwccJC3z_Is7a3XWIUHNIYKPuMaXQ
echo.

echo Done!
pause
