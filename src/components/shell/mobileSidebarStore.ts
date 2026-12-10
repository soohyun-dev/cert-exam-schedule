/**
 * 모바일 사이드바(서랍) 열림 상태. 상단 바의 메뉴 버튼과 사이드바가 떨어져 있어 작은 외부 저장소로 나눠 쓴다.
 * 연 페이지 경로를 기억해, 다른 페이지로 이동하면 따로 닫지 않아도 닫힌 것으로 본다.
 */
type Listener = () => void;

/** 서랍을 열 때 처음 포커스할 곳: 메뉴 버튼은 닫기 버튼, 검색 버튼은 검색창 */
export type SidebarFocus = "close" | "search";

let openedPath: string | null = null;
let initialFocus: SidebarFocus = "close";
const listeners = new Set<Listener>();

function emit() {
  for (const listener of listeners) listener();
}

export const mobileSidebarStore = {
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getOpenedPath: () => openedPath,
  getServerOpenedPath: () => null,
  getInitialFocus: () => initialFocus,
  open(path: string, focus: SidebarFocus = "close") {
    openedPath = path;
    initialFocus = focus;
    emit();
  },
  close() {
    openedPath = null;
    emit();
  },
};
