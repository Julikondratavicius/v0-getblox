import Link from 'next/link'

export default function AdminClientesPage() {
  return (
    <div className="mx-auto max-w-3xl p-6 md:p-10">
      <h1 className="font-[family-name:var(--font-general-sans)] text-2xl font-semibold text-slate-900 md:text-3xl">
        Clientes
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Acá vas a digitalizar y gestionar a tus alumnos. En esta beta usamos datos locales de
        demostración.
      </p>
      <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm text-slate-500">
          Lista de clientes (mock): próximamente tabla con búsqueda y estados.
        </p>
        <ul className="mt-4 space-y-2 text-sm text-slate-700">
          <li className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
            Ana López — Activa
          </li>
          <li className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
            Pedro Ruiz — Pausada
          </li>
        </ul>
      </div>
      <p className="mt-6">
        <Link href="/admin" className="text-sm font-medium text-[#2a6b4a] hover:underline">
          ← Volver al Dashboard
        </Link>
      </p>
    </div>
  )
}
