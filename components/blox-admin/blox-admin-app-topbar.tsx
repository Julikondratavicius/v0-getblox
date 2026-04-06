'use client'

import { Bell, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'

export function BloxAdminAppTopbar() {
  return (
    <header
      className="flex h-[60px] shrink-0 items-center justify-between border-b border-[#edece7] bg-white px-6"
      style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}
    >
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#8f8e8b] transition-colors hover:bg-[#fafaf8] hover:text-[#5e5d5c]"
          aria-label="Atrás"
          onClick={() => window.history.back()}
        >
          <ChevronLeft className="size-5" strokeWidth={2} />
        </button>
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#8f8e8b] transition-colors hover:bg-[#fafaf8] hover:text-[#5e5d5c]"
          aria-label="Adelante"
          onClick={() => window.history.forward()}
        >
          <ChevronRight className="size-5" strokeWidth={2} />
        </button>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#8f8e8b] transition-colors hover:bg-[#fafaf8] hover:text-[#5e5d5c]"
          aria-label="Notificaciones"
        >
          <Bell className="size-5" strokeWidth={2} />
        </button>
        <div className="h-7 w-px bg-[#edece7]" aria-hidden />
        <button
          type="button"
          className="flex max-w-[240px] items-center gap-3 rounded-lg py-1 pl-1 pr-2 text-left transition-colors hover:bg-[#fafaf8]"
        >
          <span
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-[#2a6b4a]"
            style={{ background: '#f4f9f4' }}
          >
            PT
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-[#302f2b]">Entrenador</span>
            <span className="block truncate text-xs text-[#8f8e8b]">hola@blox.app</span>
          </span>
          <ChevronDown className="size-4 shrink-0 text-[#8f8e8b]" aria-hidden />
        </button>
      </div>
    </header>
  )
}
