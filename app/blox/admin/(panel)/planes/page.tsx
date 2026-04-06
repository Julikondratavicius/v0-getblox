import { BloxAdminPageHeading } from '@/components/blox-admin/blox-admin-page-heading'

const PLANS = [
  { name: 'Individual', price: 'USD 29', detail: 'Hasta 15 clientes activos' },
  { name: 'Estudio', price: 'USD 59', detail: 'Clientes ilimitados + marca blanca' },
] as const

export default function BloxAdminPlanesPage() {
  return (
    <div className="px-8 py-[28px]" style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}>
      <BloxAdminPageHeading
        title="Planes de pago"
        subtitle="Referencia de oferta comercial. Integración con pagos en roadmap."
      />
      <div className="mx-auto max-w-3xl">
        <ul className="grid gap-4 sm:grid-cols-2">
          {PLANS.map((p) => (
            <li key={p.name} className="blox-card rounded-xl p-5">
              <p className="text-sm font-semibold text-[#302f2b]">{p.name}</p>
              <p className="mt-2 text-2xl font-semibold text-[#2a6b4a]">{p.price}</p>
              <p className="mt-2 text-sm text-[#8f8e8b]">{p.detail}</p>
              <button type="button" className="blox-btn-primary mt-5 w-full">
                Contactar
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
