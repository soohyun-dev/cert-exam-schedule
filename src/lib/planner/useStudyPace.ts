"use client";

import { useCallback } from "react";
import { createLocalStore } from "../utils/localStore";
import { DEFAULT_PACE, parsePace, type StudyPace } from "./study";

/** 공부 속도는 사람마다 하나 (종목마다 따로 묻지 않는다) */
const store = createLocalStore("cert-exam-schedule:study-pace:v1", parsePace);

export function useStudyPace() {
  const pace = store.useValue() ?? DEFAULT_PACE;
  const update = useCallback((change: Partial<StudyPace>) => store.write({ ...store.read(), ...change }), []);
  return { pace, update };
}
