'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import {
  IconAdjustmentsHorizontal as AdjustmentsHorizontal,
  IconArrowRight as ArrowRight,
  IconBolt as Bolt,
  IconBuildingStore as BuildingStore,
  IconCalendar as Calendar,
  IconCheck as Check,
  IconChevronRight as ChevronRight,
  IconCircleCheck as CircleCheck,
  IconClock as Clock,
  IconDeviceMobile as DeviceMobile,
  IconExternalLink as ExternalLink,
  IconGift as Gift,
  IconMapPin as MapPin,
  IconPhoto as Photo,
  IconPlus as Plus,
  IconSearch as Search,
  IconSparkles as Sparkles,
  IconTargetArrow as TargetArrow,
  IconTicket as Ticket,
  IconUsers as Users,
  IconWorld as World,
  IconX as X,
} from '@tabler/icons-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { useCoach } from '@/components/blox-admin/coach-context'
import { cn } from '@/lib/utils'

type View = 'overview' | 'partners' | 'offers' | 'activations'
type PartnerStatus = 'new' | 'qualified' | 'active'
type OfferStatus = 'draft' | 'review' | 'scheduled' | 'live'
type Offer = {
  id: string
  partner: string
  partnerInitials: string
  partnerColor: string
  title: string
  description: string
  category: string
  status: OfferStatus
  audience: string
  countries: string
  redemption: string
  validity: string
  reach: string
  code: string
}

const FONT = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" } as const

const PARTNERS: Array<{
  id: string
  name: string
  initials: string
  color: string
  category: string
  contribution: string
  contact: string
  status: PartnerStatus
  received: string
}> = [
  {
    id: 'nativa',
    name: 'Nativa Hydration',
    initials: 'NH',
    color: '#0d9488',
    category: 'Hidratación',
    contribution: 'Beneficio exclusivo',
    contact: 'Lucía Romero',
    status: 'active',
    received: 'Partner piloto',
  },
  {
    id: 'norte',
    name: 'Norte Equipment',
    initials: 'NE',
    color: '#ea580c',
    category: 'Equipamiento',
    contribution: 'Compra grupal',
    contact: 'Franco Díaz',
    status: 'qualified',
    received: 'Hace 2 días',
  },
  {
    id: 'pulso',
    name: 'Pulso Recovery',
    initials: 'PR',
    color: '#7c3aed',
    category: 'Recovery',
    contribution: 'Activación presencial',
    contact: 'Sofía Campos',
    status: 'qualified',
    received: 'Hace 4 días',
  },
  {
    id: 'flora',
    name: 'Flora Fuel',
    initials: 'FF',
    color: '#16a34a',
    category: 'Nutrición',
    contribution: 'Sampling',
    contact: 'Tomás Vidal',
    status: 'new',
    received: 'Hoy',
  },
]

const OFFERS: Offer[] = [
  {
    id: 'hydrate-20',
    partner: 'Nativa Hydration',
    partnerInitials: 'NH',
    partnerColor: '#0d9488',
    title: '20% en hidratación deportiva',
    description: 'Un beneficio simple para acompañar entrenamientos, partidos y días de alta carga.',
    category: 'Hidratación',
    status: 'scheduled',
    audience: 'Todos los atletas BLOX',
    countries: 'Argentina',
    redemption: 'Código compartido',
    validity: '1 al 31 de agosto',
    reach: '1.280 atletas',
    code: 'BLOX20',
  },
  {
    id: 'recovery-session',
    partner: 'Pulso Recovery',
    partnerInitials: 'PR',
    partnerColor: '#7c3aed',
    title: 'Recovery Session para planteles',
    description: 'Circuito guiado, demo de producto y una experiencia de recuperación dentro del club.',
    category: 'Recovery',
    status: 'review',
    audience: 'Clubs y planteles',
    countries: 'Buenos Aires',
    redemption: 'Solicitud de activación',
    validity: 'Agosto y septiembre',
    reach: '14 clubs',
    code: 'Con coordinación',
  },
  {
    id: 'equipment-pack',
    partner: 'Norte Equipment',
    partnerInitials: 'NE',
    partnerColor: '#ea580c',
    title: 'Pack de movilidad para equipos',
    description: 'Bandas, minibands y accesorios con precio preferencial para compras grupales.',
    category: 'Equipamiento',
    status: 'draft',
    audience: 'Planes Box y Club',
    countries: 'Argentina',
    redemption: 'Link con UTM',
    validity: 'Sin programar',
    reach: '22 organizaciones',
    code: 'Pendiente',
  },
  {
    id: 'guide-recovery',
    partner: 'Pulso Recovery',
    partnerInitials: 'PR',
    partnerColor: '#7c3aed',
    title: 'Guía para recuperar mejor',
    description: 'Contenido breve y accionable para ordenar sueño, movilidad e hidratación post sesión.',
    category: 'Educación',
    status: 'live',
    audience: 'Coaches y atletas',
    countries: 'LATAM',
    redemption: 'Contenido en BLOX',
    validity: 'Siempre activo',
    reach: '2.410 personas',
    code: 'Acceso directo',
  },
]

