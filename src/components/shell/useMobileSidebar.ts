"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { mobileSidebarStore, type SidebarFocus } from "./mobileSidebarStore";

/** 지금 페이지에서 모바일 사이드바가 열려 있는지와 열기·닫기 */
export function useMobileSidebar() {
  const pathname = usePathname();
  const openedPath = useSyncExternalStore(
    mobileSidebarStore.subscribe,
    mobileSidebarStore.getOpenedPath,
    mobileSidebarStore.getServerOpenedPath,
  );
  return {
    isOpen: openedPath === pathname,
    open: (focus?: SidebarFocus) => mobileSidebarStore.open(pathname, focus),
    close: mobileSidebarStore.close,
  };
}
