import { EXAM_SECTION_IDS, SECTION_SCROLL_MARGIN } from "@/lib/exam/sections";
import type { FaqItem } from "@/lib/seo/faq";

/** 종목 페이지 자주 묻는 질문. 같은 내용을 FAQPage 구조화 데이터로도 넣는다(화면과 일치해야 함) */
export function ExamFaq({ name, faqs }: { name: string; faqs: FaqItem[] }) {
  return (
    <section id={EXAM_SECTION_IDS.faq} className={`space-y-3 ${SECTION_SCROLL_MARGIN}`} aria-labelledby="faq-heading">
      <h2 id="faq-heading" className="text-lg font-bold">
        {name} 자주 묻는 질문
      </h2>
      <div className="divide-y divide-line rounded-card bg-white">
        {faqs.map((faq) => (
          <details key={faq.question} className="group px-5 py-4">
            <summary className="flex list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">
              <h3 className="text-[15px]">{faq.question}</h3>
              <span aria-hidden className="text-sub transition-transform group-open:rotate-180">
                ⌄
              </span>
            </summary>
            <ul className="mt-2 space-y-1 text-sm leading-relaxed text-sub">
              {faq.answerLines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </section>
  );
}
