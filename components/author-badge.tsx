"use client"

import { User } from "lucide-react"
import type { Author } from "@/contexts/auth-context"
import { cn } from "@/lib/utils"

/** 등록/수정한 사람 표시 (남편: 파란 톤, 아내: 분홍 톤) */
export function AuthorBadge({
  author,
  className,
}: {
  author: Author
  className?: string
}) {
  const isHusband = author === "husband"
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-full shrink-0 align-middle",
        isHusband ? "bg-sky-500/15 text-sky-600 dark:text-sky-400" : "bg-pink-500/15 text-pink-600 dark:text-pink-400",
        className
      )}
      title={isHusband ? "남편" : "아내"}
      aria-label={isHusband ? "남편이 작성" : "아내가 작성"}
    >
      <User className="h-3.5 w-3.5 sm:h-3.5 sm:w-3.5" strokeWidth={2.2} />
    </span>
  )
}
