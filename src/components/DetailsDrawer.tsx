'use client'

import { Activity, AlertTriangle, ArrowRight, CheckCircle2, Clock, Dumbbell, Waves, X } from 'lucide-react'
import type { Exercise, ExerciseMistake } from '@/types/exercise'

interface DetailsDrawerProps {
  open: boolean
  exercise: Exercise
  related: Exercise[]
  selectedMuscle: number
  activeMistakeId: string | null
  wrongForm: boolean
  onClose: () => void
  onSelectMuscle: (index: number) => void
  onSelectMistake: (mistake: ExerciseMistake, wrong: boolean) => void
  onSelectExercise: (id: string) => void
  onFilterByMuscle: (muscle: string) => void
  onFilterByEquipment: (equipment: string) => void
}

export function DetailsDrawer({
  open,
  exercise,
  related,
  selectedMuscle,
  activeMistakeId,
  wrongForm,
  onClose,
  onSelectMuscle,
  onSelectMistake,
  onSelectExercise,
  onFilterByMuscle,
  onFilterByEquipment,
}: DetailsDrawerProps) {
  if (!open) return null

  return (
    <aside
      aria-label="Exercise details and related movements"
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-[340px] flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-float)] xl:static xl:z-auto xl:shadow-none"
    >
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3.5">
        <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Exercise Details</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details panel"
          className="rounded-lg p-1.5 text-[var(--ink-muted)] transition hover:bg-[var(--bg-surface-muted)] hover:text-[var(--ink-primary)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="thin-scroll flex-1 space-y-6 overflow-y-auto p-4">
        {/* Quick stats */}
        <section className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-2.5">
            <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              <Clock className="h-3 w-3" /> Loop
            </p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
              {exercise.durationSec}s
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-2.5">
            <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              <Activity className="h-3 w-3" /> Frames
            </p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
              {exercise.frames} <span className="text-[11px] font-normal text-[var(--ink-muted)]">@{exercise.fps}</span>
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-2.5">
            <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              <AlertTriangle className="h-3 w-3" /> Mistakes
            </p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
              {exercise.mistakes.length}
            </p>
          </div>
        </section>

        {/* Equipment */}
        <section>
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Equipment & Category
          </h4>
          <div className="flex flex-wrap gap-1.5">
            <span className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)]">
              {exercise.category}
            </span>
            {exercise.equipment.map((eq) => (
              <button
                key={eq}
                type="button"
                onClick={() => onFilterByEquipment(eq)}
                title={`Filter list by ${eq}`}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                {eq === 'Pool / Water' ? <Waves className="h-3 w-3" /> : <Dumbbell className="h-3 w-3" />}
                {eq}
              </button>
            ))}
          </div>
        </section>

        {/* Muscle activation shares */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Working Muscles
            </h4>
            <span className="text-[11px] text-[var(--ink-muted)]">Click to isolate</span>
          </div>
          <ul className="space-y-2">
            {exercise.muscles.map((muscle, idx) => {
              const muscleIndex = idx + 1
              const active = selectedMuscle === muscleIndex
              const pct = Math.round(muscle.share * 100)
              return (
                <li key={muscle.name} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => onSelectMuscle(active ? 0 : muscleIndex)}
                      className={`truncate font-medium transition ${
                        active ? 'text-[var(--accent)]' : 'text-[var(--ink-primary)] hover:text-[var(--accent)]'
                      }`}
                    >
                      {muscle.name}
                      {idx === 0 ? (
                        <span className="ml-1.5 rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
                          Primary
                        </span>
                      ) : null}
                    </button>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums text-[var(--ink-muted)]">{pct}%</span>
                      <button
                        type="button"
                        onClick={() => onFilterByMuscle(muscle.name)}
                        title={`Find exercises targeting ${muscle.name}`}
                        className="text-[11px] text-[var(--ink-muted)] underline-offset-2 hover:text-[var(--ink-primary)] hover:underline"
                      >
                        Find
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectMuscle(active ? 0 : muscleIndex)}
                    aria-label={`Highlight ${muscle.name} (${pct}% relative share)`}
                    className="block h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]"
                  >
                    <span
                      className="block h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        background: active || selectedMuscle === 0 ? 'var(--accent)' : 'var(--border-strong)',
                        opacity: active ? 1 : selectedMuscle === 0 ? Math.max(0.35, muscle.share) : 0.45,
                      }}
                    />
                  </button>
                </li>
              )
            })}
          </ul>
          <p className="mt-2 text-[11px] leading-relaxed text-[var(--ink-muted)]">
            Muscle shares indicate relative visual emphasis for coaching reference, not EMG measurements.
          </p>
        </section>

        {/* Common mistakes */}
        {exercise.mistakes.length > 0 ? (
          <section>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Common Mistakes & Form Checks
            </h4>
            <ul className="space-y-2">
              {exercise.mistakes.map((m) => {
                const isSelected = activeMistakeId === m.id
                return (
                  <li
                    key={m.id}
                    className={`rounded-xl border p-2.5 transition ${
                      isSelected
                        ? wrongForm
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-[var(--good)] bg-[var(--good-soft)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[var(--ink-primary)]">{m.label}</p>
                        <p className="mt-0.5 text-[11px] capitalize text-[var(--ink-muted)]">
                          Focus area: {m.region}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2 flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectMistake(m, true)}
                        className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                          isSelected && wrongForm
                            ? 'bg-[var(--accent)] text-white'
                            : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
                        }`}
                      >
                        <AlertTriangle className="h-3 w-3" />
                        Wrong
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectMistake(m, false)}
                        className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                          isSelected && !wrongForm
                            ? 'bg-[var(--good)] text-white'
                            : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--good)] hover:text-[var(--good)]'
                        }`}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Correct
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        ) : null}

        {/* Related exercises */}
        {related.length > 0 ? (
          <section>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Related Exercises
            </h4>
            <ul className="space-y-1">
              {related.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onSelectExercise(item.id)}
                    className="group flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition hover:bg-[var(--bg-surface-muted)]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-[var(--ink-primary)] group-hover:text-[var(--accent)]">
                        {item.name}
                      </p>
                      <p className="truncate text-[11px] text-[var(--ink-muted)]">
                        {item.primaryMuscle} · {item.equipment[0] ?? 'Bodyweight'}
                      </p>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </aside>
  )
}
