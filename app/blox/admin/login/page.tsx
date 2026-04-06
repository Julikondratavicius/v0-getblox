import { redirect } from 'next/navigation'

/** Compatibilidad: el acceso PF vive en /blox/admin */
export default async function BloxAdminLoginLegacyRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const q = await searchParams
  if (typeof q.next === 'string' && q.next.length > 0) {
    redirect(`/blox/admin?next=${encodeURIComponent(q.next)}`)
  }
  redirect('/blox/admin')
}
