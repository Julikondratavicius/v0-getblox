import { cn } from '@/lib/utils'
import type { SessionMedia as SessionMediaType } from '@/lib/sessions/types'

/**
 * Lockup de una marca partner.
 *
 * Con logo, muestra el logo. Sin logo, muestra el nombre en versalitas dentro
 * de un contenedor de la misma altura — así la sección se ve terminada antes
 * de que lleguen los archivos, y cargarlos es cambiar `logoSrc` en el config.
 */
export function PartnerWordmark({
  name,
  logo,
  size = 'md',
  className,
}: {
  name: string
  logo?: SessionMediaType | { src?: string; alt?: string }
  size?: 'md' | 'lg'
  className?: string
}) {
  const src = logo?.src ?? null
  const height = size === 'lg' ? 'h-11' : 'h-9'

  if (src) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element -- images.unoptimized:true */
      <img
        src={src}
        alt={logo?.alt ?? name}
        className={cn(height, 'w-auto object-contain', className)}
        loading="lazy"
        decoding="async"
      />
    )
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border border-white/15 px-5',
        height,
        size === 'lg' ? 'text-[14px]' : 'text-[12.5px]',
        'font-semibold uppercase tracking-[0.2em] text-white/70',
        className,
      )}
    >
      {name}
    </span>
  )
}
