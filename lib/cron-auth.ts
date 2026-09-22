import { NextResponse } from 'next/server'

/**
 * Autorización de los endpoints de cron.
 *
 * Vercel Cron llama estas rutas con `Authorization: Bearer {CRON_SECRET}`.
 *
 * El chequeo viejo era "si hay secreto, validalo; si no hay, pasá" — cómodo para
 * probar en local, pero en producción dejaba el endpoint abierto a internet. Y no
 * son rutas inocentes: corren con el service role y mandan mails. Cualquiera que
 * supiera la URL podía dispararlas cuando quisiera.
 *
 * Ahora falla cerrado donde importa: sin `CRON_SECRET` la ruta solo responde fuera
 * de producción. En local se sigue probando igual que antes, sin configurar nada.
 */
export function denyCron(request: Request): NextResponse | null {
  const cronSecret = process.env.CRON_SECRET

  if (!cronSecret) {
    if (process.env.NODE_ENV === 'production') {
      console.error(
        '[cron] CRON_SECRET no está seteado en producción: la ruta se rechaza. ' +
        'Cargá la variable en Vercel y redeployá.',
      )
      return NextResponse.json(
        { error: 'Cron no configurado: falta CRON_SECRET en el server.' },
        { status: 503 },
      )
    }
    return null // local/preview sin secreto: se permite, igual que antes
  }

  if (request.headers.get('Authorization') !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  return null
}
