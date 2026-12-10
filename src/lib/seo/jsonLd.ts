import type { ExamRound, IsoDate, Qualification } from "../data/types";
import { examWindows } from "../schedule/windows";
import type { FaqItem } from "./faq";
import { roundTitleOf } from "../schedule/roundName";

const SCHEMA_CONTEXT = "https://schema.org";
const ORGANIZER = { "@type": "Organization", name: "한국산업인력공단", url: "https://www.q-net.or.kr" } as const;
// 시험장은 수험자가 접수 때 고르므로 일정 데이터에 없다. 국가 단위 장소로 둔다.
const NATIONWIDE_LOCATION = {
  "@type": "Place",
  name: "전국 시험장 (큐넷에서 접수 시 선택)",
  address: { "@type": "PostalAddress", addressCountry: "KR" },
} as const;

type JsonLd = Record<string, unknown>;

/**
 * 회차별 시험을 schema.org Event로. endingFrom을 주면 그날 이전에 끝난 시험은 뺀다
 * (지난 행사는 검색 결과에 쓰이지 않고, 회차가 많은 상시 시험 종목에선 페이지가 수십 KB 커진다).
 * 구글 권장 입력란 중 offers(응시료)는 공공데이터 일정 API에 없어 넣지 않고, performer(출연자)는 시험에 해당하지 않아 넣지 않는다.
 */
export function examEventsJsonLd(qualification: Qualification, rounds: ExamRound[], pageUrl: string, endingFrom?: IsoDate): JsonLd[] {
  return rounds.flatMap((round) =>
    examWindows(round)
      .filter((window) => !endingFrom || window.period.end >= endingFrom)
      .map((window) => ({
      "@context": SCHEMA_CONTEXT,
      "@type": "Event",
      name: `${qualification.name} ${roundTitleOf(round.year, round.round)} ${window.kind}`,
      description: `${round.description}. 큐넷 공고 기준, 참고용 일정입니다.`,
      startDate: window.period.start,
      endDate: window.period.end,
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: NATIONWIDE_LOCATION,
      organizer: ORGANIZER,
      url: pageUrl,
      // 종목 페이지의 공유 이미지(opengraph-image.tsx가 빌드 때 그림). 구글 권장 입력란
      image: [`${pageUrl}/opengraph-image`],
    })),
  );
}

export interface Breadcrumb {
  name: string;
  url: string;
}

export function breadcrumbJsonLd(items: Breadcrumb[]): JsonLd {
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.name, item: item.url })),
  };
}

/** 사이트 이름 (구글 검색 결과의 사이트 이름 표시에 쓰임). 메인 페이지에만 넣는다 */
export function websiteJsonLd(site: { name: string; alternateName: string; url: string }): JsonLd {
  return { "@context": SCHEMA_CONTEXT, "@type": "WebSite", name: site.name, alternateName: site.alternateName, url: `${site.url}/` };
}

/** 순위 목록 (검색 결과에 목록으로 보일 수 있게) */
export function itemListJsonLd(name: string, items: Breadcrumb[]): JsonLd {
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "ItemList",
    name,
    itemListElement: items.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.name, url: item.url })),
  };
}

/** 자주 묻는 질문 (화면에 보이는 FAQ와 같은 내용이어야 한다) */
export function faqPageJsonLd(faqs: FaqItem[]): JsonLd {
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answerLines.join("\n") },
    })),
  };
}

/** <script type="application/ld+json">에 넣을 문자열. '<'를 이스케이프해 스크립트 탈출(XSS)을 막는다 */
export function serializeJsonLd(data: JsonLd | JsonLd[]): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
