'use client'

/**
 * ClubShell — chrome del panel de cuerpo técnico de club.
 *
 * Mismo layout que el panel coach (coach.getblox.io): sidebar de navegación a
 * la izquierda + PanelTopbar arriba (flechas atrás/adelante, breadcrumb
 * navegable, menú de perfil con cerrar sesión). El header persiste en todas las
 * secciones. El perfil/logout viven en el topbar, no en el sidebar.
 */

import * as React from 'react'
import Link from 'next/link'
import { usePathname, useParams } from 'next/navigation'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { IconBriefcase as Briefcase, IconCalendarMonth as CalendarDays, IconBarbell as Dumbbell, IconFileText as FileText, IconLayoutDashboard as LayoutDashboard, IconTemplate as LayoutTemplate, IconNotebook as NotebookPen, IconUser as UserRound, IconUsers as Users, IconUserCircle as UserCircle2 } from '@tabler/icons-react'
import { type LucideIcon } from 'lucide-react'
import { useFeatures } from '@/hooks/useFeatures'
import { cn } from '@/lib/utils'
import { BloxLogoLink } from '@/components/blox-logo-link'
import { ClubTag } from '@/components/club/brand'
import { BreadcrumbProvider } from '@/components/shared/breadcrumb-context'
import { PanelNavProvider } from '@/components/shared/panel-nav-context'
import { WorkspaceSwitchCard } from '@/components/shared/workspace-switch-card'
import { ClubAppTopbar, ClubMobileTopbar } from '@/components/club/club-app-topbar'
import { LEGACY_HOSTS } from '@/lib/brand'

/**
 * URL del panel de coach (negocio propio) desde el club. El panel de club vive
 * en club.getblox.io y el admin del coach en coach.getblox.io, así que en prod
 * hace falta link absoluto. En local/preview (mismo host) alcanza la ruta
 * relativa /blox/admin/clientes.
 */
function coachPanelHref(): string {
  if (typeof window !== 'undefined' && window.location.host === LEGACY_HOSTS.club) {
    return `https://${LEGACY_HOSTS.coach}/clientes`
  }
  return '/blox/admin/clientes'
}

type Section = { key: string; label: string; icon: LucideIcon }

const MAIN_SECTIONS: Section[] = [
  { key: 'dashboard',  label: 'Dashboard',  icon: LayoutDashboard },
  { key: 'plantel',    label: 'Plantel',    icon: Users },
  { key: 'calendario', label: 'Calendario', icon: CalendarDays },
  { key: 'usuarios',   label: 'Usuarios',   icon: UserRound },
]

const LIBRARY_SECTIONS: Section[] = [
  { key: 'rutinas',    label: 'Rutinas',    icon: FileText },
  { key: 'plantillas', label: 'Plantillas', icon: LayoutTemplate },
  { key: 'ejercicios', label: 'Ejercicios', icon: Dumbbell },
]

/**
 * Mobile: la barra de abajo se banca 4 items core, no 7. Usuarios se va al
 * menú de perfil del topbar y la Biblioteca (rutinas + plantillas +
 * ejercicios) entra por una pantalla intermedia con cards. Notas se agrega
 * como 5to ítem (ver `mobileSections` más abajo) — no reemplaza a ninguno,
 * porque perder el acceso directo a Biblioteca desde el celu no es un
 * trade-off aceptable.
 */
const MOBILE_SECTIONS: Section[] = [
  { key: 'dashboard',  label: 'Dashboard',  icon: LayoutDashboard },
  { key: 'plantel',    label: 'Plantel',    icon: Users },
  { key: 'calendario', label: 'Calendario', icon: CalendarDays },
  { key: 'biblioteca', label: 'Biblioteca', icon: LayoutTemplate },
]

const LIBRARY_KEYS = new Set(LIBRARY_SECTIONS.map((s) => s.key))

/**
 * Notas vive detrás de un flag por cuenta (`trainers.features.notas`, default
 * `true` para todos los planes), así que no puede ir en la lista estática: la
 * cuenta con el flag apagado a mano no la ve en el menú, y la pantalla
 * tampoco le renderiza nada.
 */
const NOTAS_SECTION: Section = { key: 'notas', label: 'Notas', icon: NotebookPen }

