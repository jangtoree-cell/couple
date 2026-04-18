"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Plus, Check, Calendar, Trash2 } from "lucide-react"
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

interface Task {
  id: string
  text: string
  completed: boolean
  author: Author
  created_at: string
}

interface DayTasks {
  [dateKey: string]: Task[]
}

function rowsToDayTasks(rows: TaskRow[]): DayTasks {
  const m: DayTasks = {}
  for (const r of rows) {
    if (!m[r.date_key]) m[r.date_key] = []
    m[r.date_key].push({
      id: r.id,
      text: r.text,
      completed: r.completed,
      author: r.author,
      created_at: r.created_at,
    })
  }
  for (const k of Object.keys(m)) {
    m[k].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )
  }
  return m
}

/** 서울 기준 YYYY-MM-DD */
function getSeoulDateKey(d: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d)
  const y = parts.find((p) => p.type === "year")?.value ?? "1970"
  const mo = parts.find((p) => p.type === "month")?.value ?? "01"
  const day = parts.find((p) => p.type === "day")?.value ?? "01"
  return `${y}-${mo}-${day}`
}

/** 뉴욕 기준 YYYY-MM-DD */
function getNewYorkDateKey(d: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d)
  const y = parts.find((p) => p.type === "year")?.value ?? "1970"
  const mo = parts.find((p) => p.type === "month")?.value ?? "01"
  const day = parts.find((p) => p.type === "day")?.value ?? "01"
  return `${y}-${mo}-${day}`
}

function getWeekDatesFromSunday(anchor: Date): string[] {
  const keys: string[] = []
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).formatToParts(anchor)
  const y = parseInt(parts.find((p) => p.type === "year")?.value ?? "1970", 10)
  const mo = parseInt(parts.find((p) => p.type === "month")?.value ?? "1", 10) - 1
  const day = parseInt(parts.find((p) => p.type === "day")?.value ?? "1", 10)
  const wd = parts.find((p) => p.type === "weekday")?.value ?? "Sun"
  const dow =
    wd === "Sun" ? 0 : wd === "Mon" ? 1 : wd === "Tue" ? 2 : wd === "Wed" ? 3 : wd === "Thu" ? 4 : wd === "Fri" ? 5 : 6
  const noonSeoul = Date.UTC(y, mo, day, 12, 0, 0)
  const sunday = new Date(noonSeoul - dow * 24 * 60 * 60 * 1000)
  for (let i = 0; i < 7; i++) {
    const d = new Date(sunday.getTime() + i * 24 * 60 * 60 * 1000)
    keys.push(getSeoulDateKey(d))
  }
  return keys
}

function getNextWeekDatesFromSunday(anchor: Date): string[] {
  const thisWeek = getWeekDatesFromSunday(anchor)
  const last = thisWeek[6]
  const [y, m, d] = last.split("-").map((x) => parseInt(x, 10))
  const nextSunday = new Date(Date.UTC(y, m - 1, d + 1, 12, 0, 0))
  return getWeekDatesFromSunday(nextSunday)
}

function formatDayLabel(dateKey: string): string {
  const [ys, ms, ds] = dateKey.split("-")
  const y = parseInt(ys, 10)
  const mo = parseInt(ms, 10) - 1
  const day = parseInt(ds, 10)
  const d = new Date(y, mo, day)
  return d.toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "short" })
}

const TASK_COLUMNS = "id, date_key, text, completed, author, created_at, updated_at" as const

