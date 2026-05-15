import Link from 'next/link'
import type { Metadata } from 'next'
import { BloxLogoLink } from '@/components/blox-logo-link'

export const metadata: Metadata = {
  title: 'Términos y condiciones — Blox',
  description:
    'Términos y condiciones de uso del servicio Blox, incluyendo el Programa de Referidos y la Política de Prueba Gratuita.',
}

const LAST_UPDATED = '15 de mayo de 2026'
const CONTACT_EMAIL = 'getbloxapp@gmail.com'

type Section = {
  id: string
  title: string
  content: React.ReactNode
}

const SECTIONS: Section[] = [
  {
    id: 'general',
    title: '1. Información general',
    content: (
      <>
        <p>
          Blox ("Blox", "nosotros", "el servicio") es una plataforma de software como servicio
          (SaaS) diseñada para entrenadores personales independientes y equipos de entrenamiento en
          América Latina. El servicio se ofrece a través del sitio web{' '}
          <strong>getblox.io</strong> y sus subdominios asociados.
        </p>
        <p>
          Al registrarte, acceder o utilizar el servicio de cualquier manera, aceptás estos Términos
          y Condiciones en su totalidad. Si no estás de acuerdo con alguno de estos términos, no
          debés utilizar el servicio.
        </p>
        <p>
          Estos términos constituyen el acuerdo completo entre vos y Blox con respecto al uso del
          servicio, y reemplazan cualquier acuerdo previo sobre el mismo tema.
        </p>
      </>
    ),
  },
  {
    id: 'registro',
    title: '2. Registro y cuenta',
    content: (
      <>
        <p>
          Para acceder al servicio, debés crear una cuenta proporcionando información verídica,
          precisa y actualizada. Sos responsable de mantener la confidencialidad de tus credenciales
          de acceso y de todas las actividades que ocurran bajo tu cuenta.
        </p>
        <p>
          Blox se reserva el derecho de suspender o cancelar cuentas que proporcionen información
          falsa, que sean utilizadas de manera fraudulenta o que violen estos términos.
        </p>
        <p>
          Cada cuenta corresponde a una persona física o jurídica. No está permitido compartir
          credenciales entre múltiples usuarios sin un plan que lo contemple expresamente.
        </p>
      </>
    ),
  },
  {
    id: 'prueba',
    title: '3. Período de prueba gratuita',
    content: (
      <>
        <p>
          Al registrarte en Blox, accedés a un <strong>período de prueba gratuita de 14 días
          calendario</strong> con acceso completo al plan seleccionado, sin necesidad de ingresar
          datos de pago.
        </p>
        <p>
          Al finalizar el período de prueba, el acceso al servicio quedará suspendido
          automáticamente. Para continuar utilizando Blox, deberás contratar uno de los planes
          disponibles mediante los medios de pago habilitados (Mercado Pago, Stripe u otros que se
          incorporen en el futuro).
        </p>
        <p>
          El período de prueba gratuita es válido <strong>una sola vez por persona y por dirección
          de correo electrónico</strong>. Blox se reserva el derecho de revocar el acceso de prueba
          si detecta usos abusivos o creación de múltiples cuentas con el fin de extender el período
          gratuito.
        </p>
        <p>
          No se ofrecen extensiones del período de prueba, salvo a discreción exclusiva de Blox en
          casos excepcionales y comunicados de forma individual.
        </p>
      </>
    ),
  },
  {
    id: 'planes',
    title: '4. Planes, precios y facturación',
    content: (
      <>
        <p>
          Blox ofrece planes de suscripción con facturación mensual o anual, en dólares
          estadounidenses (USD). Los precios actuales están publicados en{' '}
          <Link href="/#precios" className="text-[#2a6b4a] hover:underline font-medium">
            getblox.io/#precios
          </Link>
          .
        </p>
        <p>
          <strong>Facturación:</strong> el cobro se realiza al inicio de cada ciclo (mensual o
          anual). En planes anuales, el importe total se cobra en un solo pago al inicio del período.
        </p>
        <p>
          <strong>Cancelación:</strong> podés cancelar tu suscripción en cualquier momento. La
          cancelación tiene efecto al finalizar el ciclo de facturación vigente; no se realizan
          reembolsos proporcionales por el tiempo no utilizado dentro de un período ya abonado.
        </p>
        <p>
          <strong>Cambio de plan:</strong> podés hacer upgrade o downgrade de plan en cualquier
          momento. Los ajustes de precio se prorratean según las políticas de la plataforma de pago
          utilizada.
        </p>
        <p>
          Blox se reserva el derecho de modificar los precios notificando a los usuarios activos con
          al menos <strong>30 días de anticipación</strong> por correo electrónico. El nuevo precio
          aplicará a partir del siguiente ciclo de facturación.
        </p>
      </>
    ),
  },
  {
    id: 'referidos',
    title: '5. Programa de Referidos',
    content: (
      <>
        <p>
          Blox ofrece un programa de referidos opcional que permite a los usuarios registrados
          obtener beneficios por invitar a otros entrenadores a utilizar el servicio.
        </p>

        <h4 className="mt-4 mb-2 text-[15px] font-semibold text-[#302f2b]">5.1 Cómo funciona</h4>
        <p>
          Cada usuario con una cuenta activa en Blox recibe un <strong>código de referido
          único</strong> disponible en la sección "Referidos" del panel de administración. Al
          compartir el enlace personalizado (<code className="rounded bg-[#f4f3ef] px-1.5 py-0.5 text-[13px]">getblox.io/?ref=CÓDIGO</code>),
          cualquier persona que se registre a través de ese enlace queda asociada como referido.
        </p>

        <h4 className="mt-4 mb-2 text-[15px] font-semibold text-[#302f2b]">5.2 Condiciones para obtener la recompensa</h4>
        <p>Para que un referido sea considerado <strong>calificado</strong>, deben cumplirse
        todas las siguientes condiciones:</p>
        <ul className="mt-2 flex flex-col gap-1.5">
          <li>El referido debe haberse registrado usando el enlace personalizado del referidor.</li>
          <li>El referido debe haber completado el período de prueba gratuita y tener un <strong>plan pago activo</strong> en Blox.</li>
          <li>El referido debe mantener ese plan pago activo durante un mínimo de <strong>30 días corridos</strong> desde la primera facturación exitosa.</li>
        </ul>
        <p className="mt-3">
          La recompensa se otorga cuando el referidor acumula <strong>3 (tres) referidos
          calificados</strong> simultáneamente. A partir de ahí, por cada 3 nuevos referidos
          calificados adicionales (6, 9, 12, etc.), se genera una nueva recompensa.
        </p>

        <h4 className="mt-4 mb-2 text-[15px] font-semibold text-[#302f2b]">5.3 Naturaleza de la recompensa</h4>
        <p>
          La recompensa consiste en <strong>un (1) mes sin cargo</strong> en el plan de suscripción
          activo del referidor al momento de aplicar el beneficio, equivalente a un ciclo completo
          de facturación en $0 (cero dólares).
        </p>
        <p>
          La recompensa <strong>no tiene valor monetario</strong>, no es canjeable por dinero en
          efectivo, no es transferible a terceros y no puede aplicarse a planes de otros usuarios.
          Se trata exclusivamente de un descuento sobre la propia suscripción del referidor.
        </p>

        <h4 className="mt-4 mb-2 text-[15px] font-semibold text-[#302f2b]">5.4 Entrega y vigencia del cupón</h4>
        <p>
          Una vez alcanzadas las condiciones descriptas en el punto 5.2, Blox generará un{' '}
          <strong>cupón de descuento</strong> que será comunicado al referidor por correo electrónico
          y/o visible en la sección "Referidos" del panel de administración.
        </p>
        <p>
          El cupón tiene una vigencia de <strong>15 días corridos</strong> desde su fecha de
          emisión. Si no es utilizado dentro de ese plazo, expirará automáticamente y no podrá
          ser reactivado. En ese caso, el referidor deberá acumular 3 nuevos referidos calificados
          para generar un nuevo cupón.
        </p>
        <p>
          <strong>No es posible acumular cupones.</strong> Solo puede existir un cupón activo a la
          vez por cuenta. El siguiente cupón se genera únicamente cuando el anterior fue utilizado o
          expiró.
        </p>
        <p>
          <strong>Período de transición:</strong> hasta que Blox integre la facturación automática
          con plataformas de pago (Mercado Pago, Stripe u otras), los cupones se aplican de forma
          manual. El usuario deberá presentar el código al equipo de Blox escribiendo a{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="text-[#2a6b4a] hover:underline font-medium">
            {CONTACT_EMAIL}
          </a>{' '}
          antes de su próximo vencimiento. Una vez integrada la facturación automática, la
          aplicación del cupón será inmediata.
        </p>

        <h4 className="mt-4 mb-2 text-[15px] font-semibold text-[#302f2b]">5.5 Conductas prohibidas y revocación</h4>
        <p>
          Blox se reserva el derecho de <strong>revocar recompensas, cancelar cuentas y excluir
          del programa</strong> a cualquier usuario que:
        </p>
        <ul className="mt-2 flex flex-col gap-1.5">
          <li>Cree cuentas falsas o use datos de terceros sin su consentimiento para generar referidos artificiales.</li>
          <li>Se refiera a sí mismo bajo distintos correos electrónicos o identidades.</li>
          <li>Coordine con otros usuarios la creación de referidos recíprocos con el único propósito de obtener recompensas.</li>
          <li>Utilice cualquier método automatizado o fraudulento para inflar el conteo de referidos.</li>
        </ul>
        <p className="mt-3">
          Blox puede modificar, suspender o discontinuar el programa de referidos en cualquier
          momento, notificando a los usuarios afectados con al menos <strong>30 días de
          anticipación</strong> por correo electrónico. Los cupones ya generados y vigentes al
          momento de la discontinuación serán respetados.
        </p>
      </>
    ),
  },
  {
    id: 'uso-aceptable',
    title: '6. Uso aceptable del servicio',
    content: (
      <>
        <p>El servicio está destinado exclusivamente a profesionales del entrenamiento físico para
        la gestión de sus clientes, rutinas y cobros. Queda prohibido:</p>
        <ul className="mt-2 flex flex-col gap-1.5">
          <li>Usar el servicio para actividades ilegales o que violen derechos de terceros.</li>
          <li>Intentar acceder a datos de otros usuarios sin autorización.</li>
          <li>Realizar ingeniería inversa, descompilar o intentar extraer el código fuente del servicio.</li>
          <li>Usar el servicio para enviar comunicaciones no solicitadas (spam) a los clientes del entrenador o a terceros.</li>
          <li>Sobrecargar intencionalmente la infraestructura del servicio.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'datos',
    title: '7. Datos personales y privacidad',
    content: (
      <>
        <p>
          Blox recopila y procesa datos personales de acuerdo con las leyes de protección de datos
          aplicables en la República Argentina (Ley 25.326 y normativa complementaria) y demás
          legislación relevante en los países de operación.
        </p>
        <p>
          Al registrarte, aceptás que Blox procese tu información de contacto y datos de uso del
          servicio para la prestación del mismo, la comunicación de novedades y el cumplimiento de
          obligaciones legales.
        </p>
        <p>
          Los datos de los clientes que el entrenador registre en Blox (nombre, email, métricas de
          entrenamiento, etc.) son de propiedad del entrenador. Blox actúa como encargado del
          tratamiento y no los usa con ningún otro fin.
        </p>
        <p>
          Para ejercer derechos de acceso, rectificación, supresión u oposición sobre tus datos,
          escribí a{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="text-[#2a6b4a] hover:underline font-medium">
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </>
    ),
  },
  {
    id: 'propiedad',
    title: '8. Propiedad intelectual',
    content: (
      <>
        <p>
          Todo el contenido del servicio (diseño, código, textos, marcas, logotipos) es propiedad
          de Blox o sus licenciantes y está protegido por la legislación de propiedad intelectual
          aplicable.
        </p>
        <p>
          Se te otorga una licencia limitada, no exclusiva, intransferible y revocable para usar el
          servicio según estos términos. Esta licencia no incluye el derecho a sublicenciar,
          modificar, copiar, distribuir ni crear obras derivadas del servicio.
        </p>
        <p>
          El contenido que vos cargás al servicio (datos de clientes, rutinas, ejercicios
          personalizados) sigue siendo de tu propiedad. Al cargarlo, nos otorgás una licencia para
          almacenarlo y procesarlo con el único fin de prestarte el servicio.
        </p>
      </>
    ),
  },
  {
    id: 'responsabilidad',
    title: '9. Limitación de responsabilidad',
    content: (
      <>
        <p>
          El servicio se provee <strong>"tal cual es"</strong> y <strong>"según disponibilidad"</strong>.
          Blox no garantiza que el servicio será ininterrumpido, libre de errores o que cumplirá
          expectativas específicas de resultados.
        </p>
        <p>
          En ningún caso Blox será responsable por daños indirectos, incidentales, especiales o
          consecuentes derivados del uso o la imposibilidad de uso del servicio, incluso si fue
          advertido de la posibilidad de dichos daños.
        </p>
        <p>
          La responsabilidad máxima de Blox ante vos, por cualquier causa, no excederá el monto
          abonado por el servicio durante los 3 meses anteriores al evento que originó el reclamo.
        </p>
      </>
    ),
  },
  {
    id: 'modificaciones',
    title: '10. Modificaciones a estos términos',
    content: (
      <>
        <p>
          Blox puede modificar estos Términos y Condiciones en cualquier momento. Los cambios
          serán notificados por correo electrónico y/o mediante un aviso visible en el servicio con
          al menos <strong>15 días de anticipación</strong> a su entrada en vigor.
        </p>
        <p>
          El uso continuado del servicio luego de la entrada en vigor de los cambios implica la
          aceptación de los nuevos términos. Si no estás de acuerdo con las modificaciones, podés
          cancelar tu suscripción antes de que entren en vigor.
        </p>
      </>
    ),
  },
  {
    id: 'jurisdiccion',
    title: '11. Ley aplicable y jurisdicción',
    content: (
      <>
        <p>
          Estos Términos y Condiciones se rigen por las leyes de la <strong>República
          Argentina</strong>. Cualquier controversia derivada de estos términos o del uso del
          servicio será sometida a la jurisdicción de los tribunales ordinarios de la{' '}
          <strong>Ciudad Autónoma de Buenos Aires</strong>, con renuncia expresa a cualquier otro
          fuero que pudiera corresponder.
        </p>
        <p>
          Para usuarios domiciliados en otros países de América Latina, las disposiciones
          imperativas de protección al consumidor de su legislación local podrán aplicarse en la
          medida en que sean incompatibles con esta cláusula.
        </p>
      </>
    ),
  },
  {
    id: 'contacto',
    title: '12. Contacto',
    content: (
      <>
        <p>
          Para consultas sobre estos términos, el programa de referidos o cualquier aspecto del
          servicio, escribinos a:
        </p>
        <p>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="text-[#2a6b4a] font-semibold hover:underline"
          >
            {CONTACT_EMAIL}
          </a>
        </p>
        <p>
          Intentamos responder todas las consultas dentro de las 48 horas hábiles.
        </p>
      </>
    ),
  },
]

export default function TerminosPage() {
  return (
    <div className="min-h-screen bg-[#fafaf8]">
      {/* Nav mínimo */}
      <header className="sticky top-0 z-40 border-b border-[#edece7] bg-[#fafaf8]/90 px-6 py-4 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between">
          <BloxLogoLink href="/" widthPx={72} priority={false} />
          <Link
            href="/"
            className="text-[13px] font-medium text-[#6b7280] hover:text-[#302f2b] transition-colors"
          >
            ← Volver al inicio
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[860px] px-6 py-16">
        {/* Encabezado */}
        <div className="mb-12 border-b border-[#edece7] pb-10">
          <p className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-[#2a6b4a]">
            Documento legal
          </p>
          <h1 className="text-[36px] font-semibold leading-[1.15] text-[#302f2b] sm:text-[44px]">
            Términos y condiciones
          </h1>
          <p className="mt-4 text-[15px] text-[#6b7280]">
            Última actualización: {LAST_UPDATED}
          </p>
          <p className="mt-2 max-w-[600px] text-[15px] leading-relaxed text-[#6b7280]">
            Este documento regula el uso del servicio Blox. Tomátelo cinco minutos — está escrito
            para que se entienda, sin letra chica innecesaria.
          </p>
        </div>

        {/* Índice de secciones */}
        <nav className="mb-12 rounded-2xl border border-[#edece7] bg-white p-6" aria-label="Índice">
          <p className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-[#9ca3af]">
            Contenido
          </p>
          <ol className="flex flex-col gap-1.5">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="text-[14px] text-[#6b7280] hover:text-[#2a6b4a] transition-colors"
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {/* Secciones */}
        <div className="flex flex-col gap-12">
          {SECTIONS.map((s) => (
            <section
              key={s.id}
              id={s.id}
              className="scroll-mt-28"
            >
              <h2 className="mb-4 text-[20px] font-semibold text-[#302f2b]">{s.title}</h2>
              <div className="flex flex-col gap-3 text-[15px] leading-relaxed text-[#4b5563] [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:flex-col [&_ul]:gap-1.5 [&_strong]:text-[#302f2b] [&_strong]:font-semibold">
                {s.content}
              </div>
              {/* Destacado especial para la sección de referidos */}
              {s.id === 'referidos' && (
                <div className="mt-6 rounded-xl border border-[#2a6b4a]/20 bg-[#f0fdf4] p-5">
                  <p className="text-[13px] font-semibold text-[#2a6b4a]">Resumen del Programa de Referidos</p>
                  <ul className="mt-2 flex flex-col gap-1 text-[13px] text-[#374151]">
                    <li>✓ Compartís tu link — alguien se registra con él</li>
                    <li>✓ Cuando 3 de tus referidos tienen plan pago activo por 30+ días, generás un cupón</li>
                    <li>✓ El cupón = 1 mes sin cargo en tu propio plan</li>
                    <li>✓ Tenés 15 días para usarlo antes de que expire</li>
                    <li>✓ No acumulable · No canjeable por dinero · No transferible</li>
                    <li>✓ Por ahora se aplica manualmente escribiendo a {CONTACT_EMAIL}</li>
                  </ul>
                </div>
              )}
            </section>
          ))}
        </div>

        {/* Footer de la página */}
        <div className="mt-16 border-t border-[#edece7] pt-8 text-center">
          <p className="text-[13px] text-[#9ca3af]">
            © 2026 Blox · Todos los derechos reservados
          </p>
          <p className="mt-1 text-[13px] text-[#9ca3af]">
            Consultas:{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-[#2a6b4a] hover:underline">
              {CONTACT_EMAIL}
            </a>
          </p>
        </div>
      </main>
    </div>
  )
}
