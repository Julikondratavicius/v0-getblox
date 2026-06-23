/**
 * ConsistencyHeatmap — mapa de constancia tipo "contribuciones".
 * Server component (sin estado): muestra las últimas 16 semanas de sesiones.
 * Para toda la app del atleta. El "¿y qué?": no cortes la racha.
 */

const WEEKS = 16
const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

// Escala de verde Blox por cantidad de sesiones en el día.
function cellColor(count: number): string {
  if (count <= 0) return '#f0efea'
  if (count === 1) return '#c8ecd8'
  if (count === 2) return '#72e0a0'
  return '#2a6b4a'
}

export function ConsistencyHeatmap({ sessions }: { sessions: { logged_at: string }[] }) {
  // Conteo por día
  const counts = new Map<string, number>()
  for (const s of sessions) {
    const k = dateKey(new Date(s.logged_at))
    counts.set(k, (counts.get(k) ?? 0) + 1)
  }

  // Armar la grilla: 16 columnas (semanas, Lun→Dom), alineada a hoy.
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const dayIdx = (today.getDay() + 6) % 7 // Lun=0 … Dom=6
  const start = new Date(today)
  start.setDate(start.getDate() - (WEEKS - 1) * 7 - dayIdx)

  const columns: { date: Date; count: number; future: boolean }[][] = []
  let activeDays = 0
  for (let w = 0; w < WEEKS; w++) {
    const col: { date: Date; count: number; future: boolean }[] = []
    for (let d = 0; d < 7; d++) {
      const date = new Date(start)
      date.setDate(start.getDate() + w * 7 + d)
      const future = date.getTime() > today.getTime()
      const count = future ? 0 : (counts.get(dateKey(date)) ?? 0)
      if (count > 0) activeDays++
      col.push({ date, count, future })
    }
    columns.push(col)
  }

  // Etiquetas de mes: en la primera semana donde aparece un mes nuevo.
  const monthLabels: { col: number; label: string }[] = []
  let lastMonth = -1
  columns.forEach((col, i) => {
    const m = col[0]!.date.getMonth()
    if (m !== lastMonth) {
      monthLabels.push({ col: i, label: MONTHS[m]! })
      lastMonth = m
    }
  })

  return (
    <div className="rounded-2xl border border-[#edece7] bg-white p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <div>
          <p className="text-[13px] font-black text-[#302f2b]">Tu constancia</p>
          <p className="text-[11px] text-[#8f8e8b]">Últimas 16 semanas</p>
        </div>
        <p className="text-[12px] font-bold text-[#2a6b4a]">
          {activeDays} {activeDays === 1 ? 'día activo' : 'días activos'}
        </p>
      </div>

      {/* Etiquetas de mes */}
      <div className="mb-1 flex gap-[3px] pl-[2px]">
        {columns.map((_, i) => {
          const lbl = monthLabels.find((m) => m.col === i)
          return (
            <div key={i} className="w-[14px] text-[9px] font-semibold text-[#b8b7b2]">
              {lbl ? lbl.label : ''}
            </div>
          )
        })}
      </div>

      {/* Grilla */}
      <div className="flex gap-[3px]">
        {columns.map((col, i) => (
          <div key={i} className="flex flex-col gap-[3px]">
            {col.map((cell, j) => (
              <div
                key={j}
                className="size-[14px] rounded-[3px]"
                style={{ backgroundColor: cell.future ? 'transparent' : cellColor(cell.count) }}
                title={cell.future ? '' : `${cell.date.toLocaleDateString('es-AR')} · ${cell.count} ${cell.count === 1 ? 'sesión' : 'sesiones'}`}
              />
            ))}
          </div>
        ))}
      </div>

      {/* Leyenda */}
      <div className="mt-3 flex items-center justify-end gap-1.5">
        <span className="text-[10px] text-[#b8b7b2]">menos</span>
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className="size-[10px] rounded-[2px]" style={{ backgroundColor: cellColor(n) }} />
        ))}
        <span className="text-[10px] text-[#b8b7b2]">más</span>
      </div>
    </div>
  )
}
