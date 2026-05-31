import { redirect } from 'next/navigation'
import { createServerSupabase } from '@/lib/supabase/server'
import { GoogleLoginButton } from './google-login-button'

/**
 * Server Component — chequea la sesión server-side.
 * Si el usuario ya tiene una sesión válida (cookie), lo manda directo al dashboard.
 * Nunca hay loop: el chequeo ocurre en el servidor antes de servir la página.
 */
export default async function AthletesLoginPage() {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) redirect('/athletes/dashboard')

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0c0c0a] px-4">
      <div className="w-full max-w-[380px]">
        {/* Logo */}
        <div className="mb-10 text-center">
          <h1 className="text-[28px] font-semibold tracking-tight text-white">
            Blox <span className="text-[#4db87a]">Athletes</span>
          </h1>
          <p className="mt-2 text-[14px] text-[#8f8e8b]">
            Tu identidad deportiva en un solo lugar
          </p>
        </div>

        {/* Card */}
        <div
          className="rounded-2xl border p-8"
          style={{
            background: '#141412',
            borderColor: 'rgba(255,255,255,0.08)',
          }}
        >
          <h2 className="mb-2 text-[18px] font-medium text-white">
            Creá tu perfil de atleta
          </h2>
          <p className="mb-8 text-[14px] leading-[1.6] text-[#8f8e8b]">
            Registrate con tu cuenta de Google para reclamar tu URL gratuita.
          </p>

          {/* Client Component solo para el botón OAuth */}
          <GoogleLoginButton />

          <p className="mt-6 text-center text-[12px] leading-[1.5] text-[#5a5a56]">
            Al continuar, aceptás nuestros{' '}
            <a
              href="https://www.getblox.io/terminos"
              className="underline hover:text-white"
              target="_blank"
              rel="noopener noreferrer"
            >
              Términos
            </a>{' '}
            y{' '}
            <a
              href="https://www.getblox.io/privacidad"
              className="underline hover:text-white"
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
            className="mx-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-[13px]"
            style={{
              background: '#141412',
              border: '1px solid rgba(255,255,255,0.08)',
              color: '#8f8e8b',
            }}
          >
            athletes.getblox.io/
            <span className="font-semibold text-[#4db87a]">tu-nombre</span>
          </div>
          <p className="mt-3 text-[12px] text-[#5a5a56]">
            Sin tarjeta de crédito · Gratis para siempre
          </p>
        </div>
      </div>
    </div>
  )
}
