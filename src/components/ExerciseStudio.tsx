'use client'

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Keyboard,
  Maximize2,
  Menu,
  Minimize2,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightOpen,
  RefreshCw,
  RotateCcw,
  Search,
  Share2,
  Star,
  Sun,
} from 'lucide-react'
import { CommandSearch } from '@/components/CommandSearch'
import { DetailsDrawer } from '@/components/DetailsDrawer'
import { ExerciseCanvas, type ExerciseCanvasHandle } from '@/components/ExerciseCanvas'
import { InfoModal, ShortcutsModal } from '@/components/Modals'
import { Sidebar } from '@/components/Sidebar'
import { TransportBar } from '@/components/TransportBar'
import { filterAndRankExercises, getRelatedExercises } from '@/lib/search'
import {
  DEFAULT_FILTERS,
  type CatalogFacets,
  type Exercise,
  type ExerciseMistake,
  type SearchFilters,
  type Sex,
} from '@/types/exercise'

interface ExerciseStudioProps {
  exercises: Exercise[]
  facets: CatalogFacets
  initialExerciseId?: string
  initialSex?: Sex
  initialMistakeId?: string | null
  initialWrongForm?: boolean
}

const FAVORITES_KEY = 'demo3d:favorites:v1'
const RECENT_KEY = 'demo3d:recent:v1'
const THEME_KEY = 'demo3d:theme:v1'

function loadStringArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []
  } catch {
    return []
  }
}

function saveStringArray(key: string, values: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(values))
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

