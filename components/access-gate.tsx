"use client"

import { useState } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Heart } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"

/** 첫 화면(로그인)용 옅은 웨딩 사진 — `public/login-bg.jpg` (= 배경.jpg) */
function LoginBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden>
      {/* z-index 음수는 body 배경 뒤로 깔려 안 보일 수 있어 z-0 사용 */}
      <Image
        src="/login-bg.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-[center_25%] opacity-[0.64] sm:opacity-[0.60]"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-background/64 via-background/54 to-background/70" />
      <div className="absolute inset-0 backdrop-blur-[0.5px]" />
    </div>
  )
}

export function AccessGate({ children }: { children: React.ReactNode }) {
  const { ready, role, login } = useAuth()
  const [value, setValue] = useState("")
  const [error, setError] = useState(false)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (login(value.trim())) {
      setError(false)
      setValue("")
    } else {
      setError(true)
    }
  }

  if (!ready) {
    return (
      <div className="relative isolate min-h-dvh flex items-center justify-center px-4">
        <LoginBackdrop />
        <p className="relative z-10 text-base text-muted-foreground">불러오는 중…</p>
      </div>
    )
  }

  if (!role) {
    return (
      <div className="relative isolate flex min-h-dvh flex-col items-center justify-center px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[env(safe-area-inset-top)]">
        <LoginBackdrop />
        <div className="relative z-10 w-full max-w-sm space-y-7 text-center">
          <div className="flex justify-center">
            <div className="w-[4.5rem] h-[4.5rem] rounded-full bg-primary/15 backdrop-blur-sm border border-primary/10 flex items-center justify-center shadow-sm">
              <Heart className="h-10 w-10 text-primary fill-primary" />
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-foreground tracking-tight drop-shadow-sm">
              우리의 일정
            </h1>
            <p className="text-base text-muted-foreground mt-3 leading-relaxed">
              비밀번호를 입력해 주세요.
            </p>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <Input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              placeholder="비밀번호"
              value={value}
              onChange={(e) => {
                setValue(e.target.value)
                setError(false)
              }}
              className="text-center tracking-[0.35em] text-lg bg-background/75 backdrop-blur-sm border-border/80 shadow-sm"
            />
            {error && (
              <p className="text-[15px] text-destructive drop-shadow-sm">비밀번호가 맞지 않아요.</p>
            )}
            <Button type="submit" className="w-full min-h-12 text-base shadow-md">
              입장하기
            </Button>
          </form>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
