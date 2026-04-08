'use client'

import Link from 'next/link'
import { Bell, ChevronDown, ChevronLeft, ChevronRight, HelpCircle, LogOut, Settings, UserRound, User } from 'lucide-react'
import { BLOX_ADMIN_AUTH_STORAGE_KEY } from '@/components/blox-admin/blox-admin-access-gate'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

/** Barra superior + menú perfil (Figma node 96:3332). */
export function BloxAdminAppTopbar() {
  function handleLogout() {
    try {
      sessionStorage.removeItem(BLOX_ADMIN_AUTH_STORAGE_KEY)
    } catch {
      /* ignore */
    }
    /* Recarga completa: AccessGate debe volver a leer sessionStorage */
    window.location.assign('/blox/admin/login')
  }

  return (
    <header
      className="flex h-[52px] shrink-0 items-center justify-between bg-white px-4 py-2"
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
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex max-w-[min(100vw-8rem,260px)] items-center gap-2 rounded-lg p-2 text-left outline-none transition-colors hover:bg-[#fafaf8] focus-visible:ring-2 focus-visible:ring-[#2a6b4a]/25 sm:max-w-[280px]"
                aria-label="Menú de perfil"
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
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={8}
              className="min-w-[240px] rounded-xl border-0 bg-white p-1 py-1 shadow-[0px_12px_16px_-4px_rgba(10,13,18,0.08),0px_4px_6px_-2px_rgba(10,13,18,0.03)]"
            >
              <DropdownMenuItem
                asChild
                className="cursor-pointer gap-2 rounded-lg px-[14px] py-2.5 text-[17px] font-medium text-[#5e5d5c] focus:bg-[#fafaf8]"
              >
                <Link href="/blox/admin/dashboard">
                  <User className="size-5 shrink-0" strokeWidth={2} aria-hidden />
                  Perfil
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                asChild
                className="cursor-pointer gap-2 rounded-lg px-[14px] py-2.5 text-[17px] font-medium text-[#5e5d5c] focus:bg-[#fafaf8]"
              >
                <Link href="/blox/admin/dashboard">
                  <Settings className="size-5 shrink-0" strokeWidth={2} aria-hidden />
                  Configuración
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                asChild
                className="cursor-pointer gap-2 rounded-lg px-[14px] py-2.5 text-[17px] font-medium text-[#5e5d5c] focus:bg-[#fafaf8]"
              >
                <a href="mailto:hola@getblox.io">
                  <HelpCircle className="size-5 shrink-0" strokeWidth={2} aria-hidden />
                  Ayuda y soporte
                </a>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-0 bg-[#edece7]" />
              <DropdownMenuItem
                className="cursor-pointer gap-3 rounded-lg px-4 py-3 text-[17px] font-medium text-[#5e5d5c] focus:bg-[#fafaf8]"
                onSelect={(e) => {
                  e.preventDefault()
                  handleLogout()
                }}
              >
                <LogOut className="size-5 shrink-0" strokeWidth={2} aria-hidden />
                Cerrar sesión
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
