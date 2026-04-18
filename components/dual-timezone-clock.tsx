"use client"

import { useEffect, useState } from "react"
import {
  formatDateShortInTZ,
  formatTimeInTZ,
  TZ_NY,
  TZ_SEOUL,
} from "@/lib/timezone"

export function DualTimezoneClock() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="rounded-xl border border-border bg-card/80 mb-4 overflow-hidden">
      <div className="flex divide-x divide-border">
        <div className="flex-1 min-w-0 px-3 py-2.5 sm:px-3 sm:py-2.5 bg-emerald-500/5">
          <p className="text-[11px] sm:text-[10px] font-medium text-emerald-800 dark:text-emerald-200/90 uppercase tracking-wide truncate">
            한국 · 서울
          </p>
          <p className="text-xs sm:text-xs text-muted-foreground mt-1 leading-snug line-clamp-2">
            {formatDateShortInTZ(now, TZ_SEOUL)}
          </p>
          <p className="text-lg sm:text-base font-semibold tabular-nums text-foreground mt-1">
            {formatTimeInTZ(now, TZ_SEOUL)}
          </p>
        </div>
        <div className="flex-1 min-w-0 px-3 py-2.5 sm:px-3 sm:py-2.5 bg-rose-500/5">
          <p className="text-[11px] sm:text-[10px] font-medium text-rose-800 dark:text-rose-200/90 uppercase tracking-wide truncate">
            미국 · 뉴저지
          </p>
          <p className="text-xs sm:text-xs text-muted-foreground mt-1 leading-snug line-clamp-2">
            {formatDateShortInTZ(now, TZ_NY)}
          </p>
          <p className="text-lg sm:text-base font-semibold tabular-nums text-foreground mt-1">
            {formatTimeInTZ(now, TZ_NY)}
          </p>
        </div>
      </div>
    </div>
  )
}
