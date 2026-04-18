import type { Author } from "@/contexts/auth-context"

export type MemoRow = {
  id: string
  text: string
  color: string
  author: Author
  created_at: string
}

export type TaskRow = {
  id: string
  date_key: string
  text: string
  completed: boolean
  author: Author
  created_at: string
  updated_at: string
}

export type MonthlyEventRow = {
  id: string
  year: number
  month: number
  day: number
  text: string
  author: Author
  created_at: string
}
