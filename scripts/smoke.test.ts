import { it, expect } from "vitest";
import { fetchExamRounds, fetchQualifications } from "../src/lib/data/api";
it.runIf(!!process.env.DATA_GO_KR_API_KEY)("live API", async () => {
  const { qualifications: quals } = await fetchQualifications();
  for (const name of ["전기기사", "정보처리기사", "전기기능사"]) {
    const q = quals.find((x) => x.name === name)!;
    const { rounds } = await fetchExamRounds({ year: 2026, jmCd: q.jmCd });
    console.log(name, q.jmCd, q.grade, rounds.map((r) => `${r.round}회 필기접수 ${r.writtenReg?.start ?? "-"} 실기 ${r.practicalExam?.start} 최종 ${r.finalPass}`));
    expect(rounds.length).toBeGreaterThan(0);
  }
}, 60000);
