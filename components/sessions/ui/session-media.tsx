import { cn } from '@/lib/utils'
import type { SessionMedia as SessionMediaType } from '@/lib/sessions/types'

/**
 * Slot de imagen de una Session.
 *
 * Con `media.src` renderiza la foto real (documental, del club). Sin foto
 * dibuja una composición abstracta de marca — luz verde sobre negro y una
 * trama fina — para que la página nunca muestre un hueco gris ni un rótulo
 * de "placeholder". Reemplazar la foto es cambiar `src` en el config.
 */
export function SessionMedia({
  media,
  className,
  seed = 0,
  priority = false,
}: {
  media: SessionMediaType
  className?: string
  /** Cambia el encuadre de la composición abstracta entre slots. */
  seed?: number
  priority?: boolean
}) {
  if (media.src) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element -- images.unoptimized:true */
      <img
        src={media.src}
        alt={media.alt}
        className={cn('h-full w-full object-cover', className)}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'auto'}
      />
    )
  }

  const x = 22 + ((seed * 27) % 56)
  const y = 18 + ((seed * 41) % 48)

  return (
    <div
      role="presentation"
      className={cn('relative h-full w-full overflow-hidden bg-[var(--session-ink)]', className)}
    >
      {/* Luz de marca — un solo foco, desplazado según el slot. */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(78% 62% at ${x}% ${y}%,
            color-mix(in srgb, var(--session-vivid) 34%, transparent) 0%,
            color-mix(in srgb, var(--session-forest) 20%, transparent) 42%,
            transparent 76%)`,
        }}
      />
      {/* Trama fina: da textura sin caer en "fondo AI". */}
      <div
        className="absolute inset-0 opacity-[0.5]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(115deg, rgba(244,254,247,0.055) 0px, rgba(244,254,247,0.055) 1px, transparent 1px, transparent 9px)',
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[var(--session-ink)] via-transparent to-transparent" />
    </div>
  )
}
