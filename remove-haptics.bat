@echo off
echo ============================================
echo    REMOVING EXPO-HAPTICS FROM ALL FILES
echo ============================================
echo.

echo Step 1: Removing expo-haptics import statements...
for /r src %%f in (*.tsx *.ts *.js *.jsx) do (
    echo Processing: %%f
    powershell -Command "(Get-Content '%%f') -replace 'import\s+.*\s+from\s+\`"expo-haptics\`".*', '' | Set-Content '%%f'"
    powershell -Command "(Get-Content '%%f') -replace 'import\s+.*\s+from\s+\''expo-haptics\''.*', '' | Set-Content '%%f'"
)

echo.
echo Step 2: Removing Haptics function calls...
for /r src %%f in (*.tsx *.ts *.js *.jsx) do (
    echo Processing: %%f
    powershell -Command "(Get-Content '%%f') -replace 'Haptics\.impactAsync\(.*\);', '' | Set-Content '%%f'"
    powershell -Command "(Get-Content '%%f') -replace 'Haptics\.notificationAsync\(.*\);', '' | Set-Content '%%f'"
    powershell -Command "(Get-Content '%%f') -replace 'Haptics\.selectionAsync\(.*\);', '' | Set-Content '%%f'"
    powershell -Command "(Get-Content '%%f') -replace 'Haptics\.\w+\(.*\);', '' | Set-Content '%%f'"
)

echo.
echo Step 3: Removing any remaining Haptics references...
for /r src %%f in (*.tsx *.ts *.js *.jsx) do (
    echo Processing: %%f
    powershell -Command "(Get-Content '%%f') -replace '^\s*Haptics\.\w+.*', '' | Set-Content '%%f'"
    powershell -Command "(Get-Content '%%f') -replace 'ImpactFeedbackStyle', '""' | Set-Content '%%f'"
    powershell -Command "(Get-Content '%%f') -replace 'NotificationFeedbackType', '""' | Set-Content '%%f'"
)

echo.
echo Step 4: Cleaning empty lines...
for /r src %%f in (*.tsx *.ts *.js *.jsx) do (
    powershell -Command "(Get-Content '%%f') | Where-Object {$_ -notmatch '^\s*$'} | Set-Content '%%f'"
)

echo.
echo ============================================
echo    CHECKING FILES WITH HAPTICS REMAINING
echo ============================================
echo.
echo Files that still contain 'Haptics': 
findstr /s /i "Haptics" src\*.tsx src\*.ts src\*.js src\*.jsx

echo.
echo Files that still contain 'expo-haptics': 
findstr /s /i "expo-haptics" src\*.tsx src\*.ts src\*.js src\*.jsx

echo.
echo ============================================
echo    REMOVING EXPO-HAPTICS PACKAGE
echo ============================================
echo.
npm remove expo-haptics

echo.
echo ============================================
echo    UPDATING APP.JSON
echo ============================================
echo.
rem Backup app.json
copy app.json app.json.backup

rem Update app.json to remove haptics plugin
powershell -Command "(Get-Content 'app.json') -replace '\"plugins\":\s*\[[^\]]*\"expo-haptics\"[^\]]*\]', '\"plugins\": []' | Set-Content 'app.json'"
powershell -Command "(Get-Content 'app.json') -replace '\"plugins\":\s*\[[^\]]*\]', '\"plugins\": []' | Set-Content 'app.json'"

echo.
echo ============================================
echo    DONE!
echo ============================================
echo.
echo Next steps:
echo 1. Check if there are any TypeScript errors
echo 2. Run: eas build --platform android --profile preview
echo.
pause