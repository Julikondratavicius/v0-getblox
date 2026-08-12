import type { Metadata } from 'next'
import Link from 'next/link'

/**
 * Términos del programa Beneficios (BLOX Partners).
 *
 * BORRADOR. Escrito para ser leído, no para blindar — hay que pasarlo por un
 * abogado antes de abrir Beneficios más allá del piloto.
 *
 * La cláusula que no puede faltar es la 1: Blox no vende, no cobra y no
 * entrega. Publicitar un descuento de un tercero y que después no se lo
 * honren nos expone bajo la Ley 24.240 de Defensa del Consumidor aunque el
 * producto no sea nuestro. Por eso la misma aclaración aparece TAMBIÉN en el
 * sheet de canje, en el momento en que el atleta va a usar el código, y no
 * solamente acá.
 */

export const metadata: Metadata = {
  title: 'Términos del programa Beneficios | Blox',
  description:
    'Condiciones del programa Beneficios de Blox: descuentos y ventajas ofrecidos por marcas partner a los atletas de la plataforma.',
  alternates: { canonical: 'https://www.getblox.io/beneficios/terminos' },
  robots: { index: false, follow: false },
}

const LAST_UPDATE = '12 de agosto de 2026'
const COMPANY = 'Blox Technologies S.R.L.'
const EMAIL = 'legal@getblox.io'

export default function BeneficiosTerminosPage() {
  return (
    <div className="min-h-screen bg-[#fafaf8]">
      <header className="border-b border-[#edece7] bg-white">
        <div className="mx-auto flex max-w-[860px] items-center justify-between px-6 py-5">
          <Link href="/" className="text-[18px] font-black tracking-tight text-[#302f2b]">
            Blox
          </Link>
          <span className="text-[13px] text-[#726f6b]">Beneficios</span>
        </div>
      </header>

      <main className="mx-auto max-w-[860px] px-6 py-12 pb-24">
        <div className="mb-10">
          <h1 className="mb-3 text-[32px] font-bold leading-tight text-[#302f2b]">
            Términos del programa Beneficios
          </h1>
          <p className="text-[14px] text-[#726f6b]">
            Última actualización: <strong>{LAST_UPDATE}</strong>
          </p>
        </div>

        <div className="mb-10 rounded-xl border border-[#d4edda] bg-[#f0faf4] p-5">
          <p className="text-[14px] leading-[1.7] text-[#2a6b4a]">
            <strong>Lo más importante, primero:</strong> Blox no vende, no cobra y no entrega
            los productos o servicios de los beneficios. Cada beneficio lo ofrece y lo entrega
            la marca. Blox solamente te lo muestra y te da el código.
          </p>
        </div>

        <div className="space-y-10 text-[15px] leading-[1.8] text-[#302f2b]">

          <Section n={1} title="Qué es el programa Beneficios">
            <p>
              Beneficios es una sección de la aplicación de Blox donde mostramos descuentos y
              ventajas que marcas asociadas (&quot;partners&quot;) ofrecen a las personas que usan la
              plataforma.
            </p>
            <p className="mt-3">
              <strong>{COMPANY} actúa exclusivamente como intermediario informativo.</strong> No
              es vendedor, proveedor, importador ni distribuidor de los productos o servicios
              involucrados, no percibe el precio de las operaciones y no interviene en la
              relación comercial que se genere entre vos y la marca.
            </p>
          </Section>

          <Section n={2} title="Quién es responsable del beneficio">
            <p>La marca que lo ofrece es la única responsable de:</p>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>Honrar el descuento o la ventaja publicada.</li>
              <li>La disponibilidad, el stock y las características del producto o servicio.</li>
              <li>La facturación, el envío, la garantía y el servicio post-venta.</li>
              <li>Atender reclamos, cambios y devoluciones.</li>
            </ul>
            <p className="mt-3">
              Cualquier reclamo vinculado a la compra debe dirigirse a la marca. Si no lográs
              respuesta, escribinos a <span className="font-mono">{EMAIL}</span>: no podemos
              resolver la operación, pero sí dejamos de publicar beneficios de marcas que no
              cumplen.
            </p>
          </Section>

          <Section n={3} title="Vigencia y cambios">
            <p>
              Los beneficios pueden tener fecha de inicio y de fin, y pueden modificarse,
              suspenderse o darse de baja en cualquier momento —por decisión de la marca o de
              Blox— sin aviso previo.
            </p>
            <p className="mt-3">
              Si ya obtuviste un código antes de que el beneficio termine, vas a poder seguir
              viéndolo en la aplicación, pero <strong>eso no garantiza que la marca lo siga
              aceptando</strong> pasada su vigencia.
            </p>
          </Section>

          <Section n={4} title="Uso de los códigos">
            <p>
              Los códigos son para uso personal de quien tiene la cuenta. No están a la venta
              ni son transferibles con fines comerciales, y pueden tener límites definidos por
              la marca (por ejemplo, un uso por persona o un monto mínimo de compra). Esas
              condiciones se muestran en el detalle de cada beneficio.
            </p>
            <p className="mt-3">
              Podemos dar de baja el acceso al programa ante un uso abusivo o fraudulento.
            </p>
          </Section>

          <Section n={5} title="Qué datos registramos">
            <p>
              Cuando tocás &quot;Obtener beneficio&quot; guardamos que tu cuenta reveló ese código y en
              qué momento. Nada más: no sabemos si compraste, ni cuánto gastaste, ni qué
              compraste.
            </p>
            <p className="mt-3">
              Ese dato lo usamos para mostrarte que ya lo obtuviste y para informarle a la
              marca, <strong>de forma agregada y anónima</strong>, cuántas personas se
              interesaron en su beneficio. No compartimos tu nombre, tu email ni ningún dato
              identificatorio con la marca por el solo hecho de que hayas obtenido un código.
            </p>
            <p className="mt-3">
              Si además comprás en el sitio de la marca, esa relación se rige por la política
              de privacidad de la marca, no por la nuestra. Ver la{' '}
              <Link href="/privacidad" className="font-semibold text-[#2a6b4a] underline">
                Política de Privacidad de Blox
              </Link>.
            </p>
          </Section>

          <Section n={6} title="Sin costo y sin condición de compra">
            <p>
              Participar del programa no tiene costo adicional ni te obliga a comprar nada. Los
              beneficios no son parte del precio de ningún plan de Blox: no forman parte de lo
              contratado y su existencia o continuidad no genera derecho a reintegro alguno.
            </p>
          </Section>

          <Section n={7} title="Limitación de responsabilidad">
            <p>
              Dentro de lo permitido por la ley, {COMPANY} no responde por daños derivados de
              la relación entre vos y la marca, incluyendo el incumplimiento del beneficio, la
              calidad del producto o servicio, o la información que la marca publique.
            </p>
            <p className="mt-3">
              Esta limitación no afecta los derechos que te correspondan como consumidor frente
              a la marca conforme a la Ley 24.240 de Defensa del Consumidor y normas
              concordantes.
            </p>
          </Section>

          <Section n={8} title="Ley aplicable">
            <p>
              Estos términos se rigen por las leyes de la República Argentina. Para cualquier
              controversia serán competentes los tribunales ordinarios de la Ciudad Autónoma de
              Buenos Aires, sin perjuicio del fuero que corresponda al consumidor por normas de
              orden público.
            </p>
          </Section>

          <Section n={9} title="Contacto">
            <p>
              Por consultas sobre el programa: <span className="font-mono">{EMAIL}</span>.
            </p>
            <p className="mt-3">
              Estos términos complementan los{' '}
              <Link href="/terminos" className="font-semibold text-[#2a6b4a] underline">
                Términos y Condiciones generales de Blox
              </Link>
              . Ante una contradicción sobre el programa Beneficios, prevalece este documento.
            </p>
          </Section>
        </div>
      </main>
    </div>
  )
}

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">{n}. {title}</h2>
      {children}
    </section>
  )
}
