import { getHighlightParts } from '@/lib/search'

interface HighlightTextProps {
  text: string
  query: string
}

export function HighlightText({ text, query }: HighlightTextProps) {
  if (!query.trim()) return <>{text}</>
  const parts = getHighlightParts(text, query)
  return (
    <>
      {parts.map((part, idx) =>
        part.match ? (
          <mark
            key={idx}
            className="rounded-sm bg-[var(--accent-soft)] px-0.5 text-[var(--accent)] font-semibold"
          >
            {part.text}
          </mark>
        ) : (
          <span key={idx}>{part.text}</span>
        )
      )}
    </>
  )
}
