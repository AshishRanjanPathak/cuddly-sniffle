import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-page)] p-6 text-center">
      <div className="max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 shadow-[var(--shadow-soft)]">
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">404</p>
        <h1 className="mt-2 text-2xl font-bold text-[var(--ink-primary)]">Exercise not found</h1>
        <p className="mt-2 text-sm text-[var(--ink-secondary)]">
          We could not find that exercise in the 680-exercise 3D library.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex items-center justify-center rounded-full bg-[var(--ink-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--bg-surface)] transition hover:opacity-90"
        >
          Back to library
        </Link>
      </div>
    </div>
  )
}
