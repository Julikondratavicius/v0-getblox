'use client'

import Link from 'next/link'

type Props = {
  title: string
  subtitle?: string
  actions?: React.ReactNode
  /** Cuando está en flujo full-bleed (ej. nueva rutina), el back va acá */
  backHref?: string
  backLabel?: string
}

export function BloxAdminTopbar({ title, subtitle, actions, backHref, backLabel }: Props) {
  return (
    <header className="sticky top-0 z-10 border-b border-[var(--border)] bg-[var(--surface)]/95 px-6 py-4 backdrop-blur supports-[backdrop-filter]:bg-[var(--surface)]/80">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {backHref ? (
            <Link
              href={backHref}
              className="mb-1 inline-flex items-center gap-1 text-sm font-semibold text-[var(--primary)] transition-opacity hover:opacity-80"
            >
              <span aria-hidden>←</span> {backLabel ?? 'Volver'}
            </Link>
          ) : null}
          <h1 className="truncate text-xl font-semibold text-[var(--text-title)] md:text-2xl">{title}</h1>
          {subtitle ? <p className="mt-1 max-w-2xl text-sm text-[var(--text-muted)]">{subtitle}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  )
}
