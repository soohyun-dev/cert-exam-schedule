/*
 * 시험모아 서비스 워커. 목적은 하나: 홈 화면 앱을 오프라인에서 열어도 '내 종목'이 보이게.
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
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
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
