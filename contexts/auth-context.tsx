"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"

export type Author = "husband" | "wife"

const ROLE_KEY = "couple-schedule-role"

type AuthContextValue = {
  ready: boolean
  role: Author | null
  /** 0429 → 남편, 0706 → 아내 (세션에 저장되어 새로고침 후에도 유지) */
  login: (password: string) => boolean
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [role, setRole] = useState<Author | null>(null)

  useEffect(() => {
    try {
      const r = sessionStorage.getItem(ROLE_KEY)
      if (r === "husband" || r === "wife") setRole(r)
    } finally {
      setReady(true)
    }
  }, [])

  const login = useCallback((password: string) => {
    const p = password.trim()
    if (p === "0429") {
      sessionStorage.setItem(ROLE_KEY, "husband")
      setRole("husband")
      return true
    }
    if (p === "0706") {
      sessionStorage.setItem(ROLE_KEY, "wife")
      setRole("wife")
      return true
    }
    return false
  }, [])

  const logout = useCallback(() => {
    try {
      sessionStorage.removeItem(ROLE_KEY)
    } finally {
      setRole(null)
    }
  }, [])

  const value = useMemo(
    () => ({
      ready,
      role,
      login,
      logout,
    }),
    [ready, role, login, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}

export function useAuthor(): Author {
  const { role } = useAuth()
  if (!role) throw new Error("useAuthor: not logged in")
  return role
}