export function ExerciseStudio({
  exercises,
  facets,
  initialExerciseId,
  initialSex = 'male',
  initialMistakeId = null,
  initialWrongForm = true,
}: ExerciseStudioProps) {
  const exerciseMap = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises])
  const fallbackExercise = exerciseMap.get('barbell-bench-press') ?? exercises[0]
  const resolvedInitial = (initialExerciseId && exerciseMap.get(initialExerciseId)) || fallbackExercise

  const canvasRef = useRef<ExerciseCanvasHandle | null>(null)

  const [currentId, setCurrentId] = useState(resolvedInitial.id)
  const [sex, setSex] = useState<Sex>(initialSex)
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS)
  const [favorites, setFavorites] = useState<Set<string>>(() => new Set())
  const [recentIds, setRecentIds] = useState<string[]>([])
  const [selectedMuscle, setSelectedMuscle] = useState(0)
  const [activeMistake, setActiveMistake] = useState<ExerciseMistake | null>(() => {
    if (!initialMistakeId) return null
    return resolvedInitial.mistakes.find((m) => m.id === initialMistakeId) ?? null
  })
  const [wrongForm, setWrongForm] = useState(() => Boolean(initialMistakeId) && initialWrongForm)

  const [playing, setPlaying] = useState(true)
  const [frame, setFrame] = useState(0)
  const [totalFrames, setTotalFrames] = useState(resolvedInitial.frames)
  const [fps, setFps] = useState(resolvedInitial.fps)
  const [steps, setSteps] = useState<number[][]>([])
  const [speed, setSpeed] = useState(1)
  const [autoRotate, setAutoRotate] = useState(true)
  const [showMuscles, setShowMuscles] = useState(true)
  const [theme, setTheme] = useState<'light' | 'dark'>('light')

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [infoOpen, setInfoOpen] = useState(false)
  const [copiedToast, setCopiedToast] = useState(false)

  const current = exerciseMap.get(currentId) ?? fallbackExercise
  const muscleShares = useMemo(() => current.muscles.map((m) => m.share), [current])
  const related = useMemo(() => getRelatedExercises(current, exercises, 8), [current, exercises])

  const deferredQuery = useDeferredValue(filters.query)
  const deferredFilters = useMemo(
    () => ({ ...filters, query: deferredQuery }),
    [filters, deferredQuery]
  )
  const results = useMemo(
    () => filterAndRankExercises(exercises, deferredFilters, favorites),
    [exercises, deferredFilters, favorites]
  )

  // Hydrate persisted client preferences cleanly after mount
  useEffect(() => {
    queueMicrotask(() => {
      setFavorites(new Set(loadStringArray(FAVORITES_KEY)))
      setRecentIds(loadStringArray(RECENT_KEY))
      setTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light')
    })
  }, [])

  // Sync URL cleanly without unmounting WebGL canvas
  useEffect(() => {
    const params = new URLSearchParams()
    if (sex === 'female') params.set('sex', 'female')
    if (activeMistake) {
      params.set('mistake', activeMistake.id)
      params.set('form', wrongForm ? 'wrong' : 'good')
    }
    const qs = params.toString()
    const nextUrl = `/exercises/${current.id}${qs ? `?${qs}` : ''}`
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.replaceState(null, '', nextUrl)
    }
    document.title = `${current.name} · Demo3D`
  }, [current.id, current.name, sex, activeMistake, wrongForm])

  const selectExercise = useCallback((id: string) => {
    const next = exerciseMap.get(id)
    if (!next) return
    setCurrentId(id)
    setSelectedMuscle(0)
    setActiveMistake(null)
    setWrongForm(false)
    setFrame(0)
    setTotalFrames(next.frames)
    setFps(next.fps)
    setSteps([])
    setRecentIds((prev) => {
      const updated = [id, ...prev.filter((item) => item !== id)].slice(0, 12)
      saveStringArray(RECENT_KEY, updated)
      return updated
    })
  }, [exerciseMap])

  const updateFilters = useCallback((patch: Partial<SearchFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }))
  }, [])

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS)
  }, [])

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      saveStringArray(FAVORITES_KEY, [...next])
      return next
    })
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark'
      document.documentElement.classList.toggle('dark', next === 'dark')
      try {
        localStorage.setItem(THEME_KEY, next)
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }, [])

  const stepExercise = useCallback(
    (delta: number) => {
      const pool = results.length ? results : exercises.map((exercise) => ({ exercise }))
      const idx = pool.findIndex((item) => item.exercise.id === currentId)
      const nextIdx = idx < 0 ? 0 : (idx + delta + pool.length) % pool.length
      selectExercise(pool[nextIdx].exercise.id)
    },
    [results, exercises, currentId, selectExercise]
  )

  const handleTogglePlay = useCallback(() => {
    const isNowPlaying = canvasRef.current?.togglePlay()
    if (typeof isNowPlaying === 'boolean') setPlaying(isNowPlaying)
  }, [])

  const handleSeek = useCallback((nextFrame: number) => {
    canvasRef.current?.pause()
    setPlaying(false)
    canvasRef.current?.seek(nextFrame)
  }, [])

  const handleStepFrame = useCallback((delta: number) => {
    setPlaying(false)
    canvasRef.current?.stepFrame(delta)
  }, [])

  const handleCompareMistake = useCallback((mistake: ExerciseMistake | null, isWrong: boolean) => {
    setActiveMistake(mistake)
    setWrongForm(Boolean(mistake) && isWrong)
  }, [])

  const handleToggleFormButton = useCallback(
    (target: 'good' | 'wrong') => {
      if (!current.mistakes.length) return
      if (target === 'wrong') {
        handleCompareMistake(activeMistake ?? current.mistakes[0], true)
      } else {
        // Second click on Correct form returns to full-body view
        handleCompareMistake(wrongForm ? activeMistake : null, false)
      }
    },
    [current.mistakes, activeMistake, wrongForm, handleCompareMistake]
  )

  const handleCopyShareLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopiedToast(true)
      window.setTimeout(() => setCopiedToast(false), 1800)
    } catch {
      // Fallback ignored cleanly
    }
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl+K always opens Command Search
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandOpen((o) => !o)
        return
      }

      if (commandOpen || shortcutsOpen || infoOpen) return

      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      const isTyping =
        tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable

      if (e.key === 'Escape') {
        if (mobileSidebarOpen) {
          setMobileSidebarOpen(false)
        } else if (activeMistake || selectedMuscle) {
          setActiveMistake(null)
          setWrongForm(false)
          setSelectedMuscle(0)
        }
        return
      }

      if (isTyping) return

      if (e.key === '/') {
        e.preventDefault()
        setCommandOpen(true)
      } else if (e.key === ' ') {
        e.preventDefault()
        handleTogglePlay()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        handleStepFrame(-1)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        handleStepFrame(1)
      } else if (e.key === '[') {
        e.preventDefault()
        stepExercise(-1)
      } else if (e.key === ']') {
        e.preventDefault()
        stepExercise(1)
      } else if (e.key.toLowerCase() === 'm') {
        setSex((prev) => (prev === 'male' ? 'female' : 'male'))
      } else if (e.key.toLowerCase() === 'r') {
        canvasRef.current?.resetView()
      } else if (e.key.toLowerCase() === 'f') {
        toggleFavorite(current.id)
      } else if (e.key.toLowerCase() === 'g' && current.mistakes.length) {
        if (wrongForm) handleCompareMistake(activeMistake, false)
        else handleCompareMistake(activeMistake ?? current.mistakes[0], true)
      } else if (e.key === '?') {
        setShortcutsOpen(true)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    commandOpen,
    shortcutsOpen,
    infoOpen,
    mobileSidebarOpen,
    activeMistake,
    selectedMuscle,
    wrongForm,
    current,
    handleTogglePlay,
    handleStepFrame,
    stepExercise,
    toggleFavorite,
    handleCompareMistake,
  ])

  const handleCanvasFrame = useCallback((nextFrame: number, total: number, nextFps: number) => {
    setFrame(nextFrame)
    setTotalFrames((prev) => (prev === total ? prev : total))
    setFps((prev) => (prev === nextFps ? prev : nextFps))
  }, [])

  const handleCanvasLoaded = useCallback(
    (meta: { frames: number; fps: number; steps: number[][] }) => {
      setTotalFrames(meta.frames)
      setFps(meta.fps)
      setSteps(meta.steps)
      setFrame(0)
    },
    []
  )

  const handleCanvasMusclePick = useCallback((hit: number) => {
    setSelectedMuscle((prev) => (prev === hit ? 0 : hit))
  }, [])

  const isFavorite = favorites.has(current.id)

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[var(--bg-page)]">
      {/* Left Library Sidebar */}
      <Sidebar
        openMobile={mobileSidebarOpen}
        collapsedDesktop={desktopSidebarCollapsed}
        totalCount={exercises.length}
        results={results}
        filters={filters}
        facets={facets}
        activeId={current.id}
        favorites={favorites}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onSelectExercise={selectExercise}
        onUpdateFilters={updateFilters}
        onResetFilters={resetFilters}
        onOpenCommand={() => setCommandOpen(true)}
        onToggleFavorite={toggleFavorite}
      />

      {/* Main 3D Stage */}
      <main className="studio-stage-bg relative flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Header */}
        <header className="relative z-10 flex flex-wrap items-start justify-between gap-3 px-4 pt-3.5 pb-2 sm:px-6 sm:pt-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Open exercise search and library"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 text-[var(--ink-primary)] shadow-xs backdrop-blur-sm lg:hidden"
              >
                <Menu className="h-4.5 w-4.5" />
              </button>

              <button
                type="button"
                onClick={() => setDesktopSidebarCollapsed((c) => !c)}
                title={desktopSidebarCollapsed ? 'Show sidebar' : 'Collapse sidebar'}
                aria-label={desktopSidebarCollapsed ? 'Show sidebar' : 'Collapse sidebar'}
                className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 text-[var(--ink-secondary)] shadow-xs backdrop-blur-sm transition hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] lg:flex"
              >
                {desktopSidebarCollapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-lg font-bold tracking-tight text-[var(--ink-primary)] sm:text-2xl">
                    {current.name}
                  </h2>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(current.id)}
                    title={isFavorite ? 'Remove from saved (F)' : 'Save exercise (F)'}
                    aria-label={isFavorite ? 'Remove from saved' : 'Save exercise'}
                    className="rounded-lg p-1 text-[var(--ink-muted)] transition hover:bg-[var(--bg-surface)] hover:text-amber-500"
                  >
                    <Star className={`h-4.5 w-4.5 ${isFavorite ? 'fill-amber-400 text-amber-400' : ''}`} />
                  </button>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                  <button
                    type="button"
                    onClick={() => updateFilters({ categories: [current.category] })}
                    className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-2 py-0.5 font-medium text-[var(--ink-secondary)] backdrop-blur-sm transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {current.category}
                  </button>
                  {current.equipment.map((eq) => (
                    <button
                      key={eq}
                      type="button"
                      onClick={() => updateFilters({ equipment: [eq] })}
                      className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-2 py-0.5 font-medium text-[var(--ink-muted)] backdrop-blur-sm transition hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                    >
                      {eq}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Interactive Muscle Chips */}
            <div
              role="group"
              aria-label="Working muscles"
              className="thin-scroll mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-1"
            >
              {current.muscles.map((muscle, idx) => {
                const muscleIdx = idx + 1
                const pressed = selectedMuscle === muscleIdx
                const pct = Math.round(muscle.share * 100)
                return (
                  <button
                    key={muscle.name}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => setSelectedMuscle((prev) => (prev === muscleIdx ? 0 : muscleIdx))}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium backdrop-blur-sm transition ${
                      pressed
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-white shadow-xs'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 text-[var(--ink-primary)] hover:border-[var(--accent)]'
                    }`}
                  >
                    <span>{muscle.name}</span>
                    <span className={`tabular-nums text-[10.5px] ${pressed ? 'text-white/80' : 'text-[var(--ink-muted)]'}`}>
                      {pct}%
                    </span>
                  </button>
                )
              })}
              {selectedMuscle > 0 ? (
                <button
                  type="button"
                  onClick={() => setSelectedMuscle(0)}
                  className="shrink-0 rounded-full px-2.5 py-1 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  Show all
                </button>
              ) : null}
            </div>
          </div>

          {/* Right Header Action Controls */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              title="Quick search (⌘K or /)"
              aria-label="Quick search"
              className="flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-3 text-xs font-medium text-[var(--ink-secondary)] shadow-xs backdrop-blur-sm transition hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Search</span>
              <kbd className="hidden rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-1 py-0.2 text-[10px] text-[var(--ink-muted)] md:inline">
                ⌘K
              </kbd>
            </button>

            {/* Male / Female Switch */}
            <div
              role="group"
              aria-label="Body model"
              className="inline-flex h-9 overflow-hidden rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 shadow-xs backdrop-blur-sm"
            >
              {(['male', 'female'] as Sex[]).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={sex === option}
                  onClick={() => setSex(option)}
                  className={`px-3 text-xs font-semibold capitalize transition ${
                    sex === option
                      ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleCopyShareLink}
              title="Copy direct link"
              aria-label="Copy direct link"
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 text-[var(--ink-secondary)] shadow-xs backdrop-blur-sm transition hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] sm:flex"
            >
              {copiedToast ? <Check className="h-4 w-4 text-[var(--good)]" /> : <Share2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Switch to light studio' : 'Switch to dark studio'}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 text-[var(--ink-secondary)] shadow-xs backdrop-blur-sm transition hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setDetailsOpen((o) => !o)}
              aria-pressed={detailsOpen}
              title="Exercise details & related"
              aria-label="Toggle details panel"
              className={`flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold shadow-xs backdrop-blur-sm transition ${
                detailsOpen
                  ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <PanelRightOpen className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Details</span>
            </button>
          </div>
        </header>

        {/* Interactive 3D Viewport */}
        <div className="relative min-h-0 flex-1">
          <ExerciseCanvas
            ref={canvasRef}
            exerciseId={current.id}
            sex={sex}
            muscleShares={muscleShares}
            selectedMuscle={selectedMuscle}
            mistake={activeMistake ? { id: activeMistake.id, region: activeMistake.region } : null}
            wrongForm={wrongForm}
            speed={speed}
            autoRotate={autoRotate}
            showMuscles={showMuscles}
            theme={theme}
            onFrame={handleCanvasFrame}
            onMusclePick={handleCanvasMusclePick}
            onLoaded={handleCanvasLoaded}
          />

          {/* Floating Viewport Quick Controls */}
          <div className="absolute right-4 top-3 z-10 flex flex-col gap-1.5 sm:right-6">
            <button
              type="button"
              onClick={() => setShowMuscles((v) => !v)}
              aria-pressed={showMuscles}
              title={showMuscles ? 'Hide muscle highlight' : 'Show muscle highlight'}
              aria-label={showMuscles ? 'Hide muscle highlight' : 'Show muscle highlight'}
              className={`flex h-9 w-9 items-center justify-center rounded-full border shadow-xs backdrop-blur-md transition ${
                showMuscles
                  ? 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 text-[var(--accent)] hover:border-[var(--accent)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {showMuscles ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              aria-pressed={autoRotate}
              title={autoRotate ? 'Stop auto-rotation' : 'Auto-rotate view'}
              aria-label={autoRotate ? 'Stop auto-rotation' : 'Auto-rotate view'}
              className={`flex h-9 w-9 items-center justify-center rounded-full border shadow-xs backdrop-blur-md transition ${
                autoRotate
                  ? 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 text-[var(--ink-primary)] hover:border-[var(--border-strong)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${autoRotate ? 'text-[var(--good)]' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => canvasRef.current?.resetView()}
              title="Reset camera view (R)"
              aria-label="Reset camera view"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 text-[var(--ink-secondary)] shadow-xs backdrop-blur-md transition hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setDesktopSidebarCollapsed((c) => !c)}
              title={desktopSidebarCollapsed ? 'Exit focus mode' : 'Focus mode'}
              aria-label={desktopSidebarCollapsed ? 'Exit focus mode' : 'Focus mode'}
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 text-[var(--ink-secondary)] shadow-xs backdrop-blur-md transition hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] lg:flex"
            >
              {desktopSidebarCollapsed ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              title="Keyboard shortcuts (?)"
              aria-label="Keyboard shortcuts"
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 text-[var(--ink-secondary)] shadow-xs backdrop-blur-md transition hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] sm:flex"
            >
              <Keyboard className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setInfoOpen(true)}
              title="About & licenses"
              aria-label="About and licenses"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 text-[var(--ink-secondary)] shadow-xs backdrop-blur-md transition hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
            >
              <Info className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Copy toast */}
          {copiedToast ? (
            <div
              role="status"
              className="pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2 rounded-full border border-[var(--good)]/30 bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--good)] shadow-[var(--shadow-soft)]"
            >
              Link copied to clipboard
            </div>
          ) : null}

          {/* Subtle viewport hint */}
          <p className="pointer-events-none absolute bottom-1.5 left-1/2 hidden -translate-x-1/2 rounded-full bg-[var(--bg-surface)]/65 px-3 py-0.5 text-[11px] text-[var(--ink-muted)] backdrop-blur-xs md:block">
            Drag to orbit · Scroll to zoom · Click a muscle to isolate
          </p>
        </div>

        {/* Bottom Form Comparison & Transport */}
        <footer className="relative z-10 space-y-2.5 px-4 pb-3.5 pt-1 sm:px-6 sm:pb-4">
          {current.mistakes.length > 0 ? (
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
              <div
                role="group"
                aria-label="Form comparison"
                className="inline-flex overflow-hidden rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 shadow-xs backdrop-blur-sm"
              >
                <button
                  type="button"
                  aria-pressed={!wrongForm}
                  onClick={() => handleToggleFormButton('good')}
                  className={`inline-flex h-8.5 items-center gap-1.5 px-3.5 text-xs font-semibold transition ${
                    !wrongForm
                      ? 'bg-[var(--good)] text-white'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Correct form
                </button>
                <button
                  type="button"
                  aria-pressed={wrongForm}
                  onClick={() => handleToggleFormButton('wrong')}
                  className={`inline-flex h-8.5 items-center gap-1.5 px-3.5 text-xs font-semibold transition ${
                    wrongForm
                      ? 'bg-[var(--accent)] text-white'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Wrong form
                </button>
              </div>

              <div
                role="group"
                aria-label="Common mistakes"
                className="thin-scroll flex max-w-full items-center gap-1.5 overflow-x-auto pb-0.5"
              >
                {current.mistakes.map((m) => {
                  const isActive = activeMistake?.id === m.id
                  return (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() =>
                        isActive && wrongForm
                          ? handleCompareMistake(null, false)
                          : handleCompareMistake(m, true)
                      }
                      className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium backdrop-blur-sm transition ${
                        isActive
                          ? wrongForm
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-white shadow-xs'
                            : 'border-[var(--good)] bg-[var(--good)] text-white shadow-xs'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {m.label}
                    </button>
                  )
                })}
              </div>
            </div>
          ) : null}

          <TransportBar
            playing={playing}
            frame={frame}
            totalFrames={totalFrames}
            fps={fps}
            speed={speed}
            steps={steps}
            onTogglePlay={handleTogglePlay}
            onSeek={handleSeek}
            onStepFrame={handleStepFrame}
            onPrevExercise={() => stepExercise(-1)}
            onNextExercise={() => stepExercise(1)}
            onSpeedChange={setSpeed}
            disabled={!totalFrames}
          />
        </footer>
      </main>

      {/* Optional Right Details & Related Drawer */}
      <DetailsDrawer
        open={detailsOpen}
        exercise={current}
        related={related}
        selectedMuscle={selectedMuscle}
        activeMistakeId={activeMistake?.id ?? null}
        wrongForm={wrongForm}
        onClose={() => setDetailsOpen(false)}
        onSelectMuscle={setSelectedMuscle}
        onSelectMistake={handleCompareMistake}
        onSelectExercise={selectExercise}
        onFilterByMuscle={(muscle) => {
          updateFilters({ muscles: [muscle], query: '' })
          setMobileSidebarOpen(true)
        }}
        onFilterByEquipment={(eq) => {
          updateFilters({ equipment: [eq], query: '' })
          setMobileSidebarOpen(true)
        }}
      />

      {/* Command Search Palette */}
      <CommandSearch
        open={commandOpen}
        exercises={exercises}
        favorites={favorites}
        recentIds={recentIds}
        onClose={() => setCommandOpen(false)}
        onSelect={selectExercise}
        onApplyQuickFilter={(chip) => {
          setFilters({
            ...DEFAULT_FILTERS,
            query: chip.query ?? '',
            muscles: chip.muscle ? [chip.muscle] : [],
            equipment: chip.equipment ? [chip.equipment] : [],
          })
          setMobileSidebarOpen(true)
        }}
      />

      {/* Modals */}
      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <InfoModal open={infoOpen} onClose={() => setInfoOpen(false)} />
    </div>
  )
}
