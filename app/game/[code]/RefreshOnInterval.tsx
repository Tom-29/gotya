"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function RefreshOnInterval({ ms }: { ms: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = window.setInterval(() => router.refresh(), ms);
    return () => window.clearInterval(id);
  }, [router, ms]);
  return null;
}
