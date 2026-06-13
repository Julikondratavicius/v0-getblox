/**
 * Branding del área de Equipo (colaboradores).
 * Reutiliza el ísotipo "X" de BLOX (public/logo-blox.svg) dentro de un chip
 * claro para que destaque sobre el gradiente verde oscuro.
 */

export const EQUIPO_BG = {
  background: 'linear-gradient(160deg, #0c1e14 0%, #1a3829 55%, #2a5240 100%)',
  fontFamily: "'DM Sans', system-ui, sans-serif",
} as const

export const EQUIPO_FONT = { fontFamily: "'Satoshi', system-ui, sans-serif" } as const

/** Ísotipo BLOX (la "X") sobre un chip claro. */
export function BloxMark({ size = 44 }: { size?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-2xl bg-white shadow-sm"
      style={{ width: size, height: size }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-blox.svg" alt="BLOX" style={{ width: size * 0.52, height: size * 0.52 }} />
    </span>
  )
}

/** Lockup centrado para headers de pantallas de auth/landing. */
export function BloxTeamLockup({ subtitle }: { subtitle?: string }) {
  return (
    <div className="flex flex-col items-center text-center">
      <BloxMark size={52} />
      <div className="mt-3 flex items-center gap-2">
        <span className="text-[22px] font-black tracking-tight text-white">BLOX</span>
        <span className="rounded-full bg-[#72e0a0]/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#72e0a0]">
          Equipo
        </span>
      </div>
      {subtitle && <p className="mt-1.5 text-[13px] text-white/55">{subtitle}</p>}
    </div>
  )
}
