import { defineConfig, devices } from "@playwright/test";

const PORT = 3123;

/**
 * 주요 화면 E2E. 정적 내보내기(`npm run build` → out/)가 있어야 한다.
 * 운영과 같은 Cloudflare 정적 호스팅 동작(주소 → .html, 404 페이지, _headers)을 wrangler 로컬 실행으로 재현한다.
 * 실제 API 데이터로 만든 페이지에 브라우저 시계를 고정해 상태 배지·D-day를 확인한다.
 */
export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    timezoneId: "Asia/Seoul",
    locale: "ko-KR",
    // 홈 안내 시트(FinderPromo)가 다른 테스트의 클릭을 가리지 않게 "다시 보지 않기" 상태로 시작한다. 시트 테스트만 지운다
    storageState: {
      cookies: [],
      origins: [{ origin: `http://localhost:${PORT}`, localStorage: [{ name: "cert-exam-schedule:finder-promo:v1", value: "hidden" }] }],
    },
  },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: `npx wrangler dev --port ${PORT}`,
    // 정적 파일이 1만 개를 넘으면 wrangler의 기본 파일 감시가 esbuild 실행을 막는다(spawn EBADF). 폴링 감시로 피한다
    env: { CHOKIDAR_USEPOLLING: "1", CHOKIDAR_INTERVAL: "5000" },
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
  },
});
