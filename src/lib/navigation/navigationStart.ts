/**
 * 사이트 안 페이지 이동이 실제로 시작됐음을 알리는 신호. 공용 Link의 onNavigate(Next가 클라이언트 이동을 시작할 때만 부름)에서 보내고
 * shell/NavigationProgress가 듣는다. 클릭만 보면 onClick에서 이동을 막는 링크(검색 목록의 종목 고르기 등)에도 진행 막대·로딩 화면이 떠서 멈춰 있었다.
 */
export const NAVIGATION_START_EVENT = "exammoa:navigation-start";

export function announceNavigation(href: string): void {
  window.dispatchEvent(new CustomEvent<string>(NAVIGATION_START_EVENT, { detail: href }));
}

/** 다른 페이지로 가는지 (같은 페이지 안 #이동은 제외) */
export function isOtherPage(href: string, current: URL): boolean {
  const destination = new URL(href, current);
  return destination.pathname !== current.pathname || destination.search !== current.search;
}
