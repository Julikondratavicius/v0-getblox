import { IconCreditCard as CreditCard, IconBell as Bell, IconChartBar as BarChart3, IconBolt as Zap, IconCircleCheck as CheckCircle2 } from '@tabler/icons-react'
const UPCOMING = [
  {
    icon: CreditCard,
    title: 'Cobro automático mensual',
    body: 'Configurá el monto y la fecha. Mercado Pago y Stripe se encargan del resto.',
  },
  {
    icon: Bell,
    title: 'Recordatorios automáticos',
    body: 'Aviso por WhatsApp o email 3 días antes del vencimiento. Sin mensajes incómodos.',
  },
  {
    icon: BarChart3,
    title: 'Historial de pagos',
    body: 'Mirá quién pagó, quién debe y cuánto facturaste cada mes en un solo lugar.',
  },
  {
    icon: Zap,
    title: 'Integración con tus apps',
    body: 'Compatible con Mercado Pago, Stripe y PayPal. Local o internacional, como quieras.',
  },
]

export default function BloxAdminPlanesPage() {
  return (
    <div
      className="flex min-h-[600px] flex-col items-center justify-center p-8 text-center"
      style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
    >
      {/* Badge */}
      <span className="mb-6 inline-flex items-center gap-1.5 rounded-full border border-[#d1fae5] bg-[#f0fdf4] px-3.5 py-1.5 text-[13px] font-semibold text-[#166534]">
        <Zap className="size-3.5" strokeWidth={2.5} />
        Próximamente
      </span>

      {/* Titulo */}
      <h1 className="text-[28px] font-semibold leading-[1.2] text-[#0C0E0C] sm:text-[36px]">
        Cobros sin perseguir a nadie
      </h1>
      <p className="mt-3 max-w-md text-[15px] leading-relaxed text-[#6b7280]">
        Estamos construyendo el sistema de pagos de BLOX para que puedas cobrarle a tus
        clientes de forma automática, sin mensajes incómodos y sin salir de la plataforma.
      </p>

      {/* Features coming */}
      <div className="mt-10 grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2">
        {UPCOMING.map((item) => {
          const Icon = item.icon
          return (
            <div
              key={item.title}
              className="flex flex-col items-start gap-3 rounded-lg border border-[#E7EAE6] bg-white p-5 text-left"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-[#f0f9f4]">
                <Icon className="size-5 text-[#2a6b4a]" strokeWidth={1.75} />
              </span>
              <div>
                <p className="text-[14px] font-semibold text-[#0C0E0C]">{item.title}</p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-[#6b7280]">{item.body}</p>
              </div>
            </div>
          )
        })}
      </div>

      {/* CTA de interés */}
      <div className="mt-10 w-full max-w-md rounded-lg border border-[#E7EAE6] bg-[#FAFBF8] p-6">
        <CheckCircle2 className="mx-auto size-8 text-[#2a6b4a]" strokeWidth={1.5} />
        <p className="mt-3 text-[15px] font-semibold text-[#0C0E0C]">
          ¿Querés ser de los primeros en usarlo?
        </p>
        <p className="mt-1 text-[13px] text-[#6b7280]">
          Avisanos a{' '}
          <a
            href="mailto:getbloxapp@gmail.com?subject=Me interesa Planes de pago"
            className="font-medium text-[#2a6b4a] hover:underline"
          >
            getbloxapp@gmail.com
          </a>{' '}
          y te notificamos cuando esté disponible.
        </p>
      </div>
    </div>
  )
}
