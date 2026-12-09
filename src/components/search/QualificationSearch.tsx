"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState, type KeyboardEvent } from "react";
import { searchQualifications, type SearchItem } from "@/lib/search/searchQualifications";

const RESULT_LIMIT = 8;

/** 종목 검색 (완성형·초성·줄임말). 결과를 고르면 종목 상세로 이동 */
export function QualificationSearch({ items }: { items: SearchItem[] }) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [isOpen, setIsOpen] = useState(false);

  const results = useMemo(() => searchQualifications(items, query, RESULT_LIMIT), [items, query]);
  const isListVisible = isOpen && results.length > 0;
  const hasNoResult = isOpen && query.trim() !== "" && results.length === 0;

  const changeQuery = (value: string) => {
    setQuery(value);
    setActiveIndex(0);
    setIsOpen(true);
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
      router.push(`/exam/${results[activeIndex].slug}`);
    } else if (event.key === "Escape") {
      setIsOpen(false);
    }
  };

  return (
    <div className="relative">
      <label htmlFor={`${listId}-input`} className="sr-only">
        종목 검색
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
        placeholder="종목 검색 (예: 전기기사, ㅈㄱㄱㅅ, 정처기)"
        value={query}
        onChange={(e) => changeQuery(e.target.value)}
        onFocus={() => setIsOpen(true)}
        onBlur={() => setIsOpen(false)}
        onKeyDown={handleKeyDown}
        className="w-full rounded-2xl border border-line bg-white px-4 py-3.5 text-base shadow-[0_1px_2px_rgba(16,24,20,0.04)] outline-none placeholder:text-sub focus:border-brand focus:ring-4 focus:ring-brand/15"
      />
      {isListVisible && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-10 mt-2 w-full overflow-hidden rounded-card bg-white py-1 shadow-[0_12px_32px_rgba(16,24,20,0.12)]"
        >
          {results.map((item, index) => (
            <li key={item.slug} id={`${listId}-${index}`} role="option" aria-selected={index === activeIndex}>
              <Link
                href={`/exam/${item.slug}`}
                onMouseDown={(e) => e.preventDefault()} // 클릭 전에 blur로 목록이 닫히지 않게
                onMouseEnter={() => setActiveIndex(index)}
                className={`flex items-center justify-between px-4 py-2.5 text-sm ${index === activeIndex ? "bg-canvas" : ""}`}
              >
                <span className="font-medium">{item.name}</span>
                <span className="text-xs text-sub">{item.grade}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {hasNoResult && (
        <p className="absolute z-10 mt-2 w-full rounded-card bg-white px-4 py-3 text-sm text-sub shadow-[0_12px_32px_rgba(16,24,20,0.12)]">
          &lsquo;{query}&rsquo;에 맞는 종목이 없습니다.
        </p>
      )}
    </div>
  );
}