// Secciones que se detectan para el breadcrumb aunque no estén en la nav
const ALL_SECTIONS: Section[] = [
  ...MAIN_SECTIONS,
  NOTAS_SECTION,
  ...LIBRARY_SECTIONS,
  { key: 'biblioteca', label: 'Biblioteca', icon: LayoutTemplate },
  { key: 'perfil', label: 'Mi perfil', icon: UserCircle2 },
]

export function ClubShell(props: {
  supabase: SupabaseClient
  session: Session
  children: React.ReactNode
}) {
  return (
    <BreadcrumbProvider>
      {/* Suspense: el nav provider usa useSearchParams */}
      <React.Suspense fallback={null}>
        <PanelNavProvider prefix="/club">
          <ClubShellInner {...props} />
        </PanelNavProvider>
      </React.Suspense>
    </BreadcrumbProvider>
  )
}

function ClubShellInner({
  supabase,
  session,
  children,
}: {
  supabase: SupabaseClient
  session: Session
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const params = useParams()
  const slug = typeof params?.slug === 'string' ? params.slug : null

  const current = ALL_SECTIONS.find((s) => pathname.includes(`/${s.key}`)) ?? null

  // Notas se suma al nav solo si la cuenta la tiene prendida.
  const features = useFeatures()
  const mainSections   = features.notas ? [...MAIN_SECTIONS, NOTAS_SECTION] : MAIN_SECTIONS
  // 5to ítem, no reemplazo: Biblioteca se queda.
  const mobileSections = features.notas
    ? [...MOBILE_SECTIONS.slice(0, 3), NOTAS_SECTION, MOBILE_SECTIONS[3]!]
    : MOBILE_SECTIONS

  // ¿El usuario tiene cuenta de coach individual? Solo si existe su fila en
  // `trainers` (misma señal que usa el resto del código para "coach activo de
  // BLOX") le mostramos el switch de vuelta al panel de coach. Un médico/kine o
  // coach de plantel sin negocio propio NO tiene esa fila → no ve el acceso.
  const [hasBusiness, setHasBusiness] = React.useState(false)
  React.useEffect(() => {
    let active = true
    void supabase
      .from('trainers')
      .select('id')
      .eq('id', session.user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (active) setHasBusiness(!!data)
      })
    return () => {
      active = false
    }
  }, [supabase, session.user.id])

  async function logout() {
    await supabase.auth.signOut()
  }

  function sectionHref(key: string) {
    return slug ? `/club/${slug}/${key}` : '#'
  }

  return (
    <div className="club-admin" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}>
      {/* ── DESKTOP ───────────────────────────────────────────────────── */}
      <div className="hidden h-screen gap-3 overflow-hidden bg-[#FAFAFA] p-3 lg:flex">
        <aside className="flex w-[276px] shrink-0 flex-col rounded-lg bg-white px-6 pb-4 pt-6">
          <div className="mb-6 flex h-[74px] items-center gap-2.5 px-4">
            <BloxLogoLink href="/club" widthPx={72} priority={false} />
            <ClubTag />
          </div>
          <nav className="flex flex-1 flex-col gap-3">
            <div className="flex flex-col gap-0">
              {mainSections.map((s) => (
                <SidebarItem
                  key={s.key}
                  href={sectionHref(s.key)}
                  label={s.label}
                  icon={s.icon}
                  active={current?.key === s.key}
                  sectionKey={s.key}
                />
              ))}
            </div>

            <div className="px-4 pt-2">
              <p className="text-xs font-medium text-[#737373]">Biblioteca</p>
            </div>
            <div className="flex flex-col gap-0">
              {LIBRARY_SECTIONS.map((s) => (
                <SidebarItem
                  key={s.key}
                  href={sectionHref(s.key)}
                  label={s.label}
                  icon={s.icon}
                  active={current?.key === s.key}
                  sectionKey={s.key}
                />
              ))}
            </div>
          </nav>

          {/* Cambio de espacio: vuelta al negocio propio de coach */}
          {hasBusiness && (
            <div className="mt-auto flex flex-col gap-2 pt-4" style={{ borderTop: '1px solid #E5E5E5' }}>
              <p className="px-2 text-xs font-medium text-[#737373]">Espacios</p>
              <WorkspaceSwitchCard
                href={coachPanelHref()}
                emblem={<Briefcase className="size-5" strokeWidth={2} aria-hidden />}
                title="Mi negocio"
                subtitle="Panel de coach"
              />
            </div>
          )}
        </aside>

        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-lg bg-white">
          <ClubAppTopbar session={session} supabase={supabase} onLogout={logout} />
          <div className="min-h-0 flex-1 overflow-auto bg-white">{children}</div>
        </main>
      </div>

      {/* ── MOBILE ────────────────────────────────────────────────────── */}
      <div className="flex min-h-screen flex-col bg-[#FAFAFA] lg:hidden">
        <ClubMobileTopbar session={session} supabase={supabase} onLogout={logout} coachHref={hasBusiness ? coachPanelHref() : null} />
        {/* Sin `overflow-auto`: acá el shell es min-h-screen, así que este div
            nunca scrolleaba (scrollea el body) y cualquier `position: sticky` de
            adentro quedaba anclado a un contenedor quieto — por eso el header de
            Calendario no se pegaba en el celu. En desktop el contenedor sí es el
            scroller de verdad y no hace falta tocarlo. */}
        <div
          className="flex-1"
          style={{ paddingBottom: 'max(80px, calc(64px + env(safe-area-inset-bottom)))' }}
        >
          {children}
        </div>
        <nav
          className="fixed bottom-0 left-0 right-0 z-30 flex border-t border-[#E5E5E5] bg-white"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        >
          {mobileSections.map((s) => {
            // Estando adentro de rutinas/plantillas/ejercicios el tab que queda
            // encendido es Biblioteca, que es la puerta por la que se entró.
            const active =
              s.key === 'biblioteca'
                ? current?.key === 'biblioteca' || (!!current && LIBRARY_KEYS.has(current.key))
                : current?.key === s.key
            const Icon = s.icon
            return (
              <Link
                key={s.key}
                href={sectionHref(s.key)}
                className={cn(
                  'flex flex-1 flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-bold uppercase tracking-wider transition-colors',
                  active ? 'text-[#2a6b4a]' : 'text-[#737373]',
                )}
              >
                <Icon className="size-6 shrink-0" strokeWidth={2} />
                {s.label}
              </Link>
            )
          })}
        </nav>
      </div>

    </div>
  )
}

