import type { NavIconName } from "./NavIcon";

export interface NavItem {
  href: string;
  label: string;
  /** 하단 탭바처럼 좁은 곳에 쓸 짧은 이름 */
  shortLabel: string;
  icon: NavIconName;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "홈", shortLabel: "홈", icon: "home" },
  { href: "/finder", label: "내 일정 찾기", shortLabel: "찾기", icon: "target" },
  { href: "/calendar", label: "시험달력", shortLabel: "달력", icon: "calendar" },
  { href: "/ranking", label: "응시자 순위", shortLabel: "순위", icon: "ranking" },
  { href: "/compare", label: "종목 비교", shortLabel: "비교", icon: "compare" },
  { href: "/about", label: "소개", shortLabel: "소개", icon: "info" },
];

/**
 * 현재 경로가 메뉴에 해당하는지. 홈은 정확히 '/'일 때만.
 * 종목 상세·연도별 일정처럼 메뉴에 없는 페이지는 아무 메뉴도 켜지 않는다(홈이 켜져 있으면 지금 위치를 헷갈린다).
 */
export function isActiveNav(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
