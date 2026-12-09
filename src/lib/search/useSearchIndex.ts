"use client";

import { useStaticJson } from "../http/useStaticJson";
import type { SearchItem } from "./searchQualifications";

export const SEARCH_INDEX_PATH = "/api/search-index";

/** 전체 종목 색인. isNeeded가 true가 될 때(검색창 포커스·목록 펼침) 한 번만 받는다 */
export function useSearchIndex(isNeeded: boolean) {
  return useStaticJson<SearchItem[]>(SEARCH_INDEX_PATH, isNeeded);
}
