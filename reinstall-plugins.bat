@echo off
chcp 65001 >nul
setlocal

rem ============================================================
rem  一键卸载并重新安装 DSH 插件（本地 file 打包复制安装，非 link）
rem  自动扫描当前目录下 plugins\ 里所有含 package.json 的文件夹
rem  双击即可运行；默认安装到 desktop，也可传参指定 profile：
rem     reinstall-plugins.bat web
rem  注意：先把所有插件打包成 .tgz 成功后才卸载重装，避免删了装不上。
rem ============================================================

cd /d "%~dp0"
set "SCRIPT_DIR=%~dp0"
set "PLUGINS_DIR=%SCRIPT_DIR%plugins"
set "PACK_DIR=%SCRIPT_DIR%.packs"
set "MANIFEST=%PACK_DIR%\manifest.txt"
set "HELPER_JS=%PACK_DIR%\_pack_plugins.js"
set "LOG_FILE=%PACK_DIR%\reinstall.log"
set "FAIL_COUNT=0"

set "PROFILE=%~1"
if "%PROFILE%"=="" set "PROFILE=desktop"

echo ============================================================
echo   DSH 自研插件一键重装（本地 file 安装，非 link）
echo   插件目录：%PLUGINS_DIR%
echo   目标 profile：%PROFILE%
echo ============================================================
echo.

if not exist "%PLUGINS_DIR%\" (
  echo [错误] 找不到插件目录：%PLUGINS_DIR%
  pause
  exit /b 1
)

if not exist "%PACK_DIR%" mkdir "%PACK_DIR%"

rem 定位 DSH 自带的 node 与 pnpm（版本和 DSH 内部一致，最稳）
set "NODE_EXE=%LOCALAPPDATA%\Programs\DeepSeek Harness\resources\runtime\primary-runtime\dependencies\node\bin\node.exe"
set "PNPM_MJS=%LOCALAPPDATA%\Programs\DeepSeek Harness\resources\runtime\primary-runtime\dependencies\pnpm\bin\pnpm.mjs"
set "DSH_CMD=%LOCALAPPDATA%\Programs\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd"

if not exist "%NODE_EXE%" set "NODE_EXE=node"
if not exist "%PNPM_MJS%" (
  echo [错误] 找不到 DSH 内置 pnpm：%PNPM_MJS%
  pause
  exit /b 1
)
if not exist "%DSH_CMD%" set "DSH_CMD=dsh.cmd"

