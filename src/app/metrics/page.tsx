import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { MetricChart } from "@/components/MetricChart";
import { requireUser } from "@/lib/auth";
import { formatDuration } from "@/lib/format";
import { getTrainingMetrics } from "@/lib/metrics";

export const dynamic = "force-dynamic";

export default async function MetricsPage() {
  const user = await requireUser();
  const metrics = await getTrainingMetrics(user.visitorId);

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto w-full max-w-4xl space-y-4 px-4 py-6 sm:px-6">
        <div>
          <p className="kicker">Your training</p>
          <h2 className="mt-1 text-4xl font-bold leading-none">Graphs</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Metrics come only from workouts logged on this account.
          </p>
        </div>

        {metrics.sessionCount === 0 ? (
          <section className="panel px-5 py-10 text-center">
            <p className="text-2xl font-bold">No workouts yet</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-[var(--muted)]">
              Log a session to see workouts over time, totals, and weight or duration trends.
            </p>
            <Link href="/workouts/new" className="btn-primary mt-6">
              Log a workout
            </Link>
          </section>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <section className="panel p-4">
                <p className="kicker">Sessions</p>
                <p className="mt-1 text-4xl font-bold">{metrics.sessionCount}</p>
              </section>
              <section className="panel p-4">
                <p className="kicker">Total volume</p>
                <p className="mt-1 text-4xl font-bold">
                  {metrics.totalVolume}
                  <span className="ml-1 text-lg text-[var(--muted)]">{metrics.weightUnit}</span>
                </p>
              </section>
              <section className="panel p-4">
                <p className="kicker">Sets / time</p>
                <p className="mt-1 text-4xl font-bold">{metrics.setCount}</p>
                <p className="text-sm text-[var(--muted)]">
                  {formatDuration(metrics.totalDurationSeconds)} logged
                </p>
              </section>
            </div>

            <MetricChart
              title="Workouts over time"
              unit="sessions"
              points={metrics.sessions.map((point) => ({
                label: point.date,
                value: point.sessions,
              }))}
            />
            <MetricChart
              title={metrics.trendLabel}
              unit={metrics.trendUnit}
              points={metrics.trend.map((point) => ({
                label: point.date,
                value: point.value,
              }))}
            />
          </>
        )}
      </main>
    </div>
  );
}
