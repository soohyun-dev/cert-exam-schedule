"use client";

import { useCallback } from "react";
import { createLocalStore } from "../utils/localStore";
import { parsePlans, removePlan, setTargetRound, toggleCheck, type CheckId, type Plans } from "./plan";

const store = createLocalStore("cert-exam-schedule:planner:v1", parsePlans);

export function usePlans() {
  const plans: Plans | null = store.useValue();
  const choose = useCallback((slug: string, roundKey: string) => store.write(setTargetRound(store.read(), slug, roundKey)), []);
  const check = useCallback((slug: string, id: CheckId) => store.write(toggleCheck(store.read(), slug, id)), []);
  const remove = useCallback((slug: string) => store.write(removePlan(store.read(), slug)), []);
  return { plans, choose, check, remove };
}
