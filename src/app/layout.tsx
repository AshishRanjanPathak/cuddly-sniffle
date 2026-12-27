import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'Demo3D · Interactive 3D Exercise Library',
    template: '%s · Demo3D',
  },
  description:
    'Explore 680 interactive 3D exercises on male and female models with smart multi-facet search, muscle highlighting, form comparison, and frame-by-frame controls.',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f2f5f9' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0f18' },
  ],
}

const THEME_INIT_SCRIPT = `
try {
  const stored = localStorage.getItem('demo3d:theme:v1');
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = stored === 'dark' || stored === 'light' ? stored : (prefersDark ? 'dark' : 'light');
  if (theme === 'dark') document.documentElement.classList.add('dark');
  else document.documentElement.classList.remove('dark');
} catch {}
`

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased selection:bg-[var(--accent-soft)] selection:text-[var(--accent)]">
        {children}
      </body>
    </html>
  )
}
