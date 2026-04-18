"use client"

import { useCallback, useEffect, useState } from "react"
import { ArrowLeft, Plus, X, StickyNote } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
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
import type { MemoRow } from "@/lib/supabase/types"

interface Memo {
  id: string
  text: string
  createdAt: Date
  color: string
  author: Author
}

const COLORS = [
  "bg-amber-100 border-amber-200",
  "bg-rose-100 border-rose-200",
  "bg-sky-100 border-sky-200",
  "bg-lime-100 border-lime-200",
  "bg-violet-100 border-violet-200",
]

function rowToMemo(row: MemoRow): Memo {
  return {
    id: row.id,
    text: row.text,
    color: row.color,
    author: row.author,
    createdAt: new Date(row.created_at),
  }
}

export function MemoBoard() {
  const currentAuthor = useAuthor()
  const [memos, setMemos] = useState<Memo[]>([])
  const [newMemo, setNewMemo] = useState("")
  const [isAdding, setIsAdding] = useState(false)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deleteMemoId, setDeleteMemoId] = useState<string | null>(null)

  const loadMemos = useCallback(async () => {
    const sb = getSupabaseBrowserClient()
    if (!sb) {
      setLoading(false)
      return
    }
    setError(null)
    const { data, error: qErr } = await sb
      .from("memos")
      .select("*")
      .order("created_at", { ascending: false })
    if (qErr) {
      setError(qErr.message)
      setMemos([])
    } else {
      setMemos((data as MemoRow[]).map(rowToMemo))
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setLoading(false)
      return
    }
    void loadMemos()
  }, [loadMemos])

  useEffect(() => {
    const sb = getSupabaseBrowserClient()
    if (!sb) return
    const ch = sb
      .channel("memos-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "memos" },
        () => {
          void loadMemos()
        }
      )
      .subscribe()
    return () => {
      void sb.removeChannel(ch)
    }
  }, [loadMemos])

  const addMemo = async () => {
    if (!newMemo.trim()) return
    const sb = getSupabaseBrowserClient()
    if (!sb) return
    const color = COLORS[Math.floor(Math.random() * COLORS.length)]
    const { data, error: insErr } = await sb
      .from("memos")
      .insert({
        text: newMemo.trim(),
        color,
        author: currentAuthor,
      })
      .select("*")
      .single()
    if (insErr) {
      setError(insErr.message)
      return
    }
    setMemos((prev) => [rowToMemo(data as MemoRow), ...prev])
    setNewMemo("")
    setIsAdding(false)
  }

  const confirmRemoveMemo = async () => {
    if (!deleteMemoId) return
    const id = deleteMemoId
    const sb = getSupabaseBrowserClient()
    if (!sb) return
    const { error: delErr } = await sb.from("memos").delete().eq("id", id)
    if (delErr) {
      setError(delErr.message)
      return
    }
    setMemos((prev) => prev.filter((m) => m.id !== id))
    setDeleteMemoId(null)
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full rounded-2xl border border-border bg-gradient-to-r from-primary/10 via-card to-accent/10 p-5 sm:p-5 text-center shadow-sm transition hover:shadow-md active:scale-[0.99] touch-manipulation min-h-[4.5rem]"
      >
        <p className="text-lg sm:text-lg font-semibold text-foreground">서로에게 할말♡</p>
        <p className="text-sm text-muted-foreground mt-1.5">눌러서 메모장 열기</p>
      </button>
    )
  }

  return (
    <div className="bg-card rounded-2xl p-4 sm:p-6 shadow-sm border border-border touch-manipulation">
      <div className="flex items-center gap-2 mb-4">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="shrink-0 -ml-2 gap-1"
          onClick={() => setOpen(false)}
        >
          <ArrowLeft className="h-4 w-4" />
          뒤로
        </Button>
        <h3 className="font-semibold text-lg sm:text-xl text-foreground flex items-center gap-2 min-w-0">
          <StickyNote className="h-5 w-5 text-accent shrink-0" />
          메모장
        </h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsAdding(!isAdding)}
          className="text-primary hover:text-primary ml-auto shrink-0"
          disabled={!isSupabaseConfigured()}
        >
          <Plus className="h-4 w-4 mr-1" />
          새 메모
        </Button>
      </div>

      {error && (
        <p className="text-[15px] sm:text-sm leading-snug text-destructive mb-3" role="alert">
          {error}
        </p>
      )}

      <AlertDialog open={deleteMemoId !== null} onOpenChange={(o) => !o && setDeleteMemoId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>삭제하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>이 메모를 삭제합니다. 되돌릴 수 없어요.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => void confirmRemoveMemo()}
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {isAdding && (
        <div className="mb-4 p-3 rounded-lg border border-dashed border-primary/50 bg-primary/5">
          <Textarea
            placeholder="메모를 작성하세요..."
            value={newMemo}
            onChange={(e) => setNewMemo(e.target.value)}
            className="mb-2 min-h-[100px] resize-none text-base leading-relaxed"
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setIsAdding(false)
                setNewMemo("")
              }}
            >
              취소
            </Button>
            <Button size="sm" onClick={() => void addMemo()} disabled={!isSupabaseConfigured()}>
              저장
            </Button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-base text-muted-foreground text-center py-10">불러오는 중…</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {memos.map((memo) => (
            <div
              key={memo.id}
              className={`p-4 rounded-xl border ${memo.color} group relative transition-transform hover:scale-[1.01]`}
            >
              <button
                type="button"
                onClick={() => setDeleteMemoId(memo.id)}
                className="absolute top-2 right-2 min-h-10 min-w-10 inline-flex items-center justify-center rounded-lg opacity-100 sm:opacity-0 sm:group-hover:opacity-100 text-foreground/50 hover:text-destructive hover:bg-destructive/10 transition-opacity"
                aria-label="메모 삭제"
              >
                <X className="h-5 w-5" />
              </button>
              <p className="text-base leading-relaxed text-foreground whitespace-pre-wrap pr-12 sm:pr-10">
                {memo.text}
                <AuthorBadge author={memo.author} className="inline-flex align-middle ml-1" />
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                {memo.createdAt.toLocaleDateString("ko-KR", {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
          ))}
        </div>
      )}

      {!loading && memos.length === 0 && (
        <div className="text-center py-8">
          <StickyNote className="h-12 w-12 text-muted-foreground/30 mx-auto mb-2" />
          <p className="text-base leading-relaxed text-muted-foreground px-2">
            {isSupabaseConfigured()
              ? "메모가 없습니다. 새 메모를 추가해보세요!"
              : "Supabase를 연결하면 메모가 서버에 저장돼요."}
          </p>
        </div>
      )}
    </div>
  )
}