const ACTIVATIONS = [
  { title: 'Recovery Session', partner: 'Pulso Recovery', place: 'Club Los Caranchos', date: '12 ago', status: 'En coordinación' },
  { title: 'Hydration Day', partner: 'Nativa Hydration', place: 'BLOX Community', date: '20 ago', status: 'Propuesta' },
  { title: 'Pack de pretemporada', partner: 'Norte Equipment', place: '3 clubs interesados', date: 'Septiembre', status: 'Exploración' },
]

const STATUS_STYLES: Record<OfferStatus, { label: string; className: string }> = {
  draft: { label: 'Borrador', className: 'bg-[#F3F4F2] text-[#667069]' },
  review: { label: 'En revisión', className: 'bg-[#FFF7E6] text-[#9A5B00]' },
  scheduled: { label: 'Programado', className: 'bg-[#EEF5FF] text-[#245EA8]' },
  live: { label: 'Activo', className: 'bg-[#EAF7EF] text-[#216B43]' },
}

const PARTNER_STATUS_STYLES: Record<PartnerStatus, { label: string; className: string }> = {
  new: { label: 'Nueva', className: 'bg-[#F3F4F2] text-[#667069]' },
  qualified: { label: 'Calificada', className: 'bg-[#FFF7E6] text-[#9A5B00]' },
  active: { label: 'Activa', className: 'bg-[#EAF7EF] text-[#216B43]' },
}

const VIEWS: Array<{ id: View; label: string }> = [
  { id: 'overview', label: 'Resumen' },
  { id: 'partners', label: 'Partners' },
  { id: 'offers', label: 'Beneficios' },
  { id: 'activations', label: 'Activaciones' },
]

