@echo off
chcp 65001 > NUL
echo ========================================================
echo   BO DONG GOI THONG MINH - TUDONG PARSE FILE EXCEL GPA
echo ========================================================
echo.
python parse_excel.py
if %ERRORLEVEL% EQU 0 (
    echo.
    echo [OK] Du lieu da duoc cap nhat va dong goi thanh cong!
    echo Dang mo giao dien web bang trinh duyet...
    start index.html
) else (
    echo.
    echo [LOI] Co loi xay ra khi chay parser. Vui long kiem tra lai!
    pause
)
