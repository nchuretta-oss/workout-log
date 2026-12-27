import { formatDuration } from "@/lib/format";
import { formatDistance, type WorkoutSport } from "@/lib/sports";
import {
  describeStep,
  intensityLabel,
  plannedTotals,
  stepKindLabel,
  type StructuredStep,
} from "@/lib/structure-plan";

function StepRow({ step, sport }: { step: StructuredStep; sport: WorkoutSport }) {
  if (step.steps.length > 0) {
    const totals = plannedTotals(step.steps);
    return (
      <li className="rounded-sm border border-[var(--line)] bg-[var(--bg)] p-3">
        <p className="kicker">Repeat {step.repeatCount} times</p>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {[
            totals.durationSeconds > 0 ? formatDuration(totals.durationSeconds * step.repeatCount) : null,
            totals.distanceMeters > 0
              ? formatDistance(totals.distanceMeters * step.repeatCount, sport)
              : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <ol className="mt-3 space-y-2">
          {step.steps.map((child, index) => (
            <StepRow key={`${child.kind}-${index}`} step={child} sport={sport} />
          ))}
        </ol>
      </li>
    );
  }

  const amount =
    step.measure === "distance"
      ? formatDistance(step.distanceMeters, sport)
      : formatDuration(step.durationSeconds ?? 0);
  return (
    <li className="rounded-sm bg-[var(--panel-2)] px-3 py-2">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="kicker">{stepKindLabel(step.kind)}</p>
          <p className="mt-1 font-semibold">
            {amount}
            {step.repeatCount > 1 ? ` × ${step.repeatCount}` : ""}
          </p>
        </div>
        <p className="text-right text-sm text-[var(--muted)]">
          {step.intensityType
            ? `${intensityLabel(step.intensityType)}${step.intensityTarget ? ` ${step.intensityTarget}` : ""}`
            : "Open"}
        </p>
      </div>
      <p className="sr-only">{describeStep(step, sport)}</p>
    </li>
  );
}

export function StructurePreview({
  steps,
  sport,
}: {
  steps: StructuredStep[];
  sport: WorkoutSport;
}) {
  const totals = plannedTotals(steps);
  return (
    <section className="panel p-4">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="kicker">Planned structure</p>
          <h3 className="text-2xl font-bold">Steps</h3>
        </div>
        <p className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)]">
          {[
            totals.durationSeconds > 0 ? formatDuration(totals.durationSeconds) : null,
            totals.distanceMeters > 0 ? formatDistance(totals.distanceMeters, sport) : null,
          ]
            .filter(Boolean)
            .join(" · ") || "No total yet"}
        </p>
      </div>
      {steps.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">No steps yet.</p>
      ) : (
        <ol className="space-y-2">
          {steps.map((step, index) => (
            <StepRow key={`${step.kind}-${index}`} step={step} sport={sport} />
          ))}
        </ol>
      )}
    </section>
  );
}
