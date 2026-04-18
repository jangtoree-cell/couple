"use client"

import { isSupabaseConfigured } from "@/lib/supabase/client"

export function SupabaseMissingBanner() {
  if (isSupabaseConfigured()) return null

  return (
    <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3.5 text-[15px] sm:text-sm leading-relaxed text-amber-950 dark:text-amber-100">
      <p className="font-semibold text-base sm:text-sm">Supabase 연결이 필요해요</p>
      <p className="mt-2 text-sm sm:text-xs opacity-90 leading-relaxed">
        프로젝트 루트에 <code className="rounded bg-background/50 px-1">.env.local</code> 파일을 만들고{" "}
        <code className="rounded bg-background/50 px-1">NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
        <code className="rounded bg-background/50 px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> 를
        넣은 뒤 개발 서버를 다시 켜 주세요. 자세한 순서는{" "}
        <code className="rounded bg-background/50 px-1">docs/SUPABASE_SETUP.md</code> 를 보세요.
      </p>
    </div>
  )
}
