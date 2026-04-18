"use client"

import { ArrowLeft, Heart } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export function Header() {
  const { role, logout } = useAuth()
  const today = new Date()
  const formattedDate = today.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  })

  return (
    <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border pt-[env(safe-area-inset-top)]">
      <div className="max-w-2xl mx-auto px-4 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] py-3 sm:py-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-11 h-11 sm:w-10 sm:h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <Heart className="h-5 w-5 sm:h-5 sm:w-5 text-primary fill-primary" />
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-lg sm:text-xl text-foreground tracking-tight">우리의 일정</h1>
              <p className="text-sm text-muted-foreground leading-snug line-clamp-2 sm:truncate sm:line-clamp-none">{formattedDate}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-11 min-w-11 sm:min-h-9 sm:min-w-0 px-2 sm:px-3 text-muted-foreground hover:text-foreground gap-1"
              onClick={() => logout()}
              title="로그인 화면으로 돌아가기"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="text-xs max-[380px]:hidden">로그인으로</span>
            </Button>
            <div
              className={cn(
                "w-9 h-9 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[11px] sm:text-[10px] font-semibold border-2 transition-opacity",
                role === "husband"
                  ? "bg-sky-500/20 text-sky-800 border-sky-500/50 opacity-100"
                  : "bg-accent/10 text-accent-foreground border-transparent opacity-40"
              )}
              title="남편"
            >
              남
            </div>
            <div
              className={cn(
                "w-9 h-9 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[11px] sm:text-[10px] font-semibold border-2 transition-opacity",
                role === "wife"
                  ? "bg-pink-500/20 text-pink-800 border-pink-500/50 opacity-100"
                  : "bg-primary/10 text-primary border-transparent opacity-40"
              )}
              title="아내"
            >
              여
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
