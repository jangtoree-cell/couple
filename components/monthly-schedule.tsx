"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Plus, X, Calendar, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import type { Author } from "@/contexts/auth-context"
import { useAuthor } from "@/contexts/auth-context"
import { AuthorBadge } from "@/components/author-badge"
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client"
import type { TaskRow } from "@/lib/supabase/types"

/** 향후 일정은 `tasks` 테이블과 동일 데이터(날짜 = date_key) — 주간 할 일과 실시간 연동 */
interface Event {
  id: string
  date: number
  text: string
  author: Author
  completed: boolean
  created_at: string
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

const TASK_COLUMNS = "id, date_key, text, completed, author, created_at, updated_at" as const

function monthRangeDateKeys(upcoming: { year: number; month: number }[]): { start: string; end: string } {
  const first = upcoming[0]
  const last = upcoming[upcoming.length - 1]
  const start = `${first.year}-${String(first.month + 1).padStart(2, "0")}-01`
  const lastDay = new Date(last.year, last.month + 1, 0).getDate()
  const end = `${last.year}-${String(last.month + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`
  return { start, end }
}

function tasksToMonthEvents(rows: TaskRow[]): MonthEvents {
  const out: MonthEvents = {}
  for (const r of rows) {
    const [ys, ms, ds] = r.date_key.split("-").map((x) => parseInt(x, 10))
    const m = ms - 1
    const key = `${ys}-${m}`
    if (!out[key]) out[key] = []
    out[key].push({
      id: r.id,
      date: ds,
      text: r.text,
      author: r.author,
      completed: r.completed,
      created_at: r.created_at,
    })
  }
  for (const k of Object.keys(out)) {
    out[k].sort(
      (a, b) =>
        a.date - b.date ||
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )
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
  const [deleteTarget, setDeleteTarget] = useState<{ monthKey: string; id: string } | null>(null)
  const upcomingMonths = useMemo(() => getUpcomingMonths(), [])

  const formatMonthKey = (year: number, month: number) => `${year}-${month}`

  const { start: rangeStart, end: rangeEnd } = useMemo(
    () => monthRangeDateKeys(upcomingMonths),
    [upcomingMonths]
  )

  const loadEvents = useCallback(async () => {
    const sb = getSupabaseBrowserClient()
    if (!sb) {
      setLoading(false)
      return
    }
    setError(null)
    const { data, error: qErr } = await sb
      .from("tasks")
      .select(TASK_COLUMNS)
      .gte("date_key", rangeStart)
      .lte("date_key", rangeEnd)
      .order("date_key", { ascending: true })
    if (qErr) {
      setError(qErr.message)
      setEvents({})
    } else {
      setEvents(tasksToMonthEvents(data as TaskRow[]))
    }
    setLoading(false)
  }, [rangeStart, rangeEnd])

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
      .channel("tasks-monthly-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks" },
        () => {
          void loadEvents()
        }
      )
      .subscribe()
    return () => {
      void sb.removeChannel(ch)
    }
  }, [loadEvents])

  const dateKeyFor = (monthKey: string, day: number) => {
    const [ys, ms] = monthKey.split("-")
    const y = parseInt(ys, 10)
    const m = parseInt(ms, 10)
    return `${y}-${String(m + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
  }

  const addEvent = async (monthKey: string) => {
    if (!newEvent.trim() || !selectedDate) return
    const sb = getSupabaseBrowserClient()
    if (!sb) return
    const day = parseInt(selectedDate, 10)
    const date_key = dateKeyFor(monthKey, day)
    const { data, error: insErr } = await sb
      .from("tasks")
      .insert({
        date_key,
        text: newEvent.trim(),
        completed: false,
        author: currentAuthor,
      })
      .select(TASK_COLUMNS)
      .single()
    if (insErr) {
      setError(insErr.message)
      return
    }
    const row = data as TaskRow
    const ev: Event = {
      id: row.id,
      date: day,
      text: row.text,
      author: row.author,
      completed: row.completed,
      created_at: row.created_at,
    }
    setEvents((prev) => ({
      ...prev,
      [monthKey]: [...(prev[monthKey] || []), ev].sort(
        (a, b) =>
          a.date - b.date ||
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      ),
    }))
    setNewEvent("")
    setSelectedDate("")
  }

  const toggleEvent = async (monthKey: string, taskId: string) => {
    const sb = getSupabaseBrowserClient()
    if (!sb) return
    const list = events[monthKey] || []
    const ev = list.find((e) => e.id === taskId)
    if (!ev) return
    const next = !ev.completed
    const { error: upErr } = await sb.from("tasks").update({ completed: next }).eq("id", taskId)
    if (upErr) {
      setError(upErr.message)
      return
    }
    setEvents((prev) => ({
      ...prev,
      [monthKey]: (prev[monthKey] || []).map((e) =>
        e.id === taskId ? { ...e, completed: next } : e
      ),
    }))
  }

  const confirmRemove = async () => {
    if (!deleteTarget) return
    const { monthKey, id } = deleteTarget
    const sb = getSupabaseBrowserClient()
    if (!sb) return
    const { error: delErr } = await sb.from("tasks").delete().eq("id", id)
    if (delErr) {
      setError(delErr.message)
      return
    }
    setEvents((prev) => ({
      ...prev,
      [monthKey]: (prev[monthKey] || []).filter((e) => e.id !== id),
    }))
    setDeleteTarget(null)
  }

  return (
    <div className="space-y-4 touch-manipulation">
      <h3 className="font-semibold text-lg sm:text-xl text-foreground flex items-center gap-2">
        <Calendar className="h-5 w-5 shrink-0 text-primary" />
        향후 일정
      </h3>
      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed -mt-2">
        주간 할 일과 같은 목록이에요. 한쪽에서 바꾸면 다른 쪽도 같이 반영됩니다.
      </p>

      <AlertDialog open={deleteTarget !== null} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>삭제하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>이 일정을 삭제하면 주간 할 일에서도 사라집니다.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => void confirmRemove()}
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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
                      <button
                        type="button"
                        onClick={() => void toggleEvent(monthKey, event.id)}
                        className={`
                          h-10 w-10 sm:h-9 sm:w-9 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5
                          ${event.completed ? "bg-primary border-primary" : "border-muted-foreground"}
                        `}
                        aria-label={event.completed ? "완료 취소" : "완료"}
                      >
                        {event.completed && <Check className="h-4 w-4 text-primary-foreground" />}
                      </button>
                      <div className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg bg-accent/20 flex items-center justify-center flex-shrink-0">
                        <span className="text-sm sm:text-xs font-semibold text-accent-foreground tabular-nums">
                          {event.date}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[15px] sm:text-sm leading-snug break-words ${event.completed ? "line-through text-muted-foreground" : "text-foreground"}`}
                        >
                          {event.text}
                        </span>
                        <AuthorBadge author={event.author} className="inline-flex shrink-0" />
                      </div>
                      {event.author === currentAuthor && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ monthKey, id: event.id })}
                          className="min-h-10 min-w-10 sm:min-h-8 sm:min-w-8 inline-flex items-center justify-center rounded-lg opacity-100 sm:opacity-0 sm:group-hover:opacity-100 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-opacity shrink-0"
                          aria-label="일정 삭제"
                        >
                          <X className="h-5 w-5 sm:h-4 sm:w-4" />
                        </button>
                      )}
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
