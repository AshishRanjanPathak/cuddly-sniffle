'use client'

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react'
import { ExercisePlayer, type Mistake } from '@/lib/player'
import type { Sex } from '@/types/exercise'

export interface ExerciseCanvasHandle {
  play: () => void
  pause: () => void
  togglePlay: () => boolean
  seek: (frame: number) => void
  stepFrame: (delta: number) => void
  resetView: () => void
  setSpeed: (speed: number) => void
  setAutoRotate: (enabled: boolean) => void
  setShowMuscles: (show: boolean) => void
}

interface ExerciseCanvasProps {
  exerciseId: string
  sex: Sex
  muscleShares: number[]
  selectedMuscle: number
  mistake: Mistake | null
  wrongForm: boolean
  speed: number
  autoRotate: boolean
  showMuscles: boolean
  theme: 'light' | 'dark'
  onFrame: (frame: number, totalFrames: number, fps: number) => void
  onMusclePick: (muscleIndex: number) => void
  onLoaded: (meta: { frames: number; fps: number; steps: number[][] }) => void
}

export const ExerciseCanvas = forwardRef<ExerciseCanvasHandle, ExerciseCanvasProps>(
  function ExerciseCanvas(
    {
      exerciseId,
      sex,
      muscleShares,
      selectedMuscle,
      mistake,
      wrongForm,
      speed,
      autoRotate,
      showMuscles,
      theme,
      onFrame,
      onMusclePick,
      onLoaded,
    },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null)
    const playerRef = useRef<ExercisePlayer | null>(null)
    const callbacksRef = useRef({ onFrame, onMusclePick, onLoaded })
    const initialAccent = useRef(theme === 'dark' ? 0xff5a4e : 0xdc352e)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [webglUnavailable, setWebglUnavailable] = useState(false)
    const [retryTick, setRetryTick] = useState(0)
    const activeLoadKeyRef = useRef('')

    useEffect(() => {
      callbacksRef.current = { onFrame, onMusclePick, onLoaded }
    }, [onFrame, onMusclePick, onLoaded])

    // Initialize WebGL ExercisePlayer once
    useEffect(() => {
      const canvas = canvasRef.current
      if (!canvas) return

      let player: ExercisePlayer
      try {
        player = new ExercisePlayer(canvas, {
          data: '/data',
          accent: initialAccent.current,
          background: null,
          onFrame(frame) {
            callbacksRef.current.onFrame(frame, player.frames, player.fps)
          },
          onMuscle(hit) {
            callbacksRef.current.onMusclePick(hit)
          },
        })
      } catch (err) {
        console.error('WebGL player init failed:', err)
        queueMicrotask(() => {
          setWebglUnavailable(true)
          setLoading(false)
          setError('WebGL is not available in this browser or device.')
        })
        return
      }

      playerRef.current = player
      const handleContextLost = (e: Event) => {
        e.preventDefault()
        setError('3D graphics context was lost. Click retry to reload.')
      }
      canvas.addEventListener('webglcontextlost', handleContextLost)

      return () => {
        canvas.removeEventListener('webglcontextlost', handleContextLost)
        player.dispose()
        playerRef.current = null
      }
    }, [])

    // Sync accent color when theme toggles
    useEffect(() => {
      const player = playerRef.current
      if (!player) return
      player.setColors(theme === 'dark' ? 0xff5a4e : 0xdc352e, null)
    }, [theme])

    // Sync playback speed
    useEffect(() => {
      const player = playerRef.current
      if (player) player.speed = speed
    }, [speed])

    // Sync auto-rotate
    useEffect(() => {
      playerRef.current?.setAutoRotate(autoRotate)
    }, [autoRotate])

    // Sync muscle highlight toggle
    useEffect(() => {
      playerRef.current?.setShowMuscles(showMuscles)
    }, [showMuscles])

    // Load exercise clip whenever id / sex / retryTick changes
    useEffect(() => {
      const player = playerRef.current
      if (!player || webglUnavailable) return

      const loadKey = `${exerciseId}:${sex}:${retryTick}`
      activeLoadKeyRef.current = loadKey
      let cancelled = false

      queueMicrotask(() => {
        if (!cancelled) {
          setLoading(true)
          setError(null)
        }
      })

      player
        .load(exerciseId, sex, muscleShares)
        .then((didLoad) => {
          if (cancelled || !didLoad || activeLoadKeyRef.current !== loadKey) return
          player.speed = speed
          player.setAutoRotate(autoRotate)
          player.setShowMuscles(showMuscles)
          callbacksRef.current.onLoaded({
            frames: player.frames,
            fps: player.fps,
            steps: player.steps,
          })
          setLoading(false)
        })
        .catch((err) => {
          if (
            cancelled ||
            activeLoadKeyRef.current !== loadKey ||
            (err instanceof DOMException && err.name === 'AbortError')
          ) {
            return
          }
          console.error('Failed to load clip:', err)
          setLoading(false)
          setError('Could not load this 3D clip. Please try again.')
        })

      return () => {
        cancelled = true
      }
      // muscleShares, speed, autoRotate, showMuscles are read during load and synced by dedicated effects
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [exerciseId, sex, retryTick, webglUnavailable])

    // Sync selected muscle
    useEffect(() => {
      if (loading) return
      playerRef.current?.select(selectedMuscle)
    }, [selectedMuscle, loading])

    // Sync form mistake comparison
    useEffect(() => {
      if (loading) return
      playerRef.current?.compare(mistake, wrongForm)
    }, [mistake, wrongForm, loading])

    useImperativeHandle(ref, () => ({
      play: () => playerRef.current?.play(),
      pause: () => playerRef.current?.pause(),
      togglePlay: () => {
        const player = playerRef.current
        if (!player) return false
        if (player.playing) {
          player.pause()
          return false
        }
        player.play()
        return true
      },
      seek: (frame: number) => playerRef.current?.seek(frame),
      stepFrame: (delta: number) => {
        const player = playerRef.current
        if (!player) return
        player.pause()
        player.seek(player.frame + delta)
      },
      resetView: () => playerRef.current?.resetView(),
      setSpeed: (nextSpeed: number) => {
        const player = playerRef.current
        if (player) player.speed = nextSpeed
      },
      setAutoRotate: (enabled: boolean) => playerRef.current?.setAutoRotate(enabled),
      setShowMuscles: (show: boolean) => playerRef.current?.setShowMuscles(show),
    }))

    return (
      <div className="relative h-full w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          aria-label="Interactive 3D exercise view. Drag to rotate, scroll to zoom, click a muscle to highlight it."
          className={`stage-canvas-mask block h-full w-full touch-none cursor-grab active:cursor-grabbing transition-opacity duration-200 ${
            loading ? 'opacity-50' : 'opacity-100'
          }`}
        />

        {loading && !error ? (
          <div
            aria-live="polite"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <div className="flex items-center gap-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-4 py-2 text-sm font-medium text-[var(--ink-secondary)] shadow-[var(--shadow-soft)] backdrop-blur-md">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
              <span>Loading 3D motion…</span>
            </div>
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="absolute inset-0 flex items-center justify-center p-6"
          >
            <div className="max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-center shadow-[var(--shadow-float)]">
              <AlertCircle className="mx-auto mb-2.5 h-6 w-6 text-[var(--accent)]" />
              <p className="text-sm font-medium text-[var(--ink-primary)]">{error}</p>
              {!webglUnavailable ? (
                <button
                  type="button"
                  onClick={() => setRetryTick((t) => t + 1)}
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-[var(--ink-primary)] px-4 py-2 text-sm font-medium text-[var(--bg-surface)] transition hover:opacity-90"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    )
  }
)
