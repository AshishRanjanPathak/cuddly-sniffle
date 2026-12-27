'use client'

import { ChevronLeft, ChevronRight, Pause, Play, SkipBack, SkipForward } from 'lucide-react'

interface TransportBarProps {
  playing: boolean
  frame: number
  totalFrames: number
  fps: number
  speed: number
  steps: number[][]
  onTogglePlay: () => void
  onSeek: (frame: number) => void
  onStepFrame: (delta: number) => void
  onPrevExercise: () => void
  onNextExercise: () => void
  onSpeedChange: (speed: number) => void
  disabled?: boolean
}

const SPEED_OPTIONS = [0.25, 0.5, 0.75, 1, 1.5, 2]

export function TransportBar({
  playing,
  frame,
  totalFrames,
  fps,
  speed,
  steps,
  onTogglePlay,
  onSeek,
  onStepFrame,
  onPrevExercise,
  onNextExercise,
  onSpeedChange,
  disabled = false,
}: TransportBarProps) {
  const maxFrame = Math.max(1, totalFrames - 1)
  const pct = Math.min(100, Math.max(0, (frame / maxFrame) * 100))
  const currentSec = (frame / Math.max(1, fps)).toFixed(1)
  const totalSec = (totalFrames / Math.max(1, fps)).toFixed(1)

  // Compute unique phase tick markers inside [1%, 99%]
  const markers = steps
    .map((s) => s[0])
    .filter((f) => typeof f === 'number' && f > 0 && f < maxFrame)
    .map((f) => (f / maxFrame) * 100)

  return (
    <div className="flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 p-1.5 shadow-[var(--shadow-soft)] backdrop-blur-md sm:gap-2">
      <button
        type="button"
        onClick={onPrevExercise}
        title="Previous exercise ([)"
        aria-label="Previous exercise"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={() => onStepFrame(-1)}
        title="Previous frame (←)"
        aria-label="Previous frame"
        disabled={disabled}
        className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--ink-secondary)] transition hover:bg-[var(--bg-surface-muted)] hover:text-[var(--ink-primary)] disabled:opacity-40 sm:flex"
      >
        <SkipBack className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={onTogglePlay}
        title={playing ? 'Pause (Space)' : 'Play (Space)'}
        aria-label={playing ? 'Pause' : 'Play'}
        disabled={disabled}
        className="flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[var(--ink-primary)] px-3.5 text-sm font-medium text-[var(--bg-surface)] transition hover:opacity-90 disabled:opacity-40 sm:min-w-[88px]"
      >
        {playing ? <Pause className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
        <span className="hidden sm:inline">{playing ? 'Pause' : 'Play'}</span>
      </button>

      <button
        type="button"
        onClick={() => onStepFrame(1)}
        title="Next frame (→)"
        aria-label="Next frame"
        disabled={disabled}
        className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--ink-secondary)] transition hover:bg-[var(--bg-surface-muted)] hover:text-[var(--ink-primary)] disabled:opacity-40 sm:flex"
      >
        <SkipForward className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={onNextExercise}
        title="Next exercise (])"
        aria-label="Next exercise"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
      >
        <ChevronRight className="h-4 w-4" />
      </button>

      <div className="relative mx-1.5 flex h-8 flex-1 items-center sm:mx-2.5">
        {/* Track background */}
        <div className="pointer-events-none absolute inset-x-0 h-[5px] overflow-hidden rounded-full bg-[var(--border-subtle)]">
          <div
            className="h-full rounded-full bg-[var(--accent)]"
            style={{ width: `${pct}%` }}
          />
        </div>
        {/* Phase step ticks */}
        {markers.map((leftPct, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="pointer-events-none absolute h-2.5 w-[2px] -translate-x-1/2 rounded-full bg-[var(--bg-surface)]/80 ring-1 ring-[var(--border-strong)]"
            style={{ left: `${leftPct}%` }}
          />
        ))}
        <input
          type="range"
          min={0}
          max={maxFrame}
          value={Math.min(frame, maxFrame)}
          onChange={(e) => onSeek(Number(e.target.value))}
          aria-label="Animation frame scrubber"
          className="scrubber-input relative z-10 h-6 w-full"
        />
      </div>

      <output className="hidden min-w-[104px] shrink-0 text-right text-xs tabular-nums text-[var(--ink-muted)] md:block">
        <span className="font-semibold text-[var(--ink-primary)]">{frame + 1}</span>
        <span> / {totalFrames || 0}</span>
        <span className="ml-1.5 opacity-75">{currentSec}/{totalSec}s</span>
      </output>

      <select
        value={speed}
        onChange={(e) => onSpeedChange(Number(e.target.value))}
        aria-label="Playback speed"
        className="h-9 shrink-0 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2.5 text-xs font-semibold tabular-nums text-[var(--ink-primary)] transition hover:border-[var(--border-strong)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:px-3"
      >
        {SPEED_OPTIONS.map((opt) => (
          <option key={opt} value={opt}>
            {opt}×
          </option>
        ))}
      </select>
    </div>
  )
}
