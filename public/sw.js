/*
 * 시험모아 서비스 워커. 목적은 둘:
 * 1) 홈 화면 앱을 오프라인에서 열어도 '내 종목'이 보이게.
 * 2) 앱 알림: 구독한 시험의 오늘 알림(접수 시작 전날·마감 당일·시험 전날·발표 당일)을 서버 없이 스스로 확인해 띄운다.
 * 일정은 항상 최신이어야 하므로 페이지·일정 색인은 네트워크 먼저, 실패할 때만 저장본을 쓴다.
 * 해시가 붙은 정적 파일(_next/static, 버전 폴더 글꼴)만 저장본 먼저 (내용이 바뀌지 않음).
 * 규칙을 바꾸면 VERSION을 올린다 → 예전 저장본은 activate에서 지운다.
 */
const VERSION = "v1";
const CACHE = `exammoa-${VERSION}`;
/** 오프라인에서 필요한 것: 홈(내 종목)과 즐겨찾기 일정 색인 */
const OFFLINE_PATHS = ["/", "/api/favorite-schedules"];
/** 저장본이 끝없이 늘지 않게 (배포마다 정적 파일 이름이 바뀜) */
const MAX_ENTRIES = 120;

/* 앱 알림 (이름·키는 src/lib/alerts/appAlerts.ts와 맞춘다). 이 저장소는 배포가 바뀌어도 지우지 않는다 */
const ALERTS_CACHE = "exammoa-alerts";
const SUBSCRIPTIONS_KEY = "/__alerts/subscriptions";
/** 이미 띄운 알림 키 (같은 알림을 두 번 띄우지 않게) */
const SHOWN_KEY = "/__alerts/shown";
const MAX_SHOWN = 300;
const SYNC_TAG = "exam-alerts";
const ALERT_ICON = "/app-icon/192";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(OFFLINE_PATHS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE && key !== ALERTS_CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/fonts/")) {
    event.respondWith(cacheFirst(request));
  } else if (OFFLINE_PATHS.includes(url.pathname)) {
    event.respondWith(networkFirst(request));
  }
  // 그 밖의 요청(종목 페이지, 캘린더 피드 등)은 건드리지 않는다
});

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) await store(request, response.clone());
  return response;
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) await store(request, response.clone());
    return response;
  } catch (error) {
    // 홈 화면 앱은 /?ref=pwa 로 열리므로 주소 뒤 조건은 무시하고 찾는다
    const cached = await caches.match(request, { ignoreSearch: true });
    if (cached) return cached;
    throw error;
  }
}

async function store(request, response) {
  const cache = await caches.open(CACHE);
  await cache.put(request, response);
  const keys = await cache.keys();
  const excess = keys.filter((key) => !OFFLINE_PATHS.includes(new URL(key.url).pathname)).slice(0, Math.max(0, keys.length - MAX_ENTRIES));
  await Promise.all(excess.map((key) => cache.delete(key)));
}

/* ---------- 앱 알림 ---------- */

self.addEventListener("periodicsync", (event) => {
  if (event.tag === SYNC_TAG) event.waitUntil(checkAlerts());
});

// 앱을 열 때·알림을 켤 때 페이지가 부른다 (주기 확인이 늦어도 놓치지 않게)
self.addEventListener("message", (event) => {
  if (event.data?.type === "check-alerts") event.waitUntil(checkAlerts());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url ?? "/";
  event.waitUntil(self.clients.openWindow(url));
});

/** 서울 기준 오늘 'YYYY-MM-DD' */
function seoulToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
}

async function readJson(cache, key, fallback) {
  const response = await cache.match(key);
  if (!response) return fallback;
  try {
    return await response.json();
  } catch {
    return fallback;
  }
}

async function checkAlerts() {
  const cache = await caches.open(ALERTS_CACHE);
  const subscriptions = await readJson(cache, SUBSCRIPTIONS_KEY, []);
  if (subscriptions.length === 0) return;

  const shown = await readJson(cache, SHOWN_KEY, []);
  const shownKeys = new Set(shown);
  const today = seoulToday();
  for (const subscription of subscriptions) {
    for (const alert of await dueAlerts(subscription, today)) {
      if (shownKeys.has(alert.key)) continue;
      await self.registration.showNotification("시험모아", {
        body: alert.message,
        tag: alert.key,
        icon: ALERT_ICON,
        data: { url: `/exam/${encodeURIComponent(subscription.slug)}` },
      });
      shownKeys.add(alert.key);
      shown.push(alert.key);
    }
  }
  await cache.put(SHOWN_KEY, new Response(JSON.stringify(shown.slice(-MAX_SHOWN))));
}

/** 구독한 종목(회차)의 오늘 알림. 받지 못하면(오프라인 등) 다음 확인 때 다시 */
async function dueAlerts(subscription, today) {
  try {
    const response = await fetch(`/api/alerts/${encodeURIComponent(subscription.slug)}`, { cache: "no-cache" });
    if (!response.ok) return [];
    const alerts = await response.json();
    return alerts.filter((alert) => alert.date === today && (subscription.roundKey === null || alert.roundKey === subscription.roundKey));
  } catch {
    return [];
  }
}