export function WeeklyTasks() {
  const currentAuthor = useAuthor()
  const [tasks, setTasks] = useState<DayTasks>({})
  const [selectedDate, setSelectedDate] = useState<string>("")
  const [newTask, setNewTask] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{ dateKey: string; taskId: string } | null>(null)

  const now = useMemo(() => new Date(), [])
  const thisWeekKeys = useMemo(() => getWeekDatesFromSunday(now), [now])
  const nextWeekKeys = useMemo(() => getNextWeekDatesFromSunday(now), [now])
  const allKeys = useMemo(() => [...thisWeekKeys, ...nextWeekKeys], [thisWeekKeys, nextWeekKeys])

  const todaySeoul = getSeoulDateKey(now)
  const todayNY = getNewYorkDateKey(now)

  const loadTasks = useCallback(async () => {
    const sb = getSupabaseBrowserClient()
    if (!sb) {
      setLoading(false)
      return
    }
    setError(null)
    const { data, error: qErr } = await sb
      .from("tasks")
      .select(TASK_COLUMNS)
      .in("date_key", allKeys)
    if (qErr) {
      setError(qErr.message)
      setTasks({})
    } else {
      setTasks(rowsToDayTasks(data as TaskRow[]))
    }
    setLoading(false)
  }, [allKeys])

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setLoading(false)
      return
    }
    void loadTasks()
  }, [loadTasks])

  useEffect(() => {
    const sb = getSupabaseBrowserClient()
    if (!sb) return
    const ch = sb
      .channel("tasks-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks" },
        () => {
          void loadTasks()
        }
      )
      .subscribe()
    return () => {
      void sb.removeChannel(ch)
    }
  }, [loadTasks])

  useEffect(() => {
    if (!selectedDate && thisWeekKeys.length) setSelectedDate(thisWeekKeys[0])
  }, [thisWeekKeys, selectedDate])

  const addTask = async () => {
    if (!newTask.trim() || !selectedDate) return
    const sb = getSupabaseBrowserClient()
    if (!sb) return
    const { data, error: insErr } = await sb
      .from("tasks")
      .insert({
        date_key: selectedDate,
        text: newTask.trim(),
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
    const t: Task = {
      id: row.id,
      text: row.text,
      completed: row.completed,
      author: row.author,
      created_at: row.created_at,
    }
    setTasks((prev) => {
      const list = [...(prev[selectedDate] || []), t].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      )
      return { ...prev, [selectedDate]: list }
    })
    setNewTask("")
  }

  const toggleTask = async (dateKey: string, taskId: string) => {
    const sb = getSupabaseBrowserClient()
    if (!sb) return
    const list = tasks[dateKey] || []
    const task = list.find((x) => x.id === taskId)
    if (!task) return
    const next = !task.completed
    const { error: upErr } = await sb.from("tasks").update({ completed: next }).eq("id", taskId)
    if (upErr) {
      setError(upErr.message)
      return
    }
    setTasks((prev) => ({
      ...prev,
      [dateKey]: (prev[dateKey] || []).map((x) =>
        x.id === taskId ? { ...x, completed: next } : x
      ),
    }))
  }

  const confirmDeleteTask = async () => {
    if (!deleteTarget) return
    const { dateKey, taskId } = deleteTarget
    const list = tasks[dateKey] || []
    const task = list.find((x) => x.id === taskId)
    if (!task || task.author !== currentAuthor) {
      setDeleteTarget(null)
      return
    }
    const sb = getSupabaseBrowserClient()
    if (!sb) return
    const { error: delErr } = await sb.from("tasks").delete().eq("id", taskId)
    if (delErr) {
      setError(delErr.message)
      return
    }
    setTasks((prev) => ({
      ...prev,
      [dateKey]: (prev[dateKey] || []).filter((x) => x.id !== taskId),
    }))
    setDeleteTarget(null)
  }

  /** 서울·뉴욕 오늘이 겹칠 때: 안쪽 빨강 2px + 간격 + 바깥 파랑 3px(두께 차이로 둘 다 보임) */
  function todayBorderClasses(
    isTodaySeoul: boolean,
    isTodayNY: boolean,
    isSelected: boolean
  ): string {
    if (isSelected) return ""
    if (isTodaySeoul && isTodayNY) {
      return "shadow-[0_0_0_2px_rgb(239_68_68),0_0_0_4px_var(--background),0_0_0_7px_rgb(59_130_246)]"
    }
    if (isTodaySeoul) return "shadow-[0_0_0_3px_rgb(59_130_246)]"
    if (isTodayNY) return "shadow-[0_0_0_2px_rgb(239_68_68)]"
    return ""
  }

  const renderWeekRow = (label: string, keys: string[]) => (
    <div className="mb-4">
      <p className="text-sm font-medium text-muted-foreground mb-2">{label}</p>
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5 w-full touch-manipulation">
        {keys.map((dateKey, index) => {
          const isTodaySeoul = dateKey === todaySeoul
          const isTodayNY = dateKey === todayNY
          const isSelected = selectedDate === dateKey
          const [ys, ms, ds] = dateKey.split("-")
          const d = new Date(parseInt(ys, 10), parseInt(ms, 10) - 1, parseInt(ds, 10))
          const weekday = d.toLocaleDateString("ko-KR", { weekday: "short" })
          const dayNum = d.getDate()
          const isSunday = index === 0
          const isSaturday = index === 6

          const weekdayClass = isSelected
            ? "text-primary-foreground/90"
            : isSunday
              ? "text-red-600 font-semibold"
              : isSaturday
                ? "text-blue-600 font-semibold"
                : "text-muted-foreground"

          const dayNumClass = isSelected
            ? "text-primary-foreground"
            : isSunday
              ? "text-red-600"
              : isSaturday
                ? "text-blue-600"
                : "text-foreground"

          return (
            <button
              key={dateKey}
              type="button"
              onClick={() => setSelectedDate(dateKey)}
              className={`
                min-w-0 min-h-[3rem] sm:min-h-0 w-full py-2 sm:py-2.5 rounded-xl text-center transition-all active:scale-[0.98]
                ${isSelected ? "bg-primary text-primary-foreground shadow-md ring-2 ring-primary/30" : `bg-secondary hover:bg-secondary/80 ${todayBorderClasses(isTodaySeoul, isTodayNY, isSelected)}`}
              `}
            >
              <div className={`text-xs sm:text-[11px] leading-tight ${weekdayClass}`}>{weekday}</div>
              <div className={`text-base sm:text-base font-semibold tabular-nums mt-0.5 ${dayNumClass}`}>{dayNum}</div>
            </button>
          )
        })}
      </div>
    </div>
  )

  const dayTasks = selectedDate ? tasks[selectedDate] || [] : []

  return (
    <div className="bg-card rounded-2xl p-4 sm:p-6 shadow-sm border border-border">
      <h3 className="font-semibold text-lg sm:text-xl text-foreground flex items-center gap-2 mb-1.5">
        <Calendar className="h-5 w-5 shrink-0 text-accent" />
        이번 주 · 다음 주 할 일
      </h3>
      <p className="text-[13px] sm:text-sm text-muted-foreground leading-relaxed mb-4">
        날짜는 한국(서울) 기준이에요. <span className="text-blue-600 font-medium">파란 테두리(조금 두껍게)</span>는 한국 오늘,{" "}
        <span className="text-red-600 font-medium">빨간 테두리(얇게)</span>는 뉴욕 오늘이에요. 둘 다 해당되면 안쪽 빨강·바깥 파랑으로 겹쳐 보여요.
      </p>
      <p className="text-[12px] sm:text-xs text-muted-foreground leading-relaxed -mt-2 mb-4">
        아래 할 일은 「향후 일정」과 같은 목록이에요. 한쪽에서 바꾸면 같이 반영됩니다.
      </p>

      <AlertDialog open={deleteTarget !== null} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>삭제하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>이 할 일을 삭제하면 향후 일정에서도 사라집니다.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => void confirmDeleteTask()}
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {error && (
        <p className="text-[15px] sm:text-sm leading-snug text-destructive mb-3" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-base text-muted-foreground py-5">불러오는 중…</p>
      ) : (
        <>
          {renderWeekRow("이번 주", thisWeekKeys)}
          {renderWeekRow("다음 주", nextWeekKeys)}

          {selectedDate && (
            <div className="mt-4 pt-4 border-t border-border">
              <h4 className="text-base font-semibold text-foreground mb-3">
                {formatDayLabel(selectedDate)}
              </h4>
              <div className="flex gap-2 mb-3 touch-manipulation">
                <Input
                  placeholder="할 일"
                  value={newTask}
                  onChange={(e) => setNewTask(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && void addTask()}
                  className="flex-1 min-w-0 text-base sm:text-sm"
                  disabled={!isSupabaseConfigured()}
                />
                <Button
                  size="icon"
                  onClick={() => void addTask()}
                  disabled={!isSupabaseConfigured()}
                  className="h-11 w-11 shrink-0 sm:h-9 sm:w-9"
                >
                  <Plus className="h-5 w-5 sm:h-4 sm:w-4" />
                </Button>
              </div>

              <div className="space-y-2.5">
                {dayTasks.map((task) => (
                  <div
                    key={task.id}
                    className={`
                      w-full flex items-center gap-2 sm:gap-3 min-h-[3.25rem] p-3 rounded-xl transition-colors touch-manipulation
                      ${task.completed ? "bg-secondary/50 opacity-70" : "bg-secondary hover:bg-secondary/80"}
                    `}
                  >
                    <button
                      type="button"
                      onClick={() => void toggleTask(selectedDate, task.id)}
                      className={`
                        h-11 w-11 sm:h-9 sm:w-9 rounded-full border-2 flex items-center justify-center flex-shrink-0
                        ${task.completed ? "bg-primary border-primary" : "border-muted-foreground"}
                      `}
                      aria-label={task.completed ? "완료 취소" : "완료"}
                    >
                      {task.completed && <Check className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-primary-foreground" />}
                    </button>
                    <div className="flex-1 min-w-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-left">
                      <span
                        className={`text-[15px] sm:text-base leading-snug break-words ${task.completed ? "line-through text-muted-foreground" : "text-foreground"}`}
                      >
                        {task.text}
                      </span>
                      <AuthorBadge author={task.author} className="inline-flex shrink-0" />
                    </div>
                    {task.author === currentAuthor && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ dateKey: selectedDate, taskId: task.id })}
                        className="min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 shrink-0 inline-flex items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                        aria-label="할 일 삭제"
                      >
                        <Trash2 className="h-5 w-5 sm:h-4 sm:w-4" />
                      </button>
                    )}
                  </div>
                ))}
                {dayTasks.length === 0 && (
                  <p className="text-sm sm:text-base text-muted-foreground text-center py-5">
                    등록된 할 일이 없습니다
                  </p>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
