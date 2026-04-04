import Link from 'next/link'

const TEMPLATES = [
  { id: 'fuerza', name: 'Plantilla fuerza — tren superior', tag: 'Fuerza' },
  { id: 'grasa', name: 'Circuito metabolismo', tag: 'Grasa' },
  { id: 'movilidad', name: 'Movilidad cadera y torso', tag: 'Movilidad' },
] as const

export default function AdminBibliotecaPage() {
  return (
    <div className="mx-auto max-w-3xl p-6 md:p-10">
      <h1 className="font-[family-name:var(--font-general-sans)] text-2xl font-semibold text-slate-900 md:text-3xl">
        Biblioteca de rutinas
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Plantillas de ejemplo alineadas a las rutinas que el alumno puede ver en{' '}
        <code className="rounded bg-slate-100 px-1 text-xs">/entrenar</code>.
      </p>
      <ul className="mt-8 space-y-3">
        {TEMPLATES.map((t) => (
          <li
            key={t.id}
            className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
          >
            <div>
              <p className="text-sm font-medium text-slate-900">{t.name}</p>
              <p className="text-xs text-slate-500">{t.tag}</p>
            </div>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
              Mock
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-6">
        <Link href="/admin" className="text-sm font-medium text-[#2a6b4a] hover:underline">
          ← Volver al Dashboard
        </Link>
      </p>
    </div>
  )
}
