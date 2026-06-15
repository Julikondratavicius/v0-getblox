import { createServerSupabase } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { OrganizacionesManager } from '@/components/blox-admin/organizaciones-manager'

export const metadata = { title: 'Organizaciones · Blox' }

export default async function OrganizacionesPage() {
  const supabase = await createServerSupabase()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/blox/admin/clientes')

  const { data: trainer } = await supabase
    .from('trainers')
    .select('is_superadmin')
    .eq('id', user.id)
    .maybeSingle()

  if (!trainer?.is_superadmin) redirect('/blox/admin/clientes')

  const { data: orgs } = await supabase
    .from('organizations')
    .select('*')
    .order('created_at', { ascending: false })

  return <OrganizacionesManager orgs={orgs ?? []} />
}
