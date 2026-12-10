import type { ReactNode } from "react";
import { DataStatusCard } from "@/components/freshness/DataStatusCard";
import { PageHeader } from "@/components/ui/headers";
import { getDataStatus } from "@/lib/data/repository";
import { pageMetadata } from "@/lib/seo/metadata";
import { SITE } from "@/lib/site";

export const metadata = pageMetadata({
  title: "소개 | 데이터 출처·갱신 주기·면책",
  description: `${SITE.name}의 데이터 출처, 갱신 주기, 면책·개인정보 안내입니다.`,
  path: "/about",
});

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-card bg-white p-6">
      <h2 className="text-[17px] font-bold">{title}</h2>
      <div className="space-y-2.5 text-sm leading-relaxed text-ink/90">
        {children}
      </div>
    </section>
  );
}

const LINK = "font-medium text-brand-strong underline";

export default function AboutPage() {
  return (
    <article className="animate-rise space-y-6">
      <PageHeader
        title="소개"
        description={`${SITE.name}는 기능사·산업기사·기사·기술사 등 국가기술자격과 세무사·공인노무사 등 국가전문자격 시험일정을 종목별로 한눈에 보여주는 사이트입니다.`}
      />
      <DataStatusCard status={getDataStatus()} hasAboutLink={false} />
      {/* 카드는 넓은 화면에서 두 열 (순서대로 채워지도록 column 레이아웃) */}
      <div className="gap-4 space-y-4 lg:columns-2 lg:[&>section]:break-inside-avoid">
        <Section title="데이터 출처">
          <p>
            일정과 통계는 공공데이터포털에서 제공하는 한국산업인력공단 공식 데이터를 사용합니다.
          </p>
          <p>
            원본 공고는{" "}
            <a
              href={SITE.qnetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={LINK}
            >
              큐넷(Q-Net)
            </a>
            에서 확인할 수 있습니다.
          </p>
        </Section>

        <Section title="갱신 주기">
          <p>매일 일정 변경 여부를 확인해 반영합니다. 응시자 순위와 합격률은 연간 통계가 공개되면 반영합니다.</p>
          <p>
            상태 배지와 D-day는 접속한 순간의 한국시간 기준입니다. 원서접수는 마감일 당일까지 &lsquo;접수 중&rsquo;으로
            표시되며, 실제 마감 시각은 큐넷 공고를 확인하세요.
          </p>
        </Section>

        <Section title="면책 안내">
          <p>
            이 사이트의 일정은{" "}
            <strong>큐넷 공고를 바탕으로 한 참고용 정보</strong>입니다. 공단
            사정으로 일정이 바뀌거나 API 데이터가 늦게 반영될 수 있으며,
            원서접수 마감 시각·시험장·응시자격 등은 제공하지 않습니다.
          </p>
          <p>
            시험 응시와 관련된 결정은 반드시 큐넷의 공식 공고로 확인하시기
            바랍니다. 이 사이트의 정보를 이용해 생긴 손해에 대해서는 책임지지
            않습니다.
          </p>
          <p>이 사이트는 한국산업인력공단과 관련이 없는 개인 프로젝트입니다.</p>
        </Section>

        <Section title="개인정보">
          <p>
            회원가입이나 로그인이 없으며, 이름·연락처 등 개인정보를 수집하지
            않습니다. 쿠키를 사용하지 않습니다. 앞으로 광고 등으로 쿠키를
            사용하게 되면 이 페이지에 먼저 안내하겠습니다.
          </p>
          <p>
            방문 수와 많이 본 페이지를 파악하려고 Cloudflare Web Analytics를
            씁니다. 쿠키를 쓰지 않고 개인을 식별하지 않으며, 페이지 주소·유입
            경로·브라우저 종류 같은 집계 정보만 남습니다.
          </p>
          <p>
            즐겨찾기한 종목(내 종목)은 서버로 보내지 않고 이 브라우저의
            저장소(localStorage)에만 남습니다. 브라우저 데이터를 지우면 함께
            사라집니다.
          </p>
        </Section>

        <Section title="문의">
          <p>
            잘못된 일정이나 개선 의견은{" "}
            <a href={`mailto:${SITE.contactEmail}`} className={LINK}>
              {SITE.contactEmail}
            </a>
            로 알려 주세요.
          </p>
        </Section>
      </div>
    </article>
  );
}
