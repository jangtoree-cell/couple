"use client"

import { useCallback, useEffect, useState } from "react"
import { Plus, X, Calendar } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Author } from "@/contexts/auth-context"
import { useAuthor } from "@/contexts/auth-context"
import { AuthorBadge } from "@/components/author-badge"
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client"
import type { MonthlyEventRow } from "@/lib/supabase/types"

interface Event {
  id: string
  date: number
  text: string
  author: Author
}

interface MonthEvents {
  [key: string]: Event[]
}

function getUpcomingMonths(): { year: number; month: number }[] {
  const today = new Date()
  const months = []
  for (let i = 0; i < 3; i++) {
    const date = new Date(today.getFullYear(), today.getMonth() + i, 1)
    months.push({ year: date.getFullYear(), month: date.getMonth() })
  }
  return months
}

const MONTH_NAMES = [
  "1월", "2월", "3월", "4월", "5월", "6월",
  "7월", "8월", "9월", "10월", "11월", "12월"
]

function rowsToMonthEvents(rows: MonthlyEventRow[]): MonthEvents {
  const out: MonthEvents = {}
  for (const r of rows) {
    const key = `${r.year}-${r.month}`
    if (!out[key]) out[key] = []
    out[key].push({
      id: r.id,
      date: r.day,
      text: r.text,
      author: r.author,
    })
  }
  for (const k of Object.keys(out)) {
    out[k].sort((a, b) => a.date - b.date)
  }
  return out
}

