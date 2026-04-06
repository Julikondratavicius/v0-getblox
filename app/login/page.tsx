import { LoginPageClient } from '@/components/firebase/login-page-client'

export const metadata = {
  title: 'Entrar — Blox',
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-[#fafaf8] px-4 py-16">
      <LoginPageClient />
    </div>
  )
}
