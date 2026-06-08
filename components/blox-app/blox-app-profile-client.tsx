'use client'

import Link from 'next/link'
import { Trophy, ChevronRight, UserCircle, ExternalLink } from 'lucide-react'
import { DEMO_CLIENT } from '@/lib/blox-app/demo-data'

function initials(full: string) {
  const p = full.trim().split(/\s+/)
  if (p.length === 0) return '?'
  if (p.length === 1) return p[0]!.slice(0, 2).toUpperCase()
  return (p[0]![0] + p[p.length - 1]![0]).toUpperCase()
}

export function BloxAppProfileClient() {
  const c = DEMO_CLIENT

  return (
    <div className="px-4 pb-8 pt-8">
      {/* Avatar + nombre */}
      <div className="flex flex-col items-center text-center">
        <div
          className="flex size-20 items-center justify-center rounded-full text-xl font-bold text-[#2a6b4a]"
          style={{ background: '#f4f9f4' }}
          aria-hidden
        >
          {initials(c.name)}
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#302f2b]">{c.name}</h1>
        <p className="mt-1 text-sm text-[#8f8e8b]">{c.email}</p>
      </div>

      {/* Info del entrenamiento */}
      <ul
        className="mt-8 space-y-4 rounded-xl border border-[#edece7] bg-white p-5"
        style={{ borderRadius: 12 }}
      >
        <li className="flex flex-col gap-0.5 border-b border-[#edece7] pb-4">
          <span className="text-[13px] text-[#8f8e8b]">Entrenador</span>
          <span className="text-base font-semibold text-[#302f2b]">{c.trainer}</span>
        </li>
        <li className="flex flex-col gap-0.5 border-b border-[#edece7] pb-4">
          <span className="text-[13px] text-[#8f8e8b]">Plan</span>
          <span className="text-base font-semibold text-[#302f2b]">{c.plan}</span>
        </li>
        <li className="flex flex-col gap-0.5">
          <span className="text-[13px] text-[#8f8e8b]">Miembro desde</span>
          <span className="text-base font-semibold text-[#302f2b]">{c.memberSince}</span>
        </li>
      </ul>

      {/* Sección atleta */}
      <div className="mt-6">
        <p className="mb-3 px-1 text-[12px] font-semibold uppercase tracking-widest text-[#8f8e8b]">
          Identidad de atleta
        </p>

        {/* Mis marcas */}
        <a
          href="https://athletes.getblox.io/dashboard"
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center gap-3 rounded-xl border border-[#edece7] bg-white px-4 py-4 transition-colors active:bg-[#fafaf8]"
          style={{ borderRadius: 12 }}
        >
          <div
            className="flex size-10 shrink-0 items-center justify-center rounded-[10px]"
            style={{ background: '#f4f9f4' }}
          >
            <Trophy className="size-5 text-[#2a6b4a]" aria-hidden />
          </div>
          <div className="flex-1 text-left">
            <p className="text-[14px] font-semibold text-[#302f2b]">Mis marcas</p>
            <p className="mt-0.5 text-[12px] text-[#8f8e8b]">Registrá y compartí tus records personales</p>
          </div>
          <div className="flex items-center gap-1 text-[#2a6b4a]">
            <ExternalLink className="size-3.5" aria-hidden />
          </div>
        </a>

        {/* Perfil público */}
        <a
          href="https://athletes.getblox.io"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex w-full items-center gap-3 rounded-xl border border-[#edece7] bg-white px-4 py-4 transition-colors active:bg-[#fafaf8]"
          style={{ borderRadius: 12 }}
        >
          <div
            className="flex size-10 shrink-0 items-center justify-center rounded-[10px]"
            style={{ background: '#f4f9f4' }}
          >
            <UserCircle className="size-5 text-[#2a6b4a]" aria-hidden />
          </div>
          <div className="flex-1 text-left">
            <p className="text-[14px] font-semibold text-[#302f2b]">Perfil de atleta</p>
            <p className="mt-0.5 text-[12px] text-[#8f8e8b]">Tu URL pública en athletes.getblox.io</p>
          </div>
          <div className="flex items-center gap-1 text-[#2a6b4a]">
            <ChevronRight className="size-4" aria-hidden />
          </div>
        </a>
      </div>
    </div>
  )
}
