'use client'

import { Bell, ChevronDown, ChevronLeft, ChevronRight, UserRound } from 'lucide-react'

/** Barra superior Figma (node 78:1399): flechas, campana, perfil Julián kondratavicius. */
export function BloxAdminAppTopbar() {
  return (
    <header
      className="flex h-[52px] shrink-0 items-center justify-between border-b border-[#edece7] bg-white px-4 py-2"
      style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}
    >
      <div className="flex items-center">
        <button
          type="button"
          className="flex size-6 items-center justify-center text-[#8f8e8b] transition-colors hover:text-[#5e5d5c]"
          aria-label="Atrás"
          onClick={() => window.history.back()}
        >
          <ChevronLeft className="size-6" strokeWidth={2} />
        </button>
        <button
          type="button"
          className="flex size-6 items-center justify-center text-[#8f8e8b] transition-colors hover:text-[#5e5d5c]"
          aria-label="Adelante"
          onClick={() => window.history.forward()}
        >
          <ChevronRight className="size-6" strokeWidth={2} />
        </button>
      </div>

      <div className="flex items-center gap-6">
        <button
          type="button"
          className="flex size-6 items-center justify-center text-[#8f8e8b] transition-colors hover:text-[#5e5d5c]"
          aria-label="Notificaciones"
        >
          <Bell className="size-6" strokeWidth={2} />
        </button>
        <div className="flex items-center gap-4">
          <div className="h-8 w-px bg-[#edece7]" aria-hidden />
          <button
            type="button"
            className="flex max-w-[min(100vw-8rem,260px)] items-center gap-2 rounded-lg p-2 text-left transition-colors hover:bg-[#fafaf8] sm:max-w-[280px]"
          >
            <span
              className="flex size-10 shrink-0 items-center justify-center rounded-full text-[#2a6b4a]"
              style={{ background: '#f4f9f4' }}
            >
              <UserRound className="size-8" strokeWidth={1.75} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-base font-medium leading-[22px] text-[#302f2b]">
                Julián kondratavicius
              </span>
              <span className="block truncate text-sm leading-5 text-[#5e5d5c]">
                julián.kondratavicius@gmail.com
              </span>
            </span>
            <ChevronDown className="size-5 shrink-0 text-[#8f8e8b]" aria-hidden />
          </button>
        </div>
      </div>
    </header>
  )
}
