import { Suspense } from 'react'
import { BloxAdminPfLogin } from '@/components/blox-admin/blox-admin-pf-login'
import '@/components/blox-admin/blox-admin-pf-login.css'

export const metadata = {
  title: 'Acceso — Panel Blox',
}

function Fallback() {
  return (
    <div className="blox-pf-login-loading-shell" aria-busy="true">
      <div className="blox-pf-login-loading-card" />
    </div>
  )
}

export default function BloxAdminLoginRoutePage() {
  return (
    <Suspense fallback={<Fallback />}>
      <BloxAdminPfLogin />
    </Suspense>
  )
}
