import { redirect } from 'next/navigation'
import { createServerSupabase } from '@/lib/supabase/server'
import { GoogleLoginButton } from './google-login-button'

export default async function AthletesLoginPage() {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    const { data: athlete } = await supabase
      .from('athletes')
      .select('username')
      .eq('user_id', user.id)
      .maybeSingle()
    redirect(athlete?.username ? '/dashboard' : '/onboarding')
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="w-full max-w-[380px]">
        {/* Logo */}
        <div className="mb-10 text-center">
          <h1 className="text-[28px] font-semibold tracking-tight" style={{ color: 'var(--color-ath-text)' }}>
            Blox <span style={{ color: 'var(--color-ath-brand-light)' }}>Athletes</span>
          </h1>
          <p className="mt-2 text-[14px]" style={{ color: 'var(--color-ath-text-2)' }}>
            Todo lo que construís como atleta, en un solo lugar.
          </p>
        </div>

        {/* Card */}
        <div
          className="rounded-[var(--radius-ath-xl)] border p-8"
          style={{
            background: 'var(--color-ath-surface)',
            borderColor: 'var(--color-ath-border)',
          }}
        >
          <h2
            className="mb-2 text-[18px] font-semibold"
            style={{ color: 'var(--color-ath-text)', letterSpacing: '-0.01em' }}
          >
            Reclamá tu URL
          </h2>
          <p className="mb-8 text-[14px] leading-[1.6]" style={{ color: 'var(--color-ath-text-2)' }}>
            Creá tu perfil de atleta con un click. Es gratis para siempre.
          </p>

          <GoogleLoginButton />

          <p className="mt-6 text-center text-[12px] leading-[1.5]" style={{ color: 'var(--color-ath-text-muted)' }}>
            Al continuar, aceptás nuestros{' '}
            <a
              href="https://www.getblox.io/terminos"
              className="underline hover:opacity-80"
              style={{ color: 'var(--color-ath-brand-light)' }}
              target="_blank"
              rel="noopener noreferrer"
            >
              Términos
            </a>{' '}
            y{' '}
            <a
              href="https://www.getblox.io/privacidad"
              className="underline hover:opacity-80"
              style={{ color: 'var(--color-ath-brand-light)' }}
              target="_blank"
              rel="noopener noreferrer"
            >
              Política de Privacidad
            </a>
            .
          </p>
        </div>

        {/* URL preview */}
        <div className="mt-8 text-center">
          <div
            className="mx-auto inline-flex items-center gap-1.5 rounded-[var(--radius-ath-md)] px-3 py-1.5 font-mono text-[13px]"
            style={{
              background: 'var(--color-ath-surface)',
              border: '1px solid var(--color-ath-border)',
              color: 'var(--color-ath-text-3)',
            }}
          >
            athletes.getblox.io/
            <span className="font-semibold" style={{ color: 'var(--color-ath-brand-light)' }}>tu-nombre</span>
          </div>
          <p className="mt-3 text-[12px]" style={{ color: 'var(--color-ath-text-muted)' }}>
            Sin tarjeta de crédito · Gratis para siempre
          </p>
        </div>
      </div>
    </div>
  )
}
