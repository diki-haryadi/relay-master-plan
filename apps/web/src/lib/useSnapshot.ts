/* ============================================================
   MASTER PLANE — live snapshot engine
   Single source → fan-out to every screen (TanStack Query keeps one
   cached snapshot shared across all subscribers; a local countdown
   drives the interval clock). Mirrors the prototype's useLiveSnapshot.
   ============================================================ */
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { MP, type Snapshot } from "./data";
import { useStore } from "./store";

export const INTERVAL_SEC = 10;

export function useSnapshot() {
  const extraServices = useStore((s) => s.extraServices);
  const paused = useStore((s) => s.paused);
  const tickRef = useRef(0);
  const qc = useQueryClient();
  const [countdown, setCountdown] = useState(INTERVAL_SEC);

  const key = ["snapshot", extraServices.map((s) => s.id).join(",")];

  const { data: snap } = useQuery<Snapshot>({
    queryKey: key,
    queryFn: () => MP.snapshot(tickRef.current, extraServices),
    staleTime: Number.POSITIVE_INFINITY,
    refetchOnWindowFocus: false,
  });

  // regenerate immediately when the registered-service set changes
  // (handled by the queryKey changing above)

  // interval engine — one timer drives the countdown + snapshot refresh
  useEffect(() => {
    if (paused) return;
    setCountdown(INTERVAL_SEC);
    const iv = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          tickRef.current += 1;
          qc.setQueryData(key, MP.snapshot(tickRef.current, extraServices));
          return INTERVAL_SEC;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, extraServices]);

  return {
    snap: snap ?? MP.snapshot(0, extraServices),
    lastAt: snap?.at ?? Date.now(),
    countdown,
    intervalSec: INTERVAL_SEC,
  };
}
