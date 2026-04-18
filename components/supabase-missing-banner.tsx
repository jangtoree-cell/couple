"use client"

import { useEffect, useState } from "react"
import { isSupabaseConfigured } from "@/lib/supabase/client"

export function SupabaseMissingBanner() {
  const [isVercelUrl, setIsVercelUrl] = useState(false)

  useEffect(() => {
    const h = window.location.hostname
    setIsVercelUrl(h.endsWith(".vercel.app") || h.includes(".vercel.app"))
  }, [])

  if (isSupabaseConfigured()) return null

  return (
    <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3.5 text-[15px] sm:text-sm leading-relaxed text-amber-950 dark:text-amber-100">
      <p className="font-semibold text-base sm:text-sm">Supabase 연결이 필요해요</p>
      {isVercelUrl ? (
        <p className="mt-2 text-sm sm:text-xs opacity-90 leading-relaxed">
          배포 주소에서는 PC의{" "}
          <code className="rounded bg-background/50 px-1">.env.local</code> 이 전혀 적용되지 않습니다.{" "}
          <strong>Vercel</strong> → 해당 프로젝트 → <strong>Settings → Environment Variables</strong> 에{" "}
          <code className="rounded bg-background/50 px-1">NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
          <code className="rounded bg-background/50 px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> 를
          Supabase에서 복사한 값으로 <strong>같은 이름</strong>으로 넣고, 환경은{" "}
          <strong>Production과 Preview</strong> 모두 체크한 뒤 저장하세요. 그다음{" "}
          <strong>Deployments → … 메뉴 → Redeploy</strong> 로 한 번 더 배포해야 반영됩니다. 자세한 순서는{" "}
          <code className="rounded bg-background/50 px-1">docs/SUPABASE_SETUP.md</code> 를 보세요.
        </p>
      ) : (
        <p className="mt-2 text-sm sm:text-xs opacity-90 leading-relaxed">
          프로젝트 루트에 <code className="rounded bg-background/50 px-1">.env.local</code> 파일을 만들고{" "}
          <code className="rounded bg-background/50 px-1">NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
          <code className="rounded bg-background/50 px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> 를
          넣은 뒤 개발 서버를 다시 켜 주세요. 자세한 순서는{" "}
          <code className="rounded bg-background/50 px-1">docs/SUPABASE_SETUP.md</code> 를 보세요.
        </p>
      )}
    </div>
  )
}
