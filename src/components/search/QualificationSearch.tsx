"use client";

import { PassRateBandPill } from "@/components/common/PassRateBandPill";
import Link from "@/components/common/Link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState, type KeyboardEvent } from "react";
import { searchQualifications, type SearchItem } from "@/lib/search/searchQualifications";
import { useSearchIndex } from "@/lib/search/useSearchIndex";

const RESULT_LIMIT = 8;
const EMPTY_ITEMS: SearchItem[] = [];

/** hero: 메인 큰 검색창 / sidebar: 사이드바용 작은 검색창 (접근 이름도 달라 한 화면에 둘이 있어도 구분됨) */
const VARIANTS = {
  hero: {
    label: "종목 검색",
    placeholder: "종목 검색 (예: 전기기사, 정처기)",
    input: "rounded-2xl px-4 py-3.5 text-base",
  },
  sidebar: {
    label: "종목 바로가기",
    placeholder: "종목 바로가기 (초성 가능)",
    input: "rounded-xl px-3 py-2.5 text-sm",
  },
  exemption: {
    label: "필기 합격한 종목",
    placeholder: "필기 합격한 종목 (예: 전기기사, 정처기)",
    input: "rounded-2xl px-4 py-3.5 text-base",
  },
  kit: {
    label: "위젯 종목",
    placeholder: "위젯에 넣을 종목 (예: 전기기사, 정처기)",
    input: "rounded-2xl px-4 py-3 text-[15px]",
  },
  certificate: {
    label: "딴 자격증 추가",
    placeholder: "딴 자격증 검색 (예: 전기기능사, 컴활)",
    input: "rounded-2xl px-4 py-3 text-[15px]",
  },
  compare: {
    label: "비교할 종목 추가",
    placeholder: "비교할 종목 검색 (초성 가능)",
    input: "rounded-2xl px-4 py-3 text-[15px]",
  },
} as const;

interface QualificationSearchProps {
  /** 주지 않으면 처음 포커스할 때 전체 종목 색인을 받는다 (페이지마다 색인을 넣지 않으려고) */
  items?: SearchItem[];
  variant?: keyof typeof VARIANTS;
  /** 주면 종목 상세로 이동하지 않고 고른 종목을 넘긴다 (예: 비교에 추가) */
  onSelect?: (item: SearchItem) => void;
}

/** 종목 검색 (완성형·초성·줄임말). 결과를 고르면 종목 상세로 이동 */
export function QualificationSearch({ items: givenItems, variant = "hero", onSelect }: QualificationSearchProps) {
  const style = VARIANTS[variant];
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [wasFocused, setWasFocused] = useState(false);

  const index = useSearchIndex(!givenItems && wasFocused);
  const items = givenItems ?? (index.state === "ready" ? index.data : EMPTY_ITEMS);
  const isIndexLoading = !givenItems && index.state === "loading";

  const results = useMemo(() => searchQualifications(items, query, RESULT_LIMIT), [items, query]);
  const isListVisible = isOpen && results.length > 0;
  const hasQuery = isOpen && query.trim() !== "";
  const hasNoResult = hasQuery && results.length === 0 && !isIndexLoading;

  const changeQuery = (value: string) => {
    setQuery(value);
    setActiveIndex(0);
    setIsOpen(true);
  };

  const choose = (item: SearchItem) => {
    if (!onSelect) {
      router.push(`/exam/${item.slug}`);
      return;
    }
    onSelect(item);
    setQuery("");
    setIsOpen(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return; // 한글 조합 중 Enter 무시
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (event.key === "Enter" && results[activeIndex]) {
      event.preventDefault();
      choose(results[activeIndex]);
    } else if (event.key === "Escape") {
      setIsOpen(false);
    }
  };

  return (
    <div className="relative">
      <label htmlFor={`${listId}-input`} className="sr-only">
        {style.label}
      </label>
      <input
        id={`${listId}-input`}
        type="search"
        role="combobox"
        aria-expanded={isListVisible}
        aria-controls={listId}
        aria-activedescendant={isListVisible ? `${listId}-${activeIndex}` : undefined}
        aria-autocomplete="list"
        autoComplete="off"
        placeholder={style.placeholder}
        value={query}
        onChange={(e) => changeQuery(e.target.value)}
        onFocus={() => {
          setIsOpen(true);
          setWasFocused(true);
        }}
        onPointerEnter={() => setWasFocused(true)} // 마우스를 올리면 미리 받아 둔다
        onBlur={() => setIsOpen(false)}
        onKeyDown={handleKeyDown}
        className={`w-full border border-line bg-white shadow-[0_1px_2px_rgba(16,24,20,0.04)] outline-none placeholder:text-sub focus:border-brand focus:ring-4 focus:ring-brand/15 ${style.input}`}
      />
      {isListVisible && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-40 mt-2 w-full min-w-64 overflow-hidden rounded-card bg-white py-1 shadow-[0_12px_32px_rgba(16,24,20,0.12)]"
        >
          {results.map((item, index) => (
            <li key={item.slug} id={`${listId}-${index}`} role="option" aria-selected={index === activeIndex}>
              <Link
                href={`/exam/${item.slug}`}
                onClick={(e) => {
                  if (!onSelect) return;
                  e.preventDefault();
                  choose(item);
                }}
                onMouseDown={(e) => e.preventDefault()} // 클릭 전에 blur로 목록이 닫히지 않게
                onMouseEnter={() => setActiveIndex(index)}
                className={`flex items-center justify-between px-4 py-2.5 text-sm ${index === activeIndex ? "bg-canvas" : ""}`}
              >
                <span className="font-medium">{item.name}</span>
                <span className="flex items-center gap-1.5">
                  {item.passRateBand && <PassRateBandPill band={item.passRateBand} note="작년 최종 합격률 기준" />}
                  <span className="text-xs text-sub">{item.grade}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {hasQuery && isIndexLoading && (
        <p className="absolute z-40 mt-2 w-full rounded-card bg-white px-4 py-3 text-sm text-sub shadow-[0_12px_32px_rgba(16,24,20,0.12)]">
          종목 목록을 불러오는 중…
        </p>
      )}
      {hasNoResult && (
        <p className="absolute z-40 mt-2 w-full rounded-card bg-white px-4 py-3 text-sm text-sub shadow-[0_12px_32px_rgba(16,24,20,0.12)]">
          &lsquo;{query}&rsquo;에 맞는 종목이 없습니다.
        </p>
      )}
    </div>
  );
}
