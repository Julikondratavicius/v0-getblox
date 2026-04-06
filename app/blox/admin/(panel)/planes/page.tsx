import { BloxAdminTopbar } from '@/components/blox-admin/blox-admin-topbar'

const PLANS = [
  { name: 'Individual', price: 'USD 29', detail: 'Hasta 15 clientes activos' },
  { name: 'Estudio', price: 'USD 59', detail: 'Clientes ilimitados + marca blanca' },
] as const

export default function BloxAdminPlanesPage() {
  return (
    <>
      <BloxAdminTopbar
        title="Planes de pago"
        subtitle="Referencia de oferta comercial. Integración con pagos en roadmap."
      />
      <div className="mx-auto max-w-3xl p-6 md:p-10">
        <ul className="grid gap-4 sm:grid-cols-2">
          {PLANS.map((p) => (
            <li key={p.name} className="blox-card p-5 shadow-sm">
              <p className="text-sm font-semibold text-[var(--text-title)]">{p.name}</p>
              <p className="mt-2 text-2xl font-semibold text-[var(--primary)]">{p.price}</p>
              <p className="mt-2 text-sm text-[var(--text-muted)]">{p.detail}</p>
              <button type="button" className="blox-btn-primary mt-5 w-full">
                Contactar
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
