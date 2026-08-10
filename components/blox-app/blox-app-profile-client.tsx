'use client'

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
    <div className="px-4 pb-6 pt-8">
      <div className="flex flex-col items-center text-center">
        <div
          className="flex size-20 items-center justify-center rounded-full text-xl font-bold text-[#2a6b4a]"
          style={{ background: '#f4f9f4' }}
        >
          {initials(c.name)}
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#0A0A0A]">{c.name}</h1>
        <p className="mt-1 text-sm text-[#525252]">{c.email}</p>
      </div>

      <ul className="mt-10 space-y-4 rounded-xl border border-[#E5E5E5] bg-white p-5" style={{ borderRadius: 12 }}>
        <li className="flex flex-col gap-0.5 border-b border-[#E5E5E5] pb-4">
          <span className="text-[13px] text-[#525252]">Entrenador</span>
          <span className="text-base font-semibold text-[#0A0A0A]">{c.trainer}</span>
        </li>
        <li className="flex flex-col gap-0.5 border-b border-[#E5E5E5] pb-4">
          <span className="text-[13px] text-[#525252]">Plan</span>
          <span className="text-base font-semibold text-[#0A0A0A]">{c.plan}</span>
        </li>
        <li className="flex flex-col gap-0.5">
          <span className="text-[13px] text-[#525252]">Miembro desde</span>
          <span className="text-base font-semibold text-[#0A0A0A]">{c.memberSince}</span>
        </li>
      </ul>
    </div>
  )
}
