import { POPULAR_QUALIFICATIONS } from "../data/popular";
import type { FavoriteItem } from "./favorites";

/** 빈 '내 종목'에서 한 번에 담을 수 있는 인기 종목 수 (한 줄~두 줄 칩) */
const STARTER_COUNT = 6;
/** 이름 그대로가 주소인 종목만 (괄호·가운뎃점이 있으면 주소가 달라 서버 규칙 없이 만들 수 없음) */
const PLAIN_NAME = /^[가-힣0-9]+$/;

/** 즐겨찾기가 없을 때 보여 줄 인기 종목 (3차 기획안: 빈 상태는 행동으로 끝냄) */
export const STARTER_FAVORITES: FavoriteItem[] = POPULAR_QUALIFICATIONS.filter((name) => PLAIN_NAME.test(name))
  .slice(0, STARTER_COUNT)
  .map((name) => ({ slug: name, name }));
