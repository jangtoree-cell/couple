"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  civilWeekday,
  getDatePartsInTZ,
  TZ_NY,
  TZ_SEOUL,
  ymdEqual,
  type Ymd,
} from "@/lib/timezone"
import { DualTimezoneClock } from "@/components/dual-timezone-clock"
import { cn } from "@/lib/utils"

const DAYS = ["일", "월", "화", "수", "목", "금", "토"]

export function MiniCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const todayInstant = new Date()

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const firstDayOfMonth = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const seoulToday: Ymd = getDatePartsInTZ(todayInstant, TZ_SEOUL)
  const nyToday: Ymd = getDatePartsInTZ(todayInstant, TZ_NY)

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1))
  }

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1))
  }

  const cellYmd = (day: number): Ymd => ({
    y: year,
    m: month + 1,
    d: day,
  })

  const isSeoulToday = (day: number) => ymdEqual(cellYmd(day), seoulToday)
  const isNyToday = (day: number) => ymdEqual(cellYmd(day), nyToday)

  const days: React.ReactNode[] = []
  for (let i = 0; i < firstDayOfMonth; i++) {
    days.push(<div key={`empty-${i}`} className="min-h-10 sm:min-h-9 aspect-square" />)
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const wd = civilWeekday(year, month + 1, day)
    const sun = wd === 0
    const sat = wd === 6
    const kr = isSeoulToday(day)
    const ny = isNyToday(day)

    days.push(
      <div
        key={day}
        className={cn(
          "min-h-10 sm:min-h-9 aspect-square flex items-center justify-center text-base sm:text-sm rounded-full transition-colors cursor-default touch-manipulation",
          !kr && !ny && "hover:bg-secondary"
        )}
      >
        <span className="relative flex h-full w-full items-center justify-center">
          {kr && (
            <span
              className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-emerald-500 ring-offset-2 ring-offset-card"
              aria-hidden
            />
          )}
          {ny && (
            <span
              className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-red-500 ring-offset-2 ring-offset-card scale-[0.92]"
              aria-hidden
            />
          )}
          <span
            className={cn(
              "relative z-[1] font-medium",
              sun && "text-red-600 dark:text-red-400",
              sat && !sun && "text-blue-600 dark:text-blue-400",
              !sun && !sat && "text-foreground"
            )}
          >
            {day}
          </span>
        </span>
      </div>
    )
  }

  return (
    <div className="bg-card rounded-2xl p-4 sm:p-6 shadow-sm border border-border touch-manipulation">
      <DualTimezoneClock />

      <div className="flex items-center justify-between mb-4 gap-2">
        <h3 className="font-semibold text-lg sm:text-lg text-foreground">
          {year}년 {month + 1}월
        </h3>
        <div className="flex gap-1 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="h-11 w-11 sm:h-9 sm:w-9 touch-manipulation"
            onClick={prevMonth}
            aria-label="이전 달"
          >
            <ChevronLeft className="h-5 w-5 sm:h-4 sm:w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-11 w-11 sm:h-9 sm:w-9 touch-manipulation"
            onClick={nextMonth}
            aria-label="다음 달"
          >
            <ChevronRight className="h-5 w-5 sm:h-4 sm:w-4" />
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 mb-2">
        {DAYS.map((day, i) => (
          <div
            key={day}
            className={cn(
              "min-h-10 sm:min-h-9 aspect-square flex items-center justify-center text-xs sm:text-xs font-semibold",
              i === 0 && "text-red-600 dark:text-red-400",
              i === 6 && "text-blue-600 dark:text-blue-400",
              i !== 0 && i !== 6 && "text-muted-foreground"
            )}
          >
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">{days}</div>
    </div>
  )
}
