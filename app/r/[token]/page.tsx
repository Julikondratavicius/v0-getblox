import type { Metadata, Viewport } from 'next'
import { createClient } from '@supabase/supabase-js'
import { RoutineShareAccess } from '@/components/client-app/routine-share-access'

type SharePublic = {
  name?: string
  day_count?: number
  exercise_count?: number
  club_name?: string | null
}

/**
 * La preview del link (WhatsApp, Telegram, iOS) muestra el nombre de la rutina.
 *
 * Antes era un título fijo: si el coach mandaba dos rutinas al mismo grupo —
 * la de los que juegan y la de los que no— las dos previews se veían idénticas
 * y el atleta abría cualquiera. El nombre es lo único que las diferencia.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>
}): Promise<Metadata> {
  const fallback: Metadata = {
    title: 'BLOX — Tu rutina',
    description: 'Abrí tu rutina y empezá a entrenar.',
    robots: { index: false, follow: false },
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return fallback

  try {
    const { token } = await params
    const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
    const { data } = await supabase.rpc('get_routine_share_public', { p_token: token })
    const info = data as SharePublic | null
    if (!info?.name) return fallback

    // "12 ejercicios · Club Los Caranchos" — contexto sin exponer la rutina.
    const bits: string[] = []
    if (info.exercise_count) bits.push(`${info.exercise_count} ejercicios`)
    if (info.club_name) bits.push(info.club_name)
    const description = bits.length > 0 ? bits.join(' · ') : 'Abrí tu rutina y empezá a entrenar.'

    return {
      title: info.name,
      description,
      openGraph: { title: info.name, description, type: 'website' },
      twitter: { card: 'summary', title: info.name, description },
      robots: { index: false, follow: false },
    }
  } catch {
    return fallback
  }
}

export const viewport: Viewport = {
  themeColor: '#FAFAFA',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
}

/**
 * Entrada pública a una rutina compartida por link (grupo de WhatsApp).
 * No lleva token de atleta: resuelve la identidad acá (login / registro por DNI)
 * y la rutina se auto-asigna. Ver components/client-app/routine-share-access.tsx.
 */
export default async function RoutineSharePage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  return <RoutineShareAccess token={token} />
}
