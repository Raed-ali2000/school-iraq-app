/* ===================================================
   electron/main.js — نافذة سطح المكتب
   يشغّل الـ backend كعملية Node.js منفصلة
   =================================================== */

const { app, BrowserWindow, Menu, Tray, shell, dialog, nativeImage } = require('electron');
const { spawn } = require('child_process');
const path  = require('path');
const http  = require('http');
const fs    = require('fs');

let mainWindow    = null;
let loadWin       = null;
let tray          = null;
let backendProc   = null;
let USER_DATA     = null;   // يُعيَّن داخل app.whenReady()
const PORT        = 3000;

// ── فحص إذا كان الخادم يعمل مسبقاً ─────────────────
function checkIfAlreadyRunning() {
  return new Promise((resolve) => {
    const req = http.request(
      { host: '127.0.0.1', port: PORT, path: '/api/health', timeout: 1000 },
      (res) => resolve(res.statusCode === 200)
    );
    req.on('error', () => resolve(false));
    req.end();
  });
}

// ── تشغيل الـ Backend كعملية منفصلة ─────────────────
function startBackend() {
  return new Promise(async (resolve, reject) => {
    // إذا كان الخادم يعمل مسبقاً، لا نشغّل نسخة ثانية
    if (await checkIfAlreadyRunning()) { resolve(); return; }

    const backendDir = app.isPackaged
      ? path.join(process.resourcesPath, 'backend')
      : path.join(__dirname, '..', 'backend');

    const dbPath = path.join(USER_DATA, 'school.db');
    fs.mkdirSync(USER_DATA, { recursive: true });

    // مسار node.exe — في الإنتاج نستخدم النسخة المحزومة
    const nodeBin = app.isPackaged
      ? path.join(process.resourcesPath, 'node', 'node.exe')
      : 'node';

    backendProc = spawn(nodeBin, ['server.js'], {
      cwd: backendDir,
      env: {
        ...process.env,
        PORT:     String(PORT),
        DB_PATH:  dbPath,
        NODE_ENV: 'production',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });

    backendProc.stdout.on('data', d => process.stdout.write('[backend] ' + d));
    backendProc.stderr.on('data', d => process.stderr.write('[backend-err] ' + d));
    backendProc.on('error', err => {
      dialog.showErrorBox('خطأ في الخادم', 'فشل تشغيل Node.js:\n' + err.message + '\n\nتأكد من تثبيت Node.js');
      app.quit();
    });

    // انتظار حتى يصبح الخادم جاهزاً
    let elapsed = 0;
    const check = () => {
      const req = http.request(
        { host: '127.0.0.1', port: PORT, path: '/api/health', timeout: 1500 },
        (res) => { if (res.statusCode === 200) resolve(); else again(); }
      );
      req.on('error', again);
      req.end();
    };
    const again = () => {
      elapsed += 500;
      if (elapsed > 25000) { reject(new Error('انتهت مهلة تشغيل الخادم')); return; }
      setTimeout(check, 500);
    };
    setTimeout(check, 800);
  });
}

// ── نافذة التحميل ──────────────────────────────────
function createLoadingWindow() {
  loadWin = new BrowserWindow({
    width: 440,
    height: 300,
    frame: false,
    resizable: false,
    center: true,
    alwaysOnTop: true,
    backgroundColor: '#1a56db',
    webPreferences: { nodeIntegration: false }
  });

  loadWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(`
<!DOCTYPE html><html dir="rtl">
<head><meta charset="utf-8">
<style>
  * { margin:0; padding:0; box-sizing:border-box }
  body { background:linear-gradient(135deg,#1a56db,#1e429f);
         display:flex; align-items:center; justify-content:center;
         height:100vh; font-family:'Segoe UI',Tahoma,sans-serif; color:#fff;
         -webkit-app-region:drag }
  .box { text-align:center }
  .icon { font-size:60px; display:block; margin-bottom:14px }
  h1 { font-size:20px; font-weight:600; margin-bottom:8px }
  p  { font-size:13px; opacity:.75; margin-bottom:22px }
  .track { width:220px; height:5px; background:rgba(255,255,255,.2);
            border-radius:3px; overflow:hidden; margin:0 auto }
  .fill  { height:100%; background:#fff; border-radius:3px;
            animation:go 2.5s ease-in-out infinite }
  @keyframes go { 0%{width:0} 80%{width:90%} 100%{width:100%} }
</style></head>
<body><div class="box">
  <span class="icon">🏫</span>
  <h1>نظام إدارة المدارس العراقية</h1>
  <p>جاري تشغيل الخادم...</p>
  <div class="track"><div class="fill"></div></div>
</div></body></html>`)}`);
}

// ── النافذة الرئيسية ──────────────────────────────
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 920,
    minHeight: 600,
    center: true,
    show: false,
    title: 'نظام إدارة المدارس العراقية',
    backgroundColor: '#f8fafc',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false,
    }
  });

  Menu.setApplicationMenu(buildMenu());

  // تحميل الواجهة مباشرة من ASAR (مثل تطبيق السيارات)
  const indexHtml = path.join(__dirname, '..', 'index.html');
  mainWindow.loadFile(indexHtml);

  mainWindow.once('ready-to-show', () => {
    if (loadWin && !loadWin.isDestroyed()) loadWin.close();
    mainWindow.show();
    mainWindow.maximize();
    createTray();
  });

  // تصغير للـ tray بدلاً من الإغلاق
  mainWindow.on('close', (e) => {
    if (!app._forceQuit) {
      e.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

// ── System Tray ──────────────────────────────────
function createTray() {
  try {
    tray = new Tray(nativeImage.createEmpty());
    tray.setToolTip('نظام إدارة المدارس العراقية');
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'فتح النظام',     click: () => { mainWindow.show(); mainWindow.focus(); } },
      { type: 'separator' },
      { label: 'مجلد البيانات', click: () => shell.openPath(USER_DATA) },
      { type: 'separator' },
      { label: 'إغلاق البرنامج', click: () => { app._forceQuit = true; app.quit(); } },
    ]));
    tray.on('double-click', () => { mainWindow.show(); mainWindow.focus(); });
  } catch {}
}

// ── القائمة ──────────────────────────────────────
function buildMenu() {
  return Menu.buildFromTemplate([
    {
      label: 'النظام',
      submenu: [
        { label: 'تحديث الصفحة', accelerator: 'F5', click: () => mainWindow?.reload() },
        { label: 'أدوات المطور', accelerator: 'F12', click: () => mainWindow?.webContents.toggleDevTools() },
        { type: 'separator' },
        { label: 'مجلد البيانات', click: () => shell.openPath(USER_DATA) },
        { type: 'separator' },
        { label: 'إغلاق البرنامج', click: () => { app._forceQuit = true; app.quit(); } },
      ]
    }
  ]);
}

// ── التطبيق ──────────────────────────────────────
app.whenReady().then(async () => {
  // USER_DATA يُعيَّن هنا بعد تهيئة app
  USER_DATA = app.getPath('userData');

  createLoadingWindow();

  try {
    await startBackend();
  } catch (err) {
    if (loadWin && !loadWin.isDestroyed()) loadWin.close();
    dialog.showErrorBox('فشل التشغيل', err.message);
    app.quit();
    return;
  }

  createMainWindow();

  // مزامنة تلقائية كل 5 دقائق إذا كانت بيانات السحابة محفوظة
  setInterval(() => _autoSync(), 5 * 60 * 1000);
});

function _autoSync() {
  const email = null; // يُقرأ من SQLite عبر API
  http.request(
    { host: '127.0.0.1', port: PORT, path: '/api/sync/status', timeout: 3000 },
    (res) => {
      let raw = '';
      res.on('data', c => raw += c);
      res.on('end', () => {
        try {
          const d = JSON.parse(raw);
          if (d.status === 'syncing') return; // لا تبدأ مزامنة جديدة
          // تشغيل المزامنة التلقائية
          const postData = JSON.stringify({});
          const req2 = http.request({
            host: '127.0.0.1', port: PORT, path: '/api/sync/run',
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(postData) }
          });
          req2.write(postData);
          req2.end();
        } catch {}
      });
    }
  ).on('error', () => {}).end();
}

app.on('window-all-closed', () => {
  // لا تغلق — يبقى في الـ system tray
});

app.on('activate', () => {
  if (mainWindow) mainWindow.show();
});

app.on('before-quit', () => {
  app._forceQuit = true;
  if (backendProc) {
    try { backendProc.kill(); } catch {}
  }
});