rem 写出临时的 Node 打包小助手（纯 ASCII 无转义问题）
> "%HELPER_JS%" echo const fs = require('fs');
>> "%HELPER_JS%" echo const path = require('path');
>> "%HELPER_JS%" echo const cp = require('child_process');
>> "%HELPER_JS%" echo const pluginsDir = process.argv[2];
>> "%HELPER_JS%" echo const packsDir = process.argv[3];
>> "%HELPER_JS%" echo const pnpmMjs = process.argv[4];
>> "%HELPER_JS%" echo const manifestPath = path.join(packsDir, 'manifest.txt');
>> "%HELPER_JS%" echo const lines = [];
>> "%HELPER_JS%" echo let failed = 0;
>> "%HELPER_JS%" echo const all = fs.readdirSync(pluginsDir, { withFileTypes: true });
>> "%HELPER_JS%" echo const dirs = [];
>> "%HELPER_JS%" echo for (const ent of all) {
>> "%HELPER_JS%" echo   if (ent.isDirectory()) {
>> "%HELPER_JS%" echo     if (ent.name.startsWith('.') === false) {
>> "%HELPER_JS%" echo       const dir = path.join(pluginsDir, ent.name);
>> "%HELPER_JS%" echo       if (fs.existsSync(path.join(dir, 'package.json'))) dirs.push(dir);
>> "%HELPER_JS%" echo     }
>> "%HELPER_JS%" echo   }
>> "%HELPER_JS%" echo }
>> "%HELPER_JS%" echo dirs.sort();
>> "%HELPER_JS%" echo if (dirs.length === 0) { console.log('No plugin folder with package.json found under plugins/'); process.exit(2); }
>> "%HELPER_JS%" echo for (const dir of dirs) {
>> "%HELPER_JS%" echo   try {
>> "%HELPER_JS%" echo     const pjFile = path.join(dir, 'package.json');
>> "%HELPER_JS%" echo     const pkg = JSON.parse(fs.readFileSync(pjFile, 'utf8'));
>> "%HELPER_JS%" echo     if (typeof pkg.name === 'string') { if (pkg.name.length === 0) throw new Error('empty name'); } else { throw new Error('missing package name'); }
>> "%HELPER_JS%" echo     const args = [pnpmMjs, 'pack', '--pack-destination', packsDir, '--json'];
>> "%HELPER_JS%" echo     const res = cp.spawnSync(process.execPath, args, { cwd: dir, encoding: 'utf8' });
>> "%HELPER_JS%" echo     if (res.status) { const detail = res.stderr ? String(res.stderr) : String(res.stdout); throw new Error('pnpm pack error: ' + detail.slice(-300)); }
>> "%HELPER_JS%" echo     const info = JSON.parse(res.stdout.trim());
>> "%HELPER_JS%" echo     const item = Array.isArray(info) ? info[0] : info;
>> "%HELPER_JS%" echo     const tgz = item.filename;
>> "%HELPER_JS%" echo     if (fs.existsSync(tgz)) {} else { throw new Error('tgz file missing after pack'); }
>> "%HELPER_JS%" echo     const tgzFwd = tgz.split('\\').join('/');
>> "%HELPER_JS%" echo     lines.push(pkg.name + ';' + tgzFwd);
>> "%HELPER_JS%" echo     console.log('  [OK] ' + pkg.name + ' (' + path.basename(tgz) + ')');
>> "%HELPER_JS%" echo   } catch (err) {
>> "%HELPER_JS%" echo     failed++;
>> "%HELPER_JS%" echo     console.log('  [FAIL] ' + dir + ' : ' + err.message);
>> "%HELPER_JS%" echo   }
>> "%HELPER_JS%" echo }
>> "%HELPER_JS%" echo fs.writeFileSync(manifestPath, lines.join('\n') + '\n', 'utf8');
>> "%HELPER_JS%" echo process.exit(failed ? 1 : 0);

echo [第 1 步] 先打包所有插件为 .tgz（打包失败则直接停止，不会卸载现有插件）...
echo.

"%NODE_EXE%" "%HELPER_JS%" "%PLUGINS_DIR%" "%PACK_DIR%" "%PNPM_MJS%"
if errorlevel 1 (
  echo.
  echo [中止] 有插件打包失败，已停止后续卸载操作，你现有的插件没有被改动。
  pause
  exit /b 1
)

echo.
echo [第 2 步] 卸载旧版本并以本地 file（.tgz 实体复制，非软链接）方式安装...
type nul > "%LOG_FILE%"

for /f "usebackq tokens=1,2 delims=;" %%A in ("%MANIFEST%") do (
  echo.
  echo ----------------------------------------------------------
  echo   插件：%%A
  call "%DSH_CMD%" plugin --profile "%PROFILE%" remove "%%A" >>"%LOG_FILE%" 2>&1
  echo   已清理旧安装记录，正在安装本地包 %%~nxB ...
  call "%DSH_CMD%" plugin --profile "%PROFILE%" add "file:%%B" >>"%LOG_FILE%" 2>&1
  if errorlevel 1 (
    echo   第一次安装未成功，1 秒后自动重试一次...
    timeout /t 1 /nobreak >nul
    call "%DSH_CMD%" plugin --profile "%PROFILE%" add "file:%%B" >>"%LOG_FILE%" 2>&1
  )
  if errorlevel 1 (
    set /a FAIL_COUNT+=1
    echo   [失败] %%A 安装失败，完整原因请查看日志：%LOG_FILE%
  ) else (
    echo   [成功] %%A 已安装（本地 file 实体文件，不是 link）
  )
)

echo.
echo ============================================================
if "%FAIL_COUNT%"=="0" (
  echo   全部插件已卸载并重新安装完成！
  echo   安装方式：本地 file 打包复制（非 link 软链接）
) else (
  echo   有 %FAIL_COUNT% 个插件安装失败，请打开下面日志查看原因：
  echo   %LOG_FILE%
)
echo ============================================================
echo   提示：装完请彻底退出并重新打开 DeepSeek Harness 生效。
echo   若之后修改了插件源码，重新双击本脚本即可同步进 DSH。
echo ============================================================
pause
if not "%FAIL_COUNT%"=="0" exit /b 1
exit /b 0
