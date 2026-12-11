"use client";

import { useState, type CSSProperties } from "react";
import Link from "@/components/common/Link";
import { CardImageButton } from "@/components/common/CardImageButton";
import { QualificationSearch } from "@/components/search/QualificationSearch";
import { SectionHeader } from "@/components/ui/headers";
import type { Certificate } from "@/lib/certificates/certificates";
import { highestHeld, nextStepsOf } from "@/lib/certificates/nextSteps";
import { useCertificates } from "@/lib/certificates/useCertificates";
import { useSeoulToday } from "@/lib/schedule/useSeoulToday";
import type { SearchItem } from "@/lib/search/searchQualifications";
import { SITE } from "@/lib/site";

/** 고를 수 있는 취득 연도 (올해부터 거꾸로) */
const YEAR_CHOICES = 30;
const staggerStyle = (index: number) => ({ "--i": index }) as CSSProperties;

export function MyCertificates() {
  const today = useSeoulToday();
  const { certificates, isReady, add, remove } = useCertificates();
  const [pending, setPending] = useState<SearchItem | null>(null);
  const thisYear = today ? Number(today.slice(0, 4)) : null;

  if (!isReady || !thisYear) return <div className="skeleton h-[220px] rounded-card" aria-hidden />;

  const save = (year: number) => {
    if (!pending) return;
    add({ slug: pending.slug, name: pending.name, grade: pending.grade, year });
    setPending(null);
  };

  return (
    <div className="space-y-8">
      <div className="space-y-3 rounded-card bg-white p-5">
        <QualificationSearch variant="certificate" onSelect={setPending} />
        {pending && (
          <div key={pending.slug} className="animate-step-in flex flex-wrap items-center gap-3">
            <p className="text-sm font-semibold">{pending.name}, 언제 땄나요?</p>
            <select aria-label="취득 연도" defaultValue="" onChange={(event) => event.target.value && save(Number(event.target.value))} className="num rounded-xl bg-canvas px-3 py-2 text-sm font-semibold">
              <option value="" disabled>
                연도 선택
              </option>
              {Array.from({ length: YEAR_CHOICES }, (_, index) => thisYear - index).map((year) => (
                <option key={year} value={year}>
                  {year}년
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {certificates.length === 0 ? (
        <p className="rounded-card bg-white p-5 text-sm text-sub">아직 기록한 자격증이 없어요. 위에서 딴 자격증을 찾아 추가해 보세요.</p>
      ) : (
        <>
          <CertificateList certificates={certificates} onRemove={remove} />
          <NextSteps certificates={certificates} />
        </>
      )}
    </div>
  );
}

function CertificateList({ certificates, onRemove }: { certificates: Certificate[]; onRemove(slug: string): void }) {
  const draw = async () => {
    const { drawCertificateCard } = await import("@/lib/certificates/certificateCard");
    return drawCertificateCard({ certificates, siteName: SITE.name, siteLabel: new URL(SITE.url).host });
  };
  return (
    <section className="space-y-4" aria-labelledby="my-certificates">
      <SectionHeader
        id="my-certificates"
        title={
          <>
            내 자격증 <span className="text-brand-strong">{certificates.length}</span>
          </>
        }
        description="이 브라우저에만 저장돼요."
        action={
          <CardImageButton
            buttonLabel="카드로 공유"
            buttonClassName="press rounded-full bg-white px-3.5 py-2 text-[13px] font-bold text-ink shadow-[0_0_0_1px_var(--color-line)] hover:bg-canvas"
            title="나의 자격증 카드"
            fileName={`나의_자격증_${certificates.length}개.png`}
            imageAlt={`나의 자격증 ${certificates.length}개 카드`}
            shareTitle={`나의 자격증 ${certificates.length}개`}
            draw={draw}
          />
        }
      />
      <ol className="relative space-y-2 border-l-2 border-line pl-5">
        {certificates.map((certificate, index) => (
          <li key={certificate.slug} className="stagger relative flex items-center justify-between gap-3 rounded-card bg-white px-4 py-3" style={staggerStyle(index)}>
            <span aria-hidden className="absolute top-1/2 -left-[27px] size-3 -translate-y-1/2 rounded-full border-2 border-white bg-brand" />
            <div className="min-w-0">
              <Link href={`/exam/${certificate.slug}`} className="block truncate font-semibold hover:underline">
                {certificate.name}
              </Link>
              <p className="num text-xs text-sub">
                {certificate.year}년 취득 · {certificate.grade}
              </p>
            </div>
            <button type="button" onClick={() => onRemove(certificate.slug)} aria-label={`${certificate.name} 기록 지우기`} className="press shrink-0 rounded-full px-2.5 py-1.5 text-sm text-sub hover:bg-canvas hover:text-ink">
              ✕
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

function NextSteps({ certificates }: { certificates: Certificate[] }) {
  const held = highestHeld(certificates);
  const steps = held ? nextStepsOf(held) : [];
  if (steps.length === 0) return null;
  return (
    <section className="space-y-4" aria-labelledby="next-steps">
      <SectionHeader id="next-steps" title="다음 단계" description={`${held} 자격으로 열리는 윗 등급 응시자격이에요. 같은(유사) 직무분야 경력 기준이에요.`} />
      <ul className="grid gap-3 sm:grid-cols-2">
        {steps.map((step, index) => (
          <li key={`${step.target}-${step.clauseNo}`} className="stagger" style={staggerStyle(index)}>
            <Link href={`/tools/eligibility?grade=${encodeURIComponent(step.target)}`} className="press block h-full rounded-card bg-white p-4 hover:ring-2 hover:ring-brand/30">
              <p className="font-bold">
                {step.target} <span className="num ml-1 text-sm font-semibold text-brand-strong">{step.years > 0 ? `실무 ${step.years}년 뒤` : "바로"}</span>
              </p>
              <p className="mt-1 text-xs text-sub">
                {step.target} {step.clauseNo}호: {step.text}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
