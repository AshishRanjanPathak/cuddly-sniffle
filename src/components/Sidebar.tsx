'use client'

import { memo, useEffect, useMemo, useRef, useState } from 'react'
import {
  Box,
  ChevronDown,
  ChevronUp,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react'
import { HighlightText } from '@/components/HighlightText'
import type {
  CatalogFacets,
  Exercise,
  MuscleScope,
  SearchFilters,
  SearchResult,
  SortOption,
} from '@/types/exercise'

interface SidebarProps {
  openMobile: boolean
  collapsedDesktop: boolean
  totalCount: number
  results: SearchResult[]
  filters: SearchFilters
  facets: CatalogFacets
  activeId: string
  favorites: ReadonlySet<string>
  onCloseMobile: () => void
  onSelectExercise: (id: string) => void
  onUpdateFilters: (patch: Partial<SearchFilters>) => void
  onResetFilters: () => void
  onOpenCommand: () => void
  onToggleFavorite: (id: string) => void
}

interface ExerciseRowProps {
  exercise: Exercise
  active: boolean
  favorite: boolean
  query: string
  matchedFields: string[]
  onSelect: (id: string) => void
  onToggleFavorite: (id: string) => void
}

const ExerciseRow = memo(function ExerciseRow({
  exercise,
  active,
  favorite,
  query,
  matchedFields,
  onSelect,
  onToggleFavorite,
}: ExerciseRowProps) {
  const showMatchHint =
    query.trim().length > 0 && matchedFields.length > 0 && !matchedFields.includes('name')

  return (
    <li className="exercise-row group relative">
      <button
        type="button"
        data-exercise-id={exercise.id}
        aria-current={active ? 'true' : undefined}
        onClick={() => onSelect(exercise.id)}
        className={`flex w-full items-start justify-between gap-2 rounded-xl px-3 py-2.5 pr-9 text-left transition ${
          active
            ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)] shadow-xs'
            : 'text-[var(--ink-primary)] hover:bg-[var(--bg-surface-muted)]'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13.5px] font-medium leading-snug">
            {active ? (
              exercise.name
            ) : (
              <HighlightText text={exercise.name} query={query} />
            )}
          </div>
          <div
            className={`mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] leading-tight ${
              active ? 'text-[var(--bg-surface)]/75' : 'text-[var(--ink-muted)]'
            }`}
          >
            <span className="truncate font-medium">{exercise.primaryMuscle}</span>
            <span>·</span>
            <span className="truncate">{exercise.equipment[0] ?? 'Bodyweight'}</span>
            {showMatchHint ? (
              <span
                className={`rounded px-1 py-0.2 text-[10px] font-medium ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-[var(--accent-soft)] text-[var(--accent)]'
                }`}
              >
                {matchedFields[0]}
              </span>
            ) : null}
          </div>
        </div>
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          onToggleFavorite(exercise.id)
        }}
        aria-label={favorite ? `Remove ${exercise.name} from saved` : `Save ${exercise.name}`}
        className={`absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 transition ${
          favorite
            ? 'opacity-100 text-amber-400'
            : active
              ? 'opacity-60 text-[var(--bg-surface)]/70 hover:opacity-100'
              : 'opacity-0 text-[var(--ink-muted)] hover:bg-[var(--bg-surface)] hover:text-amber-500 group-hover:opacity-100 focus-visible:opacity-100'
        }`}
      >
        <Star className={`h-3.5 w-3.5 ${favorite ? 'fill-amber-400' : ''}`} />
      </button>
    </li>
  )
})

function toggleArrayItem(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
}

export function Sidebar({
  openMobile,
  collapsedDesktop,
  totalCount,
  results,
  filters,
  facets,
  activeId,
  favorites,
  onCloseMobile,
  onSelectExercise,
  onUpdateFilters,
  onResetFilters,
  onOpenCommand,
  onToggleFavorite,
}: SidebarProps) {
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [showAllEquipment, setShowAllEquipment] = useState(false)
  const listRef = useRef<HTMLUListElement | null>(null)

  const activeFilterCount =
    filters.muscles.length +
    filters.categories.length +
    filters.equipment.length +
    (filters.region ? 1 : 0) +
    (filters.muscleScope === 'primary' && filters.muscles.length > 0 ? 1 : 0)

  const hasAnyFilter = activeFilterCount > 0 || filters.query.trim().length > 0 || filters.favoritesOnly

  const displayedEquipment = useMemo(
    () => (showAllEquipment ? facets.equipment : facets.equipment.slice(0, 10)),
    [facets.equipment, showAllEquipment]
  )

  const muscleOptions = filters.muscleScope === 'primary' ? facets.primaryMuscles : facets.muscles

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-exercise-id="${activeId}"]`)
    el?.scrollIntoView({ block: 'nearest' })
  }, [activeId])

  const content = (
    <div className="flex h-full flex-col bg-[var(--bg-surface)]">
      {/* Brand header */}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent)] text-white shadow-xs">
            <Box className="h-4.5 w-4.5" />
          </div>
          <div>
            <h1 className="text-[15px] font-bold tracking-tight text-[var(--ink-primary)] leading-none">
              Demo3D
            </h1>
            <p className="mt-0.5 text-[11px] font-medium text-[var(--ink-muted)] leading-none">
              {totalCount} 3D exercises
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close exercise library"
          className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--ink-primary)] lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Search & filter controls */}
      <div className="space-y-2.5 border-b border-[var(--border-subtle)] p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
          <input
            type="search"
            value={filters.query}
            onChange={(e) => onUpdateFilters({ query: e.target.value })}
            placeholder="Search exercises, muscles, db, rdl…"
            aria-label="Search exercises"
            autoComplete="off"
            className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] pl-9 pr-16 text-[13.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] focus:outline-none"
          />
          {filters.query ? (
            <button
              type="button"
              onClick={() => onUpdateFilters({ query: '' })}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenCommand}
              title="Open command search (Ctrl+K)"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ink-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
            >
              ⌘K
            </button>
          )}
        </div>

        {/* Quick tabs & filter button */}
        <div className="flex items-center gap-1.5">
          <div className="flex flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => onUpdateFilters({ favoritesOnly: false })}
              aria-pressed={!filters.favoritesOnly}
              className={`flex-1 rounded-lg px-2 py-1.5 transition ${
                !filters.favoritesOnly
                  ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              All ({totalCount})
            </button>
            <button
              type="button"
              onClick={() => onUpdateFilters({ favoritesOnly: true })}
              aria-pressed={filters.favoritesOnly}
              className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1.5 transition ${
                filters.favoritesOnly
                  ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <Star className={`h-3 w-3 ${favorites.size ? 'fill-amber-400 text-amber-400' : ''}`} />
              Saved ({favorites.size})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setFiltersOpen((o) => !o)}
            aria-expanded={filtersOpen}
            className={`inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition ${
              filtersOpen || activeFilterCount > 0
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filters</span>
            {activeFilterCount > 0 ? (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            ) : null}
          </button>
        </div>

        {/* Collapsible multi-facet filters */}
        {filtersOpen ? (
          <div className="thin-scroll max-h-[42vh] space-y-3 overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/70 p-2.5">
            {/* Muscle scope & chips */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Muscle
                </span>
                <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-[10px] font-semibold">
                  {(['any', 'primary'] as MuscleScope[]).map((scope) => (
                    <button
                      key={scope}
                      type="button"
                      onClick={() => onUpdateFilters({ muscleScope: scope })}
                      className={`rounded-md px-1.5 py-0.5 capitalize transition ${
                        filters.muscleScope === scope
                          ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                          : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {scope === 'any' ? 'Any role' : 'Primary'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {muscleOptions.map((item) => {
                  const selected = filters.muscles.includes(item.value)
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() =>
                        onUpdateFilters({ muscles: toggleArrayItem(filters.muscles, item.value) })
                      }
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-medium transition ${
                        selected
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {item.value}{' '}
                      <span className={selected ? 'opacity-80' : 'text-[var(--ink-muted)]'}>
                        {item.count}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Category */}
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Movement Category
              </label>
              <select
                value={filters.categories[0] ?? ''}
                onChange={(e) =>
                  onUpdateFilters({ categories: e.target.value ? [e.target.value] : [] })
                }
                aria-label="Filter by movement category"
                className="h-8 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--ink-primary)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="">All categories</option>
                {facets.categories.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.value} ({item.count})
                  </option>
                ))}
              </select>
            </div>

            {/* Equipment */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Equipment
                </span>
                <button
                  type="button"
                  onClick={() => setShowAllEquipment((v) => !v)}
                  className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  {showAllEquipment ? 'Less' : `All (${facets.equipment.length})`}
                  {showAllEquipment ? (
                    <ChevronUp className="h-3 w-3" />
                  ) : (
                    <ChevronDown className="h-3 w-3" />
                  )}
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {displayedEquipment.map((item) => {
                  const selected = filters.equipment.includes(item.value)
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() =>
                        onUpdateFilters({ equipment: toggleArrayItem(filters.equipment, item.value) })
                      }
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-medium transition ${
                        selected
                          ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {item.value}{' '}
                      <span className={selected ? 'opacity-75' : 'text-[var(--ink-muted)]'}>
                        {item.count}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Mistake Region & Sort */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Form Region
                </label>
                <select
                  value={filters.region}
                  onChange={(e) => onUpdateFilters({ region: e.target.value })}
                  aria-label="Filter by mistake focus region"
                  className="h-8 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs capitalize text-[var(--ink-primary)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="">Any region</option>
                  {facets.regions.map((item) => (
                    <option key={item.value} value={item.value} className="capitalize">
                      {item.value} ({item.count})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Sort by
                </label>
                <select
                  value={filters.sort}
                  onChange={(e) => onUpdateFilters({ sort: e.target.value as SortOption })}
                  aria-label="Sort exercises"
                  className="h-8 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--ink-primary)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="relevance">Relevance / A–Z</option>
                  <option value="name-asc">Name A → Z</option>
                  <option value="name-desc">Name Z → A</option>
                  <option value="muscle-asc">Primary muscle</option>
                  <option value="mistakes-desc">Most form checks</option>
                  <option value="duration-asc">Shortest loop</option>
                  <option value="duration-desc">Longest loop</option>
                </select>
              </div>
            </div>
          </div>
        ) : null}

        {/* Active filter chips */}
        {hasAnyFilter ? (
          <div className="flex flex-wrap items-center gap-1">
            {filters.muscles.map((m) => (
              <button
                key={`m-${m}`}
                type="button"
                onClick={() => onUpdateFilters({ muscles: filters.muscles.filter((x) => x !== m) })}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]"
              >
                {filters.muscleScope === 'primary' ? 'Primary: ' : ''}
                {m}
                <X className="h-3 w-3" />
              </button>
            ))}
            {filters.categories.map((c) => (
              <button
                key={`c-${c}`}
                type="button"
                onClick={() => onUpdateFilters({ categories: [] })}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]"
              >
                {c}
                <X className="h-3 w-3" />
              </button>
            ))}
            {filters.equipment.map((eq) => (
              <button
                key={`e-${eq}`}
                type="button"
                onClick={() =>
                  onUpdateFilters({ equipment: filters.equipment.filter((x) => x !== eq) })
                }
                className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]"
              >
                {eq}
                <X className="h-3 w-3" />
              </button>
            ))}
            {filters.region ? (
              <button
                type="button"
                onClick={() => onUpdateFilters({ region: '' })}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] font-medium capitalize text-[var(--ink-secondary)]"
              >
                {filters.region}
                <X className="h-3 w-3" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={onResetFilters}
              className="ml-auto text-[11px] font-medium text-[var(--ink-muted)] hover:text-[var(--accent)]"
            >
              Reset
            </button>
          </div>
        ) : null}

        <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
          <span role="status" className="tabular-nums">
            {results.length === 1 ? '1 exercise' : `${results.length} exercises`}
            {hasAnyFilter ? ` of ${totalCount}` : ''}
          </span>
          {!filtersOpen && filters.sort !== 'relevance' ? (
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              className="font-medium text-[var(--ink-secondary)] hover:text-[var(--accent)]"
            >
              Sorted
            </button>
          ) : null}
        </div>
      </div>

      {/* Scrollable exercise list */}
      <ul ref={listRef} className="thin-scroll flex-1 space-y-0.5 overflow-y-auto p-2">
        {results.length === 0 ? (
          <li className="px-4 py-12 text-center">
            <p className="text-sm font-medium text-[var(--ink-primary)]">No matching exercises</p>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              {filters.favoritesOnly
                ? 'Star exercises while browsing to build your saved list.'
                : 'Try clearing a filter or using broader terms.'}
            </p>
            {hasAnyFilter ? (
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-3 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                Reset filters
              </button>
            ) : null}
          </li>
        ) : (
          results.map(({ exercise, matchedFields }) => (
            <ExerciseRow
              key={exercise.id}
              exercise={exercise}
              active={exercise.id === activeId}
              favorite={favorites.has(exercise.id)}
              query={filters.query}
              matchedFields={matchedFields}
              onSelect={(id) => {
                onSelectExercise(id)
                onCloseMobile()
              }}
              onToggleFavorite={onToggleFavorite}
            />
          ))
        )}
      </ul>
    </div>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[var(--border-subtle)] lg:block ${
          collapsedDesktop ? 'lg:hidden' : 'lg:w-[320px]'
        }`}
      >
        {content}
      </aside>

      {/* Mobile slide-over drawer */}
      {openMobile ? (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Exercise library"
        >
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-[88vw] max-w-[340px] border-r border-[var(--border-subtle)] shadow-[var(--shadow-float)]">
            {content}
          </aside>
        </div>
      ) : null}
    </>
  )
}
