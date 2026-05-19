/* ===================================================
   Service Worker - نظام إدارة المدرسة
   يُمكّن العمل بدون إنترنت وتثبيت التطبيق
   =================================================== */

const CACHE_NAME    = "sms-cache-v10";
const CACHE_TIMEOUT = 5000; // ms

// الملفات الأساسية التي تُحفظ للعمل بدون إنترنت
const STATIC_FILES = [
  "./index.html",
  "./css/style.css",
  "./js/config.js",
  "./js/db.js",
  "./js/auth.js",
  "./js/admin.js",
  "./js/teacher.js",
  "./js/parent.js",
  "./js/reports.js",
  "./js/app.js",
  "./manifest.json"
];

/* ── تثبيت: حفظ الملفات الأساسية في الكاش ── */
self.addEventListener("install", (event) => {
  console.log("[SW] Installing...");
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log("[SW] Caching static files");
      return cache.addAll(STATIC_FILES).catch(err => {
        console.warn("[SW] Some files failed to cache:", err);
      });
    }).then(() => self.skipWaiting())
  );
});

/* ── تفعيل: حذف الكاش القديم ── */
self.addEventListener("activate", (event) => {
  console.log("[SW] Activating...");
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => {
          console.log("[SW] Deleting old cache:", k);
          return caches.delete(k);
        })
      )
    ).then(() => self.clients.claim())
  );
});

/* ── معالجة الطلبات: كاش أولاً للملفات الثابتة ── */
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // تجاهل طلبات Firebase وغوغل وCDN (شبكة فقط)
  if (
    url.hostname.includes("firebase") ||
    url.hostname.includes("googleapis") ||
    url.hostname.includes("gstatic") ||
    url.hostname.includes("cloudflare") ||
    url.hostname.includes("google")
  ) {
    return; // اترك المتصفح يتعامل معها مباشرة
  }

  // للملفات المحلية: كاش أولاً، ثم شبكة
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) {
        // رد من الكاش وحدّث في الخلفية (stale-while-revalidate)
        const networkFetch = fetch(event.request).then(response => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          }
          return response;
        }).catch(() => {});
        return cached;
      }

      // غير موجود في الكاش → جلب من الشبكة وحفظ
      return fetch(event.request).then(response => {
        if (!response || response.status !== 200 || response.type === "opaque") {
          return response;
        }
        const clone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        return response;
      }).catch(() => {
        // إذا فشل كل شيء وطُلبت صفحة HTML → أعد الصفحة الرئيسية
        if (event.request.destination === "document") {
          return caches.match("./index.html");
        }
      });
    })
  );
});

/* ── رسالة: تحديث الكاش يدوياً ── */
self.addEventListener("message", (event) => {
  if (event.data?.action === "skipWaiting") {
    self.skipWaiting();
  }
  if (event.data?.action === "clearCache") {
    caches.delete(CACHE_NAME).then(() => {
      event.ports[0]?.postMessage({ done: true });
    });
  }
});
