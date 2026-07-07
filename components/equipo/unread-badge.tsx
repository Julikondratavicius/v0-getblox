/**
 * Badge de comentarios no leídos. Verde lleno cuando hay nuevos para vos.
 * Si count === 0, no renderiza nada.
 */

import { IconMessage as MessageSquare } from '@tabler/icons-react'
export function UnreadBadge({ count, total }: { count: number; total?: number }) {
  // Hay nuevos → badge verde lleno con el número de nuevos.
  if (count > 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-mint)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-on-mint)]">
        <MessageSquare className="size-3" />
        {count} {count === 1 ? 'nuevo' : 'nuevos'}
      </span>
    )
  }
  // Sin nuevos pero hay comentarios → badge tenue con el total.
  if (total && total > 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#f0f0ec] px-2 py-0.5 text-[11px] font-semibold text-[#667069]">
        <MessageSquare className="size-3" />
        {total}
      </span>
    )
  }
  return null
}
