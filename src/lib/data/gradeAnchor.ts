import { GRADES, type Grade } from "./types";

/** 전체 종목 페이지의 등급 구역 id (한글 id 대신 짧은 영문) */
export const gradeAnchorOf = (grade: Grade) => `grade-${GRADES.indexOf(grade)}`;
