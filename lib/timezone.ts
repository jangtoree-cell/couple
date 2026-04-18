/** 서울 / 뉴욕(맨해튼) 등 타임존에서의 "오늘" 날짜·시간 계산 (Intl만 사용) */

export const TZ_SEOUL = "Asia/Seoul"
export const TZ_NY = "America/New_York"

export type Ymd = { y: number; m: number; d: number }

/** 해당 타임존에서 now 시점의 연·월·일(그리고리력) */
export function getDatePartsInTZ(now: Date, tz: string): Ymd {
  const s = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now)
  const [y, m, d] = s.split("-").map(Number)
  return { y, m, d }
}

/** 그리고리력 y-m-d의 요일 0=일 … 6=토 (타임존과 무관하게 동일) */
export function civilWeekday(y: number, m: number, d: number): number {
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay()
}

export function addCalendarDays(y: number, m: number, d: number, delta: number): Ymd {
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0))
  dt.setUTCDate(dt.getUTCDate() + delta)
  return {
    y: dt.getUTCFullYear(),
    m: dt.getUTCMonth() + 1,
    d: dt.getUTCDate(),
  }
}

export function ymdEqual(a: Ymd, b: Ymd): boolean {
  return a.y === b.y && a.m === b.m && a.d === b.d
}

/** 서울 기준 이번 주 일요일부터 14일 (이번 주 + 다음 주) */
export function getSeoulTwoWeeksFromSunday(now = new Date()): Ymd[] {
  const today = getDatePartsInTZ(now, TZ_SEOUL)
  const wd = civilWeekday(today.y, today.m, today.d)
  const start = addCalendarDays(today.y, today.m, today.d, -wd)
  return Array.from({ length: 14 }, (_, i) =>
    addCalendarDays(start.y, start.m, start.d, i)
  )
}

export function formatYmdKey(p: Ymd): string {
  return `${p.y}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`
}

export function formatYmdKo(p: Ymd): string {
  return `${p.m}월 ${p.d}일`
}

/** 표시용: 타임존별 날짜 + 시각 문자열 */
export function formatDateTimeInTZ(now: Date, tz: string, locale = "ko-KR"): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone: tz,
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(now)
}

export function formatTimeInTZ(now: Date, tz: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(now)
}

export function formatDateShortInTZ(now: Date, tz: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: tz,
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(now)
}