export function MonthlySchedule() {
  const currentAuthor = useAuthor()
  const [events, setEvents] = useState<MonthEvents>({})
  const [activeMonth, setActiveMonth] = useState<string | null>(null)
  const [newEvent, setNewEvent] = useState("")
  const [selectedDate, setSelectedDate] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const upcomingMonths = getUpcomingMonths()

  const formatMonthKey = (year: number, month: number) => `${year}-${month}`

  const loadEvents = useCallback(async () => {
    const sb = getSupabaseBrowserClient()
    if (!sb) {
      setLoading(false)
      return
    }
    setError(null)
    const { data, error: qErr } = await sb.from("monthly_events").select("*")
    if (qErr) {
      setError(qErr.message)
      setEvents({})
    } else {
      setEvents(rowsToMonthEvents(data as MonthlyEventRow[]))
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setLoading(false)
      return
    }
    void loadEvents()
  }, [loadEvents])

  useEffect(() => {
    const sb = getSupabaseBrowserClient()
    if (!sb) return
    const ch = sb
      .channel("monthly-events-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "monthly_events" },
        () => {
          void loadEvents()
        }
      )
      .subscribe()
    return () => {
      void sb.removeChannel(ch)
    }
  }, [loadEvents])

  const addEvent = async (monthKey: string) => {
    if (!newEvent.trim() || !selectedDate) return
    const sb = getSupabaseBrowserClient()
    if (!sb) return
    const [ys, ms] = monthKey.split("-")
    const year = parseInt(ys, 10)
    const month = parseInt(ms, 10)
    const day = parseInt(selectedDate, 10)
    const { data, error: insErr } = await sb
      .from("monthly_events")
      .insert({
        year,
        month,
        day,
        text: newEvent.trim(),
        author: currentAuthor,
      })
      .select("*")
      .single()
    if (insErr) {
      setError(insErr.message)
      return
    }
    const row = data as MonthlyEventRow
    const ev: Event = {
      id: row.id,
      date: row.day,
      text: row.text,
      author: row.author,
    }
    setEvents((prev) => ({
      ...prev,
      [monthKey]: [...(prev[monthKey] || []), ev].sort((a, b) => a.date - b.date),
    }))
    setNewEvent("")
    setSelectedDate("")
  }

  const removeEvent = async (monthKey: string, eventId: string) => {
    const sb = getSupabaseBrowserClient()
    if (!sb) return
    const { error: delErr } = await sb.from("monthly_events").delete().eq("id", eventId)
    if (delErr) {
      setError(delErr.message)
      return
    }
    setEvents((prev) => ({
      ...prev,
      [monthKey]: prev[monthKey].filter((e) => e.id !== eventId),
    }))
  }

  return (
    <div className="space-y-4 touch-manipulation">
      <h3 className="font-semibold text-lg sm:text-xl text-foreground flex items-center gap-2">
        <Calendar className="h-5 w-5 shrink-0 text-primary" />
        향후 일정
      </h3>

      {error && (
        <p className="text-[15px] sm:text-sm leading-snug text-destructive" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-base text-muted-foreground py-5">불러오는 중…</p>
      ) : (
        upcomingMonths.map(({ year, month }) => {
        const monthKey = formatMonthKey(year, month)
        const monthEvents = events[monthKey] || []
        const isActive = activeMonth === monthKey
        const daysInMonth = new Date(year, month + 1, 0).getDate()

        return (
          <div
            key={monthKey}
            className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setActiveMonth(isActive ? null : monthKey)}
              className="w-full flex items-center justify-between min-h-[3.25rem] p-4 hover:bg-secondary/50 transition-colors text-left active:bg-secondary/70"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <span className="text-primary font-bold text-sm">
                    {month + 1}
                  </span>
                </div>
                <div className="text-left">
                  <h4 className="font-semibold text-base sm:text-[17px] text-foreground">
                    {year}년 {MONTH_NAMES[month]}
                  </h4>
                  <p className="text-sm text-muted-foreground leading-snug">
                    {monthEvents.length}개의 일정
                  </p>
                </div>
              </div>
              <div className={`transition-transform ${isActive ? "rotate-180" : ""}`}>
                <svg
                  className="w-5 h-5 text-muted-foreground"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </div>
            </button>

            {isActive && (
              <div className="p-4 pt-0 border-t border-border">
                <div className="flex flex-wrap gap-2 mb-3 mt-3">
                  <select
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="min-h-11 w-[5.5rem] shrink-0 px-3 py-2 rounded-lg border border-input bg-background text-base sm:text-sm"
                    disabled={!isSupabaseConfigured()}
                  >
                    <option value="">일</option>
                    {Array.from({ length: daysInMonth }, (_, i) => (
                      <option key={i + 1} value={i + 1}>
                        {i + 1}일
                      </option>
                    ))}
                  </select>
                  <Input
                    placeholder="일정 추가..."
                    value={newEvent}
                    onChange={(e) => setNewEvent(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && void addEvent(monthKey)}
                    className="flex-1 min-w-[8rem] text-base sm:text-sm"
                    disabled={!isSupabaseConfigured()}
                  />
                  <Button
                    size="icon"
                    onClick={() => void addEvent(monthKey)}
                    disabled={!isSupabaseConfigured()}
                    className="h-11 w-11 shrink-0 sm:h-9 sm:w-9"
                  >
                    <Plus className="h-5 w-5 sm:h-4 sm:w-4" />
                  </Button>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {monthEvents.map((event) => (
                    <div
                      key={event.id}
                      className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50 group min-h-[3.25rem]"
                    >
                      <div className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg bg-accent/20 flex items-center justify-center flex-shrink-0">
                        <span className="text-sm sm:text-xs font-semibold text-accent-foreground tabular-nums">
                          {event.date}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0 flex flex-wrap items-center gap-1.5">
                        <span className="text-[15px] sm:text-sm text-foreground leading-snug break-words">{event.text}</span>
                        <AuthorBadge author={event.author} className="inline-flex shrink-0" />
                      </div>
                      <button
                        type="button"
                        onClick={() => void removeEvent(monthKey, event.id)}
                        className="min-h-10 min-w-10 sm:min-h-8 sm:min-w-8 inline-flex items-center justify-center rounded-lg opacity-100 sm:opacity-0 sm:group-hover:opacity-100 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-opacity shrink-0"
                        aria-label="일정 삭제"
                      >
                        <X className="h-5 w-5 sm:h-4 sm:w-4" />
                      </button>
                    </div>
                  ))}
                  {monthEvents.length === 0 && (
                    <p className="text-base text-muted-foreground text-center py-5">
                      등록된 일정이 없습니다
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )
      })
      )}
    </div>
  )
}
