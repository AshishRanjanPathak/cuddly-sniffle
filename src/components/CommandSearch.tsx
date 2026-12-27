'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { CornerDownLeft, Dumbbell, Search, Sparkles, Star, X } from 'lucide-react'
import { HighlightText } from '@/components/HighlightText'
import { filterAndRankExercises } from '@/lib/search'
import { DEFAULT_FILTERS, type Exercise } from '@/types/exercise'

interface CommandSearchProps {
  open: boolean
  exercises: Exercise[]
  favorites: ReadonlySet<string>
  recentIds: string[]
  onClose: () => void
  onSelect: (exerciseId: string) => void
  onApplyQuickFilter: (partial: { query?: string; muscle?: string; equipment?: string }) => void
}

const QUICK_SEARCHES = [
  { label: 'Chest', muscle: 'Chest' },
  { label: 'Glutes', muscle: 'Glutes' },
  { label: 'Core / Abs', query: 'abs' },
  { label: 'Dumbbell', equipment: 'Dumbbell' },
  { label: 'Barbell', equipment: 'Barbell' },
  { label: 'Bodyweight', equipment: 'Bodyweight' },
  { label: 'Cable', equipment: 'Cable' },
  { label: 'RDL', query: 'rdl' },
  { label: 'Squat', query: 'squat' },
]

export function CommandSearch({
  open,
  exercises,
  favorites,
  recentIds,
  onClose,
  onSelect,
  onApplyQuickFilter,
}: CommandSearchProps) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLUListElement | null>(null)

  const exerciseMap = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises])

  const results = useMemo(() => {
    const trimmed = query.trim()
    if (!trimmed) {
      const recent = recentIds
        .map((id) => exerciseMap.get(id))
        .filter((e): e is Exercise => Boolean(e))
      const seen = new Set(recent.map((e) => e.id))
      const fallback = exercises.filter((e) => !seen.has(e.id)).slice(0, Math.max(0, 14 - recent.length))
      return [...recent, ...fallback].map((exercise) => ({
        exercise,
        score: 0,
        matchedFields: seen.has(exercise.id) ? ['recent'] : [],
      }))
    }
    return filterAndRankExercises(
      exercises,
      { ...DEFAULT_FILTERS, query: trimmed, sort: 'relevance' },
      favorites
    ).slice(0, 40)
  }, [query, exercises, exerciseMap, recentIds, favorites])

  useEffect(() => {
    if (!open) return
    queueMicrotask(() => {
      setQuery('')
      setActiveIndex(0)
      inputRef.current?.focus()
    })
  }, [open])

  useEffect(() => {
    if (!open) return
    const item = listRef.current?.querySelector<HTMLElement>(`[data-idx="${activeIndex}"]`)
    item?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, open])

  useEffect(() => {
    if (!open) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveIndex((prev) => (results.length ? (prev - 1 + results.length) % results.length : 0))
      } else if (e.key === 'Enter' && results[activeIndex]) {
        e.preventDefault()
        onSelect(results[activeIndex].exercise.id)
        onClose()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, results, activeIndex, onClose, onSelect])

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick exercise search"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-[10vh] backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-float)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
          <Search className="h-5 w-5 shrink-0 text-[var(--ink-muted)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActiveIndex(0)
            }}
            placeholder="Search 680 exercises, muscles, equipment, mistakes, or aliases (db, rdl, abs)…"
            className="w-full bg-transparent text-[15px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setActiveIndex(0)
                inputRef.current?.focus()
              }}
              className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--ink-primary)]"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
          <kbd className="hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--ink-muted)] sm:inline-block">
            ESC
          </kbd>
        </div>

        {!query.trim() ? (
          <div className="border-b border-[var(--border-subtle)] px-4 py-2.5">
            <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              <Sparkles className="h-3 w-3" />
              Quick filters
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_SEARCHES.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => {
                    onApplyQuickFilter(chip)
                    onClose()
                  }}
                  className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <ul ref={listRef} className="thin-scroll max-h-[52vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <li className="px-4 py-10 text-center text-sm text-[var(--ink-muted)]">
              No exercises matched &ldquo;{query}&rdquo;. Try a muscle name, equipment type, or shorthand like &ldquo;db&rdquo; or &ldquo;rdl&rdquo;.
            </li>
          ) : (
            results.map(({ exercise, matchedFields }, idx) => {
              const isActive = idx === activeIndex
              const isFav = favorites.has(exercise.id)
              return (
                <li key={exercise.id} data-idx={idx}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      onSelect(exercise.id)
                      onClose()
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                      isActive ? 'bg-[var(--bg-surface-muted)]' : 'hover:bg-[var(--bg-surface-muted)]/60'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-[var(--ink-primary)]">
                          <HighlightText text={exercise.name} query={query} />
                        </span>
                        {isFav ? <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" /> : null}
                        {matchedFields.includes('recent') ? (
                          <span className="rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--ink-muted)]">
                            Recent
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--ink-muted)]">
                        <span className="font-medium text-[var(--ink-secondary)]">{exercise.primaryMuscle}</span>
                        <span>·</span>
                        <span>{exercise.category}</span>
                        {exercise.equipment.length > 0 ? (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <Dumbbell className="h-3 w-3" />
                              {exercise.equipment.slice(0, 2).join(', ')}
                            </span>
                          </>
                        ) : null}
                        {query.trim() && matchedFields.length > 0 && !matchedFields.includes('name') ? (
                          <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.2 text-[10px] font-medium text-[var(--accent)]">
                            via {matchedFields[0]}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    {isActive ? (
                      <CornerDownLeft className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
                    ) : null}
                  </button>
                </li>
              )
            })
          )}
        </ul>

        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 px-4 py-2 text-[11px] text-[var(--ink-muted)]">
          <span>
            {query.trim()
              ? `Showing top ${results.length} matches`
              : `${recentIds.length ? 'Recent & suggested' : 'Browse all'} · ${exercises.length} exercises indexed`}
          </span>
          <span className="hidden sm:inline">↑↓ navigate · Enter open · Esc close</span>
        </div>
      </div>
    </div>
  )
}
