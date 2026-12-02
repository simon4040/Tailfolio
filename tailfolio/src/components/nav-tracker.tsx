"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { noteView } from "@/lib/nav-history";

export function NavTracker() {
  const pathname = usePathname();
  useEffect(() => {
    noteView();
  }, [pathname]);
  return null;
}
