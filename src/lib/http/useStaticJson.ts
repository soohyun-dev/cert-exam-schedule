"use client";

import { useEffect, useState } from "react";

/** 빌드 때 만든 정적 JSON. 한 페이지에서 여러 번 불러도 경로당 한 번만 받는다 */
const requests = new Map<string, Promise<unknown>>();

function load<T>(path: string): Promise<T> {
  let request = requests.get(path) as Promise<T> | undefined;
  if (!request) {
    request = fetch(path).then((response) => {
      if (!response.ok) throw new Error(`${path} ${response.status}`);
      return response.json() as Promise<T>;
    });
    request.catch(() => requests.delete(path)); // 실패하면 다음에 다시 시도
    requests.set(path, request);
  }
  return request;
}

export type StaticJson<T> = { state: "loading" } | { state: "error" } | { state: "ready"; data: T };

/** isNeeded가 true가 되면 받는다 (필요 없는 화면에서는 요청하지 않음) */
export function useStaticJson<T>(path: string, isNeeded = true): StaticJson<T> {
  const [data, setData] = useState<T | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    if (!isNeeded || data) return;
    let isCurrent = true;
    load<T>(path)
      .then((loaded) => isCurrent && setData(loaded))
      .catch(() => isCurrent && setHasFailed(true));
    return () => {
      isCurrent = false;
    };
  }, [path, isNeeded, data]);

  if (data) return { state: "ready", data };
  return hasFailed ? { state: "error" } : { state: "loading" };
}
