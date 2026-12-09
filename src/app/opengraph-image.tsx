import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from "@/lib/seo/ogImage";
import { SITE } from "@/lib/site";

export const alt = SITE.name;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return renderOgCard({
    eyebrow: "국가기술·전문자격",
    title: "시험일정 한눈에",
    subtitle: "기능사·산업기사·기사·기술사 원서접수·시험일·합격발표",
  });
}