function SidebarItem({
  href,
  label,
  icon: Icon,
  active,
  sectionKey,
}: {
  href: string
  label: string
  icon: LucideIcon
  active: boolean
  sectionKey: string
}) {
  return (
    <Link
      href={href}
      onClick={() => {
        if (active && sectionKey === 'plantel') {
          window.dispatchEvent(new CustomEvent('club:show-plantel'))
        }
      }}
      className={cn(
        'flex h-12 w-full items-center gap-3 rounded-xl px-6 py-3 text-base font-medium transition-all duration-150',
        active
          ? 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]'
          : 'text-[#737373] hover:bg-[#FAFAFA] hover:text-[#525252]',
      )}
    >
      <Icon className={cn('size-6 shrink-0', active ? 'text-[var(--admin-btn-fg)]' : 'text-[#737373]')} strokeWidth={2} />
      <span className="flex-1">{label}</span>
    </Link>
  )
}

/** Header de sección reutilizable dentro del contenido del panel de club. */
export function ClubPageHeader({
  title,
  subtitle,
  back,
  action,
  stickyOnMobile = false,
}: {
  title: string
  subtitle?: string
  back?: { href: string; label: string }
  action?: React.ReactNode
  /**
   * Pega el header también en el celu. Se prende solo donde la acción del header
   * se necesita a mitad de scroll — hoy, Calendario: sin esto el entrenador tenía
   * que volver hasta arriba de todo para crear un evento. En el resto del panel el
   * header sigue scrolleando con el contenido en mobile.
   */
  stickyOnMobile?: boolean
}) {
  // Sticky: el título y su acción principal son parte del chrome, no del
  // contenido. Si no, al scrollear hasta fin de mes "Nuevo evento" queda fuera de
  // pantalla y hay que volver arriba para crear algo.
  return (
    <div
      className={cn(
        'z-20 border-b border-[#E5E5E5] bg-white px-5 py-4 md:px-6 lg:sticky lg:top-0',
        stickyOnMobile && 'sticky top-0',
      )}
    >
      {back && (
        <Link
          href={back.href}
          className="mb-1 inline-flex items-center gap-1 text-[12px] font-semibold text-[#525252] transition-colors hover:text-[#2a6b4a]"
        >
          ← {back.label}
        </Link>
      )}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-[22px] font-black text-[#0A0A0A]">{title}</h1>
          {subtitle && <p className="mt-0.5 text-[13px] text-[#525252]">{subtitle}</p>}
        </div>
        {action}
      </div>
    </div>
  )
}
