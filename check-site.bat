@echo off
setlocal EnableExtensions

set "FAIL=0"
set "PAY_URL=https://pay.ldxp.cn/shop/TYZ9LG9R"

echo [INFO] maopaoweic-site local launch check
echo.

if exist index.html (echo [OK] index.html exists) else (echo [FAIL] index.html missing & set "FAIL=1")
if exist style.css (echo [OK] style.css exists) else (echo [FAIL] style.css missing & set "FAIL=1")
if exist script.js (echo [OK] script.js exists) else (echo [FAIL] script.js missing & set "FAIL=1")
if exist robots.txt (echo [OK] robots.txt exists) else (echo [FAIL] robots.txt missing & set "FAIL=1")
if exist sitemap.xml (echo [OK] sitemap.xml exists) else (echo [FAIL] sitemap.xml missing & set "FAIL=1")
if exist 404.html (echo [OK] 404.html exists) else (echo [FAIL] 404.html missing & set "FAIL=1")

echo.
echo [INFO] generated pages

for %%P in (tools articles online rankings topics cases tags about search service submit) do (
  if exist "%%P\index.html" (
    echo [OK] %%P\index.html exists
  ) else (
    echo [FAIL] %%P\index.html missing
    set "FAIL=1"
  )
)

for %%P in (assets\v2\css\tokens.css assets\v2\css\base.css assets\v2\css\components.css assets\v2\css\pages.css assets\v2\js\site.js assets\v2\js\search.js assets\v2\js\filter.js assets\v2\data\search-index.json styleguide\index.html) do (
  if exist "%%P" (
    echo [OK] %%P exists
  ) else (
    echo [FAIL] %%P missing
    set "FAIL=1"
  )
)

echo.

for %%P in (articles\type\guide\index.html articles\page\2\index.html tags\free\index.html rankings\method\index.html rankings\resume\index.html rankings\video-edit\index.html tools\doubao\index.html submit\index.html articles\use-doubao\index.html articles\roundup-chat\index.html articles\vs-doubao-deepseek\index.html assets\v2\data\article-dates.json) do (
  if exist "%%P" (
    echo [OK] %%P exists
  ) else (
    echo [FAIL] %%P missing
    set "FAIL=1"
  )
)

findstr /c:"Lg101369" index.html 404.html >nul
if errorlevel 1 (echo [FAIL] WeChat ID Lg101369 missing & set "FAIL=1") else (echo [OK] WeChat ID Lg101369 found)

findstr /c:"%PAY_URL%" index.html >nul
if errorlevel 1 (echo [FAIL] auto-delivery platform URL missing & set "FAIL=1") else (echo [OK] auto-delivery platform URL found)

findstr /i /c:"changelog" /c:"messages" index.html 404.html sitemap.xml >nul
if errorlevel 1 (echo [OK] no changelog or messages entry found) else (echo [FAIL] changelog or messages entry found & set "FAIL=1")

powershell -NoProfile -Command "$bad1 = -join ([char]0x66F4,[char]0x65B0,[char]0x65E5,[char]0x5FD7); $bad2 = -join ([char]0x7559,[char]0x8A00); if (Select-String -Path index.html,404.html,sitemap.xml -Pattern $bad1,$bad2 -Quiet) { exit 1 }" >nul
if errorlevel 1 (echo [FAIL] Chinese changelog or guestbook entry found & set "FAIL=1") else (echo [OK] no Chinese changelog or guestbook entry found)

findstr /i /c:"/admin" /c:"admin.html" index.html 404.html sitemap.xml >nul
if errorlevel 1 (echo [OK] no admin entry exposed in index, 404, or sitemap) else (echo [FAIL] admin entry exposed & set "FAIL=1")

findstr /c:"https://maopaoweic.top/" sitemap.xml >nul
if errorlevel 1 (echo [FAIL] sitemap domain missing & set "FAIL=1") else (echo [OK] sitemap domain found)

findstr /i /c:"Disallow: /admin" robots.txt >nul
if errorlevel 1 (echo [FAIL] robots missing /admin rule & set "FAIL=1") else (echo [OK] robots has /admin rule)

findstr /i /c:"Disallow: /api" robots.txt >nul
if errorlevel 1 (echo [FAIL] robots missing /api rule & set "FAIL=1") else (echo [OK] robots has /api rule)

findstr /i /c:"Disallow: /order" robots.txt >nul
if errorlevel 1 (echo [FAIL] robots missing /order rule & set "FAIL=1") else (echo [OK] robots has /order rule)

findstr /i /c:"Disallow: /payment" robots.txt >nul
if errorlevel 1 (echo [FAIL] robots missing /payment rule & set "FAIL=1") else (echo [OK] robots has /payment rule)

echo.
if "%FAIL%"=="0" (
  echo [PASS] local launch check passed
  exit /b 0
)

echo [FAIL] local launch check failed
exit /b 1
