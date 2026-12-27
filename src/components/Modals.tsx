'use client'

import { useEffect } from 'react'
import { ExternalLink, Info, Keyboard, X } from 'lucide-react'

const SHORTCUTS = [
  { keys: ['⌘K', '/'], desc: 'Open quick search palette' },
  { keys: ['Space'], desc: 'Play / Pause animation' },
  { keys: ['←', '→'], desc: 'Step one frame backward / forward' },
  { keys: ['[', ']'], desc: 'Previous / Next exercise in filtered list' },
  { keys: ['G'], desc: 'Toggle Correct / Wrong form comparison' },
  { keys: ['M'], desc: 'Switch between Male and Female body' },
  { keys: ['R'], desc: 'Reset 3D camera framing' },
  { keys: ['F'], desc: 'Save / remove favorite exercise' },
  { keys: ['Esc'], desc: 'Clear mistake / muscle focus or close modal' },
]

export function ShortcutsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-float)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-semibold text-[var(--ink-primary)]">
            <Keyboard className="h-4 w-4 text-[var(--accent)]" />
            Keyboard Shortcuts
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts dialog"
            className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <ul className="space-y-2.5">
          {SHORTCUTS.map((row) => (
            <li key={row.desc} className="flex items-center justify-between gap-4 text-sm">
              <span className="text-[var(--ink-secondary)]">{row.desc}</span>
              <span className="flex shrink-0 items-center gap-1">
                {row.keys.map((k) => (
                  <kbd
                    key={k}
                    className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2 py-0.5 text-xs font-semibold text-[var(--ink-primary)]"
                  >
                    {k}
                  </kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export function InfoModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="About and license attribution"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-float)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-semibold text-[var(--ink-primary)]">
            <Info className="h-4 w-4 text-[var(--accent)]" />
            About Demo3D & Licenses
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close about dialog"
            className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
          <p>
            <strong className="text-[var(--ink-primary)]">Demo3D</strong> is a Next.js + Three.js studio
            featuring 680 interactive 3D exercise animations across male and female body rigs, enriched
            with multi-facet search, muscle highlighting, and mistake comparison.
          </p>
          <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3 text-xs">
            <p className="font-semibold text-[var(--ink-primary)]">Data & 3D Player Attribution</p>
            <p>
              Exercise motions, rigs, skins, catalog, and Three.js player from{' '}
              <a
                href="https://github.com/cihataykas/talktofit-3d-exercises"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
              >
                cihataykas/talktofit-3d-exercises
                <ExternalLink className="h-3 w-3" />
              </a>{' '}
              (MIT License, © 2026 Mustafa Cihat Aykaş).
            </p>
            <p>
              Gym machine and bench meshes from{' '}
              <a
                href="https://github.com/devteamdrew/gym3d"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
              >
                devteamdrew/gym3d
                <ExternalLink className="h-3 w-3" />
              </a>{' '}
              (MIT License, © 2026 devteamdrew; license included at{' '}
              <a
                href="/data/equipment/gym3d-LICENSE.txt"
                target="_blank"
                rel="noreferrer"
                className="font-mono text-[11px] underline hover:text-[var(--ink-primary)]"
              >
                /data/equipment/gym3d-LICENSE.txt
              </a>
              ).
            </p>
          </div>
          <p className="text-xs text-[var(--ink-muted)]">
            Movements are procedurally solved from key poses (not motion capture) and muscle highlights
            represent visual coaching guidance. This application is not medical advice.
          </p>
        </div>
      </div>
    </div>
  )
}
