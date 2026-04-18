import { AccessGate } from "@/components/access-gate"
import { Header } from "@/components/header"
import { MiniCalendar } from "@/components/mini-calendar"
import { WeeklyTasks } from "@/components/weekly-tasks"
import { MonthlySchedule } from "@/components/monthly-schedule"
import { MemoBoard } from "@/components/memo-board"
import { ScrollToTop } from "@/components/scroll-to-top"
import { SupabaseMissingBanner } from "@/components/supabase-missing-banner"

export default function Home() {
  return (
    <AccessGate>
      <div className="min-h-screen bg-background">
        <Header />

        <main className="max-w-2xl mx-auto px-4 py-5 sm:py-6 space-y-6 sm:space-y-6 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(6.5rem,env(safe-area-inset-bottom))] sm:pb-8">
          <SupabaseMissingBanner />
          <section>
            <MemoBoard />
          </section>

          <section>
            <MiniCalendar />
          </section>

          <section>
            <WeeklyTasks />
          </section>

          <section>
            <MonthlySchedule />
          </section>

          <footer className="text-center py-6 sm:py-8 text-sm text-muted-foreground">
            <p>함께하는 모든 순간이 소중합니다 💕</p>
          </footer>
        </main>

        <ScrollToTop />
      </div>
    </AccessGate>
  )
}
