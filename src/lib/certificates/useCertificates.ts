"use client";

import { useCallback } from "react";
import { createLocalStore } from "../utils/localStore";
import { addCertificate, CERTIFICATES_KEY, parseCertificates, removeCertificate, sortCertificates, type Certificate } from "./certificates";

// 읽을 때 정렬해 두어 다른 탭·예전 기록도 최근 순으로 보인다
const store = createLocalStore(CERTIFICATES_KEY, (raw) => sortCertificates(parseCertificates(raw)));
const EMPTY: Certificate[] = [];

/** 내 자격증 기록 (브라우저 저장, 서버 전송 없음) */
export function useCertificates() {
  const saved = store.useValue();
  const add = useCallback((item: Certificate) => store.write(addCertificate(store.read(), item)), []);
  const remove = useCallback((slug: string) => store.write(removeCertificate(store.read(), slug)), []);
  return { certificates: saved ?? EMPTY, isReady: saved !== null, add, remove };
}