export function PartnersSuperadminClient() {
  const { is_superadmin } = useCoach()
  const router = useRouter()
  const [view, setView] = React.useState<View>('overview')
  const [selectedOfferId, setSelectedOfferId] = React.useState(OFFERS[0]!.id)
  const [builderOpen, setBuilderOpen] = React.useState(false)

  React.useEffect(() => {
    if (!is_superadmin) router.replace('/blox/admin/clientes')
  }, [is_superadmin, router])

  if (!is_superadmin) return null

  const selectedOffer = OFFERS.find((offer) => offer.id === selectedOfferId) ?? OFFERS[0]!

  return (
    <div className="blox-admin min-h-screen bg-[#FAFBF8]" style={FONT}>
      <div className="mx-auto max-w-[1480px] px-4 py-5 sm:px-6 sm:py-7 xl:px-8">
        <header className="flex flex-col gap-4 border-b border-[#E7EAE6] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF7EF] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#216B43]">
                <Sparkles className="size-3.5" strokeWidth={2} />
                Blox Partners
              </span>
              <span className="rounded-full border border-[#E7EAE6] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#667069]">
                Modo planificación · sólo superadmin
              </span>
            </div>
            <h1 className="text-[26px] font-black tracking-[-0.03em] text-[#0C0E0C] sm:text-[30px]">
              Centro de control de Partners
            </h1>
            <p className="mt-1.5 max-w-2xl text-[13px] leading-5 text-[#667069] sm:text-[14px]">
              Diseñá la oferta, definí quién la recibe y previsualizá la experiencia antes de conectarla con datos reales.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBuilderOpen(true)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] px-4 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-[background-color,transform] duration-150 hover:bg-[var(--admin-btn-hover)] active:scale-[0.97]"
          >
            <Plus className="size-4" strokeWidth={2.5} />
            Nueva campaña
          </button>
        </header>

        <section className="grid grid-cols-2 gap-3 py-5 lg:grid-cols-4">
          <MetricCard icon={BuildingStore} value="4" label="Partners en pipeline" detail="1 partner activo" />
          <MetricCard icon={Gift} value="4" label="Beneficios" detail="1 listo para publicar" />
          <MetricCard icon={Users} value="1.280" label="Alcance estimado" detail="atletas elegibles" />
          <MetricCard icon={TargetArrow} value="68%" label="Preparación" detail="para lanzamiento" accent />
        </section>

        <nav className="-mx-4 overflow-x-auto border-y border-[#E7EAE6] bg-white px-4 sm:mx-0 sm:rounded-xl sm:border sm:px-1" aria-label="Secciones de Partners">
          <div className="flex min-w-max gap-1 py-1">
            {VIEWS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={cn(
                  'h-10 rounded-lg px-4 text-[13px] font-semibold transition-[background-color,color,transform] duration-150 active:scale-[0.98]',
                  view === item.id
                    ? 'bg-[#123528] text-white'
                    : 'text-[#667069] hover:bg-[#F5F7F4] hover:text-[#0C0E0C]',
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </nav>

        {view === 'overview' && (
          <OverviewView selectedOffer={selectedOffer} onSelectOffer={setSelectedOfferId} onChangeView={setView} />
        )}
        {view === 'partners' && <PartnersView />}
        {view === 'offers' && (
          <OffersView selectedOffer={selectedOffer} onSelectOffer={setSelectedOfferId} />
        )}
        {view === 'activations' && <ActivationsView />}
      </div>

      <CampaignBuilder open={builderOpen} onOpenChange={setBuilderOpen} />
    </div>
  )
}

function OverviewView({
  selectedOffer,
  onSelectOffer,
  onChangeView,
}: {
  selectedOffer: Offer
  onSelectOffer: (id: string) => void
  onChangeView: (view: View) => void
}) {
  return (
    <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.55fr)]">
      <div className="min-w-0 space-y-5">
        <LaunchPlan />

        <section className="rounded-xl border border-[#E7EAE6] bg-white">
          <SectionHeader
            title="Beneficios en preparación"
            subtitle="Elegí uno para revisar cómo se vería en la app."
            action="Ver todos"
            onAction={() => onChangeView('offers')}
          />
          <div className="divide-y divide-[#EFF1EE]">
            {OFFERS.slice(0, 3).map((offer) => (
              <OfferRow
                key={offer.id}
                offer={offer}
                selected={offer.id === selectedOffer.id}
                onClick={() => onSelectOffer(offer.id)}
              />
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-[#E7EAE6] bg-white">
          <SectionHeader
            title="Pipeline de partners"
            subtitle="De la postulación al primer beneficio activo."
            action="Abrir pipeline"
            onAction={() => onChangeView('partners')}
          />
          <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
            {PARTNERS.map((partner) => (
              <PartnerMiniCard key={partner.id} partner={partner} />
            ))}
          </div>
        </section>
      </div>

      <div className="xl:sticky xl:top-5 xl:self-start">
        <AthletePreview offer={selectedOffer} />
      </div>
    </div>
  )
}

function LaunchPlan() {
  const items = [
    { title: 'Definir modelo de elegibilidad', detail: 'Plan, país, organización y rol', status: 'done' },
    { title: 'Cerrar beneficios piloto', detail: '3 de 5 ofertas confirmadas', status: 'progress' },
    { title: 'Validar flujo de canje', detail: 'Código, link y soporte', status: 'progress' },
    { title: 'Instrumentar métricas', detail: 'Impresión, detalle, claim y salida', status: 'pending' },
  ] as const

  return (
    <section className="overflow-hidden rounded-xl border border-[#D8E9DF] bg-[#F7FBF8]">
      <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_240px] lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#123528] text-white">
              <Bolt className="size-[18px]" strokeWidth={2} />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#3B7656]">Camino a agosto</p>
              <h2 className="text-[17px] font-black text-[#0C0E0C]">Base del lanzamiento</h2>
            </div>
          </div>
          <p className="mt-4 max-w-2xl text-[13px] leading-5 text-[#52685A]">
            Esta primera versión prioriza control editorial, beneficios claros y una experiencia de dos pasos. Sin marketplace ni automatizaciones innecesarias.
          </p>
        </div>
        <div className="rounded-xl border border-[#D8E9DF] bg-white p-4">
          <div className="flex items-end justify-between">
            <span className="text-[12px] font-semibold text-[#667069]">Preparación</span>
            <span className="text-[22px] font-black tracking-[-0.03em] text-[#123528]">68%</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E8EFEA]">
            <div className="h-full w-[68%] rounded-full bg-[#3DB870]" />
          </div>
          <p className="mt-2 text-[11px] text-[#8A928C]">Objetivo sugerido: 5 beneficios listos</p>
        </div>
      </div>
      <div className="grid border-t border-[#D8E9DF] sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item, index) => (
          <div key={item.title} className={cn('flex gap-3 p-4', index > 0 && 'border-t border-[#D8E9DF] sm:border-l sm:border-t-0')}>
            <span
              className={cn(
                'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold',
                item.status === 'done' && 'border-[#B9DFC9] bg-[#EAF7EF] text-[#216B43]',
                item.status === 'progress' && 'border-[#F1D59B] bg-[#FFF7E6] text-[#9A5B00]',
                item.status === 'pending' && 'border-[#DDE1DC] bg-white text-[#8A928C]',
              )}
            >
              {item.status === 'done' ? <Check className="size-3" strokeWidth={3} /> : index + 1}
            </span>
            <div>
              <p className="text-[12px] font-bold leading-4 text-[#0C0E0C]">{item.title}</p>
              <p className="mt-1 text-[11px] leading-4 text-[#7A847D]">{item.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function PartnersView() {
  return (
    <section className="mt-5 rounded-xl border border-[#E7EAE6] bg-white">
      <SectionHeader title="Pipeline de partners" subtitle="Postulaciones y relaciones que pueden convertirse en valor para la comunidad." />
      <div className="border-b border-[#EFF1EE] p-4">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8A928C]" />
          <input className="h-10 w-full rounded-lg border border-[#E7EAE6] bg-[#FAFBF8] pl-9 pr-3 text-[13px] text-[#0C0E0C] outline-none focus:border-[#2A6B4A]" placeholder="Buscar partner o categoría" />
        </div>
      </div>
      <div className="divide-y divide-[#EFF1EE]">
        {PARTNERS.map((partner) => {
          const status = PARTNER_STATUS_STYLES[partner.status]
          return (
            <button key={partner.id} type="button" className="flex w-full items-center gap-3 px-4 py-4 text-left transition-colors duration-150 hover:bg-[#FAFBF8] active:bg-[#F3F5F2] sm:px-5">
              <PartnerMark initials={partner.initials} color={partner.color} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-[14px] font-bold text-[#0C0E0C]">{partner.name}</p>
                  <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold', status.className)}>{status.label}</span>
                </div>
                <p className="mt-1 truncate text-[12px] text-[#667069]">{partner.category} · {partner.contribution}</p>
              </div>
              <div className="hidden text-right sm:block">
                <p className="text-[12px] font-semibold text-[#0C0E0C]">{partner.contact}</p>
                <p className="mt-0.5 text-[11px] text-[#8A928C]">{partner.received}</p>
              </div>
              <ChevronRight className="size-4 shrink-0 text-[#A4AAA5]" />
            </button>
          )
        })}
      </div>
    </section>
  )
}

function OffersView({ selectedOffer, onSelectOffer }: { selectedOffer: Offer; onSelectOffer: (id: string) => void }) {
  return (
    <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.6fr)]">
      <section className="rounded-xl border border-[#E7EAE6] bg-white">
        <SectionHeader title="Beneficios" subtitle="El inventario editorial que después verán coaches y atletas." />
        <div className="flex flex-wrap gap-2 border-b border-[#EFF1EE] p-4">
          <button type="button" className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#E7EAE6] px-3 text-[12px] font-semibold text-[#667069] transition-colors hover:bg-[#FAFBF8]">
            <AdjustmentsHorizontal className="size-4" /> Todos los estados
          </button>
          <button type="button" className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#E7EAE6] px-3 text-[12px] font-semibold text-[#667069] transition-colors hover:bg-[#FAFBF8]">
            <World className="size-4" /> Todas las audiencias
          </button>
        </div>
        <div className="divide-y divide-[#EFF1EE]">
          {OFFERS.map((offer) => (
            <OfferRow key={offer.id} offer={offer} selected={offer.id === selectedOffer.id} onClick={() => onSelectOffer(offer.id)} />
          ))}
        </div>
      </section>
      <div className="xl:sticky xl:top-5 xl:self-start">
        <AthletePreview offer={selectedOffer} />
      </div>
    </div>
  )
}

function ActivationsView() {
  return (
    <section className="mt-5 rounded-xl border border-[#E7EAE6] bg-white">
      <SectionHeader title="Activaciones" subtitle="Experiencias presenciales, packs y acciones coordinadas con clubs." />
      <div className="grid gap-3 p-4 lg:grid-cols-3">
        {ACTIVATIONS.map((activation, index) => (
          <article key={activation.title} className="rounded-xl border border-[#E7EAE6] bg-[#FAFBF8] p-4">
            <div className="flex items-start justify-between gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-white text-[#2A6B4A] ring-1 ring-[#E7EAE6]">
                {index === 2 ? <Gift className="size-5" /> : <Calendar className="size-5" />}
              </span>
              <span className="rounded-full bg-white px-2 py-1 text-[10px] font-bold text-[#667069] ring-1 ring-[#E7EAE6]">{activation.status}</span>
            </div>
            <h3 className="mt-5 text-[15px] font-black text-[#0C0E0C]">{activation.title}</h3>
            <p className="mt-1 text-[12px] font-semibold text-[#2A6B4A]">{activation.partner}</p>
            <div className="mt-4 space-y-2 text-[12px] text-[#667069]">
              <p className="flex items-center gap-2"><MapPin className="size-4 text-[#8A928C]" /> {activation.place}</p>
              <p className="flex items-center gap-2"><Clock className="size-4 text-[#8A928C]" /> {activation.date}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function MetricCard({
  icon: Icon,
  value,
  label,
  detail,
  accent = false,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
  value: string
  label: string
  detail: string
  accent?: boolean
}) {
  return (
    <article className={cn('rounded-xl border p-4', accent ? 'border-[#CFE5D8] bg-[#F4FAF6]' : 'border-[#E7EAE6] bg-white')}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[23px] font-black tracking-[-0.03em] text-[#0C0E0C] sm:text-[27px]">{value}</p>
          <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[#667069] sm:text-[12px]">{label}</p>
        </div>
        <span className={cn('flex size-9 items-center justify-center rounded-xl', accent ? 'bg-[#123528] text-white' : 'bg-[#F3F6F3] text-[#4D6154]')}>
          <Icon className="size-[18px]" strokeWidth={1.8} />
        </span>
      </div>
      <p className="mt-2 text-[11px] text-[#8A928C]">{detail}</p>
    </article>
  )
}

function SectionHeader({ title, subtitle, action, onAction }: { title: string; subtitle: string; action?: string; onAction?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[#EFF1EE] px-4 py-4 sm:px-5">
      <div>
        <h2 className="text-[15px] font-black text-[#0C0E0C]">{title}</h2>
        <p className="mt-0.5 text-[11px] text-[#8A928C] sm:text-[12px]">{subtitle}</p>
      </div>
      {action && onAction && (
        <button type="button" onClick={onAction} className="hidden shrink-0 items-center gap-1 text-[12px] font-bold text-[#2A6B4A] transition-colors hover:text-[#123528] sm:inline-flex">
          {action}<ArrowRight className="size-3.5" />
        </button>
      )}
    </div>
  )
}

function OfferRow({ offer, selected, onClick }: { offer: Offer; selected: boolean; onClick: () => void }) {
  const status = STATUS_STYLES[offer.status]
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-3 border-l-[3px] px-3 py-4 text-left transition-[background-color,border-color] duration-150 sm:px-4',
        selected ? 'border-l-[#3DB870] bg-[#F7FBF8]' : 'border-l-transparent hover:bg-[#FAFBF8]',
      )}
    >
      <PartnerMark initials={offer.partnerInitials} color={offer.partnerColor} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-[13px] font-bold text-[#0C0E0C] sm:text-[14px]">{offer.title}</p>
          <span className={cn('rounded-full px-2 py-0.5 text-[9px] font-bold sm:text-[10px]', status.className)}>{status.label}</span>
        </div>
        <p className="mt-1 truncate text-[11px] text-[#667069] sm:text-[12px]">{offer.partner} · {offer.audience}</p>
      </div>
      <div className="hidden text-right md:block">
        <p className="text-[11px] font-semibold text-[#0C0E0C]">{offer.reach}</p>
        <p className="mt-0.5 text-[10px] text-[#8A928C]">alcance estimado</p>
      </div>
      <ChevronRight className="size-4 shrink-0 text-[#A4AAA5]" />
    </button>
  )
}

function PartnerMiniCard({ partner }: { partner: (typeof PARTNERS)[number] }) {
  const status = PARTNER_STATUS_STYLES[partner.status]
  return (
    <article className="rounded-xl border border-[#E7EAE6] bg-[#FAFBF8] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <PartnerMark initials={partner.initials} color={partner.color} compact />
        <span className={cn('rounded-full px-2 py-0.5 text-[9px] font-bold', status.className)}>{status.label}</span>
      </div>
      <p className="mt-4 truncate text-[13px] font-bold text-[#0C0E0C]">{partner.name}</p>
      <p className="mt-1 truncate text-[11px] text-[#667069]">{partner.category}</p>
    </article>
  )
}

function PartnerMark({ initials, color, compact = false }: { initials: string; color: string; compact?: boolean }) {
  return (
    <span
      className={cn('flex shrink-0 items-center justify-center rounded-xl font-black text-white', compact ? 'size-8 text-[10px]' : 'size-10 text-[11px]')}
      style={{ backgroundColor: color }}
      aria-hidden
    >
      {initials}
    </span>
  )
}

function AthletePreview({ offer }: { offer: Offer }) {
  const status = STATUS_STYLES[offer.status]
  return (
    <section className="rounded-xl border border-[#DDE3DE] bg-[#EEF1EE] p-3 sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <DeviceMobile className="size-4 text-[#52685A]" />
          <div>
            <p className="text-[11px] font-bold text-[#0C0E0C]">Vista previa del atleta</p>
            <p className="text-[10px] text-[#7A847D]">390 px · contenido demo</p>
          </div>
        </div>
        <span className={cn('rounded-full px-2 py-0.5 text-[9px] font-bold', status.className)}>{status.label}</span>
      </div>

      <div className="mx-auto max-w-[360px] overflow-hidden rounded-[24px] border border-black/10 bg-[#FAFBF8] shadow-[0_16px_44px_rgba(12,30,20,0.10)]">
        <div className="flex items-center justify-between border-b border-[#E7EAE6] bg-white px-4 py-3">
          <div>
            <p className="text-[9px] font-black uppercase tracking-[0.14em] text-[#2A6B4A]">BLOX Partners</p>
            <p className="mt-0.5 text-[15px] font-black text-[#0C0E0C]">Beneficios para vos</p>
          </div>
          <span className="flex size-8 items-center justify-center rounded-full bg-[#EDF7F1] text-[#2A6B4A]">
            <Gift className="size-4" strokeWidth={2} />
          </span>
        </div>

        <div className="p-3">
          <article className="overflow-hidden rounded-2xl border border-[#DCE4DE] bg-white">
            <div className="relative flex min-h-[138px] flex-col justify-between overflow-hidden bg-[#123528] p-4 text-white">
              <div className="pointer-events-none absolute -right-10 -top-12 size-36 rounded-full bg-[#72E0A0]/15" />
              <div className="relative flex items-center justify-between">
                <span className="rounded-full bg-white/10 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.1em] text-[#9EF1BF]">{offer.category}</span>
                <PartnerMark initials={offer.partnerInitials} color={offer.partnerColor} compact />
              </div>
              <div className="relative mt-8">
                <p className="text-[20px] font-black leading-[1.05] tracking-[-0.035em]">{offer.title}</p>
                <p className="mt-2 text-[11px] text-white/60">Exclusivo para la comunidad BLOX</p>
              </div>
            </div>
            <div className="p-4">
              <p className="text-[12px] leading-[1.55] text-[#667069]">{offer.description}</p>
              <div className="mt-4 space-y-2 border-t border-[#EFF1EE] pt-3 text-[10px] text-[#667069]">
                <p className="flex items-center gap-2"><Users className="size-3.5 text-[#2A6B4A]" /> {offer.audience}</p>
                <p className="flex items-center gap-2"><MapPin className="size-3.5 text-[#2A6B4A]" /> {offer.countries}</p>
                <p className="flex items-center gap-2"><Calendar className="size-3.5 text-[#2A6B4A]" /> {offer.validity}</p>
              </div>
              <button type="button" className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#123528] text-[12px] font-bold text-white transition-transform duration-150 active:scale-[0.97]">
                Ver beneficio <ArrowRight className="size-3.5" />
              </button>
            </div>
          </article>
          <p className="px-2 pb-1 pt-3 text-center text-[9px] leading-4 text-[#8A928C]">Beneficio provisto por {offer.partner}. Aplican términos y condiciones.</p>
        </div>
      </div>
    </section>
  )
}

function CampaignBuilder({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [step, setStep] = React.useState(0)
  const steps = ['Beneficio', 'Audiencia', 'Canje', 'Publicación']

  React.useEffect(() => {
    if (!open) setStep(0)
  }, [open])

  function finish() {
    toast.success('Propuesta demo lista para revisar', {
      description: 'Todavía no se guardaron datos productivos.',
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="max-h-[90vh] gap-0 overflow-hidden border-[#DDE3DE] bg-white p-0 duration-200 sm:max-w-[860px]">
        <div className="flex items-start justify-between gap-4 border-b border-[#E7EAE6] px-5 py-4 sm:px-6">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <DialogTitle className="text-[18px] font-black text-[#0C0E0C]">Nueva campaña</DialogTitle>
              <span className="rounded-full bg-[#FFF7E6] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] text-[#9A5B00]">Prototipo</span>
            </div>
            <DialogDescription className="text-[12px] text-[#667069]">Los cuatro bloques mínimos antes de publicar un beneficio.</DialogDescription>
          </div>
          <DialogClose className="flex size-9 shrink-0 items-center justify-center rounded-xl text-[#667069] transition-colors hover:bg-[#F3F5F2] active:bg-[#E7EAE6]" aria-label="Cerrar">
            <X className="size-5" />
          </DialogClose>
        </div>

        <div className="overflow-x-auto border-b border-[#E7EAE6] px-4 sm:px-6">
          <div className="flex min-w-max gap-1 py-3">
            {steps.map((label, index) => (
              <button
                key={label}
                type="button"
                onClick={() => setStep(index)}
                className={cn(
                  'flex h-9 items-center gap-2 rounded-lg px-3 text-[11px] font-bold transition-colors duration-150',
                  step === index ? 'bg-[#123528] text-white' : index < step ? 'bg-[#EAF7EF] text-[#216B43]' : 'text-[#7A847D] hover:bg-[#F5F7F4]',
                )}
              >
                <span className={cn('flex size-5 items-center justify-center rounded-full border text-[9px]', step === index ? 'border-white/20 bg-white/10' : index < step ? 'border-[#B9DFC9] bg-white' : 'border-[#DDE1DC] bg-white')}>
                  {index < step ? <Check className="size-3" strokeWidth={3} /> : index + 1}
                </span>
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[58vh] overflow-y-auto px-5 py-5 sm:px-6">
          {step === 0 && <BenefitStep />}
          {step === 1 && <AudienceStep />}
          {step === 2 && <RedemptionStep />}
          {step === 3 && <PublishStep />}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[#E7EAE6] bg-[#FAFBF8] px-5 py-4 sm:px-6">
          <button type="button" onClick={() => (step === 0 ? onOpenChange(false) : setStep((current) => current - 1))} className="h-10 rounded-xl border border-[#E0E4DF] bg-white px-4 text-[12px] font-bold text-[#667069] transition-[background-color,transform] duration-150 hover:bg-[#F5F7F4] active:scale-[0.97]">
            {step === 0 ? 'Cancelar' : 'Volver'}
          </button>
          <button type="button" onClick={() => (step === steps.length - 1 ? finish() : setStep((current) => current + 1))} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#123528] px-4 text-[12px] font-bold text-white transition-[background-color,transform] duration-150 hover:bg-[#1A3829] active:scale-[0.97]">
            {step === steps.length - 1 ? 'Guardar propuesta demo' : 'Continuar'}
            {step < steps.length - 1 && <ArrowRight className="size-3.5" />}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function BenefitStep() {
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_250px]">
      <div className="space-y-4">
        <Field label="Partner"><select className="blox-select" defaultValue="Nativa Hydration"><option>Nativa Hydration</option><option>Pulso Recovery</option><option>Norte Equipment</option></select></Field>
        <Field label="Beneficio principal" hint="Empezá por el valor, no por la marca."><input className="blox-input" defaultValue="20% en hidratación deportiva" /></Field>
        <Field label="Descripción breve"><textarea className="blox-textarea" defaultValue="Un beneficio simple para acompañar entrenamientos, partidos y días de alta carga." /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Categoría"><select className="blox-select" defaultValue="Hidratación"><option>Hidratación</option><option>Recovery</option><option>Equipamiento</option><option>Nutrición</option></select></Field>
          <Field label="Formato"><select className="blox-select" defaultValue="Beneficio"><option>Beneficio</option><option>Contenido</option><option>Activación</option></select></Field>
        </div>
      </div>
      <div className="rounded-xl border border-dashed border-[#CFE0D5] bg-[#F7FBF8] p-4 text-center">
        <span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-white text-[#2A6B4A] ring-1 ring-[#DDE6E0]"><Photo className="size-5" /></span>
        <p className="mt-3 text-[12px] font-bold text-[#0C0E0C]">Creatividad del beneficio</p>
        <p className="mt-1 text-[11px] leading-4 text-[#7A847D]">Logo, portada horizontal y fondo seguro para mobile.</p>
        <button type="button" className="mt-4 h-9 rounded-lg border border-[#DDE3DE] bg-white px-3 text-[11px] font-bold text-[#2A6B4A]">Definir después</button>
      </div>
    </div>
  )
}

function AudienceStep() {
  const audiences = [
    { icon: Users, title: 'Atletas', detail: 'Quienes reciben una rutina o pertenecen a un club', selected: true },
    { icon: CircleCheck, title: 'Coaches', detail: 'Entrenadores con plan elegible', selected: true },
    { icon: BuildingStore, title: 'Clubs', detail: 'Staff y responsables de compras grupales', selected: false },
  ]
  return (
    <div>
      <h3 className="text-[15px] font-black text-[#0C0E0C]">¿Quién debería recibirlo?</h3>
      <p className="mt-1 text-[12px] text-[#667069]">La elegibilidad se resolverá en servidor antes de mostrar o entregar el beneficio.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {audiences.map((audience) => (
          <button key={audience.title} type="button" className={cn('rounded-xl border p-4 text-left transition-[border-color,background-color,transform] duration-150 active:scale-[0.98]', audience.selected ? 'border-[#B8DCC7] bg-[#F4FAF6]' : 'border-[#E7EAE6] bg-white hover:bg-[#FAFBF8]')}>
            <audience.icon className={cn('size-5', audience.selected ? 'text-[#2A6B4A]' : 'text-[#8A928C]')} />
            <p className="mt-4 text-[13px] font-bold text-[#0C0E0C]">{audience.title}</p>
            <p className="mt-1 text-[11px] leading-4 text-[#7A847D]">{audience.detail}</p>
          </button>
        ))}
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label="Planes incluidos"><select className="blox-select" defaultValue="Todos"><option>Todos</option><option>Coach, Box y Club</option><option>Box y Club</option></select></Field>
        <Field label="País o región"><select className="blox-select" defaultValue="Argentina"><option>Argentina</option><option>LATAM</option><option>Buenos Aires</option></select></Field>
      </div>
    </div>
  )
}

function RedemptionStep() {
  const methods = [
    { icon: Ticket, title: 'Código', detail: 'Compartido o único', selected: true },
    { icon: ExternalLink, title: 'Link externo', detail: 'Con tracking UTM', selected: false },
    { icon: Calendar, title: 'Solicitud', detail: 'Para activaciones', selected: false },
  ]
  return (
    <div>
      <h3 className="text-[15px] font-black text-[#0C0E0C]">¿Cómo se obtiene el valor?</h3>
      <p className="mt-1 text-[12px] text-[#667069]">La acción del atleta tiene que poder explicarse en una sola frase.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {methods.map((method) => (
          <button key={method.title} type="button" className={cn('rounded-xl border p-4 text-left transition-[border-color,background-color,transform] duration-150 active:scale-[0.98]', method.selected ? 'border-[#B8DCC7] bg-[#F4FAF6]' : 'border-[#E7EAE6] bg-white hover:bg-[#FAFBF8]')}>
            <method.icon className={cn('size-5', method.selected ? 'text-[#2A6B4A]' : 'text-[#8A928C]')} />
            <p className="mt-4 text-[13px] font-bold text-[#0C0E0C]">{method.title}</p>
            <p className="mt-1 text-[11px] text-[#7A847D]">{method.detail}</p>
          </button>
        ))}
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label="Código"><input className="blox-input font-mono uppercase" defaultValue="BLOX20" /></Field>
        <Field label="Destino"><input className="blox-input" defaultValue="https://partner.com/blox" /></Field>
      </div>
      <div className="mt-4 rounded-xl border border-[#E7EAE6] bg-[#FAFBF8] p-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#667069]">Responsable del beneficio</p>
        <p className="mt-1 text-[12px] text-[#0C0E0C]">Lo entrega Nativa Hydration · soporte@nativa.demo</p>
      </div>
    </div>
  )
}

function PublishStep() {
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
      <div>
        <h3 className="text-[15px] font-black text-[#0C0E0C]">Programación y revisión</h3>
        <p className="mt-1 text-[12px] text-[#667069]">Nada se publica desde este prototipo. Acá definimos el control editorial final.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Inicio"><input className="blox-input" type="date" defaultValue="2026-08-01" /></Field>
          <Field label="Fin"><input className="blox-input" type="date" defaultValue="2026-08-31" /></Field>
        </div>
        <div className="mt-4 rounded-xl border border-[#D6E5DC] bg-[#F7FBF8] p-4">
          <p className="text-[12px] font-bold text-[#0C0E0C]">Estado inicial recomendado: En revisión</p>
          <p className="mt-1 text-[11px] leading-4 text-[#667069]">Permite revisar links, términos, stock y la vista mobile antes de programar.</p>
        </div>
      </div>
      <div className="rounded-xl border border-[#E7EAE6] bg-white p-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#667069]">Checklist de publicación</p>
        <div className="mt-3 space-y-3">
          {['Beneficio entendible', 'Audiencia definida', 'Canje probado', 'Términos visibles', 'Preview mobile revisada'].map((item, index) => (
            <div key={item} className="flex items-center gap-2.5">
              <span className={cn('flex size-5 items-center justify-center rounded-full', index < 2 ? 'bg-[#EAF7EF] text-[#216B43]' : 'bg-[#F3F4F2] text-[#8A928C]')}>
                {index < 2 ? <Check className="size-3" strokeWidth={3} /> : <span className="size-1.5 rounded-full bg-current" />}
              </span>
              <span className="text-[11px] font-semibold text-[#526058]">{item}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-bold text-[#3F4B43]">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[10px] text-[#8A928C]">{hint}</span>}
    </label>
  )
}
