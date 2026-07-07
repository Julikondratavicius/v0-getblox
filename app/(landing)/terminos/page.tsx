import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Términos y Condiciones | Blox',
  description:
    'Leé los Términos y Condiciones de uso de Blox y Blox Athletes — la plataforma para entrenadores personales y atletas en LATAM.',
  alternates: { canonical: 'https://www.getblox.io/terminos' },
  robots: { index: false, follow: false },
}

const LAST_UPDATE = '31 de mayo de 2026'
const COMPANY = 'Blox Technologies S.R.L.'
const EMAIL = 'legal@getblox.io'
const DOMAIN = 'getblox.io'

export default function TerminosPage() {
  return (
    <div className="min-h-screen bg-[#fafaf8]">
      {/* Header */}
      <header className="border-b border-[#edece7] bg-white">
        <div className="mx-auto flex max-w-[860px] items-center justify-between px-6 py-5">
          <Link href="/" className="text-[18px] font-black tracking-tight text-[#302f2b]">
            Blox
          </Link>
          <span className="text-[13px] text-[#726f6b]">Términos y Condiciones</span>
        </div>
      </header>

      {/* Body */}
      <main className="mx-auto max-w-[860px] px-6 py-12 pb-24">
        {/* Title */}
        <div className="mb-10">
          <h1 className="mb-3 text-[32px] font-bold leading-tight text-[#302f2b]">
            Términos y Condiciones de Uso
          </h1>
          <p className="text-[14px] text-[#726f6b]">
            Última actualización: <strong>{LAST_UPDATE}</strong>
          </p>
        </div>

        {/* Intro callout */}
        <div className="mb-10 rounded-xl border border-[#d4edda] bg-[#f0faf4] p-5">
          <p className="text-[14px] leading-[1.7] text-[#2a6b4a]">
            <strong>Importante:</strong> Estos Términos regulan el uso de la plataforma Blox
            (entrenadores) y Blox Athletes (atletas), operadas bajo el dominio{' '}
            <span className="font-mono">{DOMAIN}</span>. Al crear una cuenta o usar cualquiera
            de nuestros servicios, aceptás estos Términos en su totalidad. Si no estás de
            acuerdo, no uses la plataforma.
          </p>
        </div>

        <div className="space-y-10 text-[15px] leading-[1.8] text-[#302f2b]">

          {/* 1 */}
          <section>
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">1. Partes del contrato</h2>
            <p>
              Estos Términos constituyen un contrato vinculante entre <strong>{COMPANY}</strong>{' '}
              (en adelante "Blox", "nosotros" o "la empresa") y la persona física o jurídica
              que accede o usa los servicios (en adelante "vos", "el usuario", "el Coach" o
              "el Atleta", según corresponda).
            </p>
            <p className="mt-3">
              Blox opera dos servicios distintos bajo el mismo dominio:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-6">
              <li>
                <strong>Blox (para Coaches):</strong> herramienta de gestión de clientes,
                rutinas y cobros para entrenadores personales.
              </li>
              <li>
                <strong>Blox Athletes:</strong> plataforma de identidad deportiva para atletas
                de CrossFit, Hyrox y disciplinas afines en LATAM.
              </li>
            </ul>
          </section>

          {/* 2 */}
          <section>
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">2. Registro y cuenta</h2>
            <p>
              Para usar Blox debés crear una cuenta con información verídica, completa y
              actualizada. Sos responsable de mantener la confidencialidad de tus credenciales
              de acceso y de todas las actividades que ocurran bajo tu cuenta.
            </p>
            <p className="mt-3">
              Tenés que tener al menos <strong>18 años</strong> para registrarte. Si actuás en
              nombre de una empresa, declarás que tenés autoridad para vincular a esa empresa
              con estos Términos.
            </p>
            <p className="mt-3">
              Debés notificarnos inmediatamente ante cualquier uso no autorizado de tu cuenta
              a través de <a href={`mailto:${EMAIL}`} className="text-[#2a6b4a] underline">{EMAIL}</a>.
            </p>
          </section>

          {/* 3 */}
          <section>
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">3. Descripción del servicio</h2>
            <h3 className="mb-2 text-[16px] font-semibold">3.1. Blox para Coaches</h3>
            <p>
              Blox provee herramientas para que los entrenadores personales gestionen clientes,
              diseñen rutinas de entrenamiento, registren sesiones, envíen contenido a sus
              alumnos y administren cobros. Blox actúa como <strong>procesador</strong> de los
              datos que el Coach carga sobre sus clientes — el Coach es el responsable del
              tratamiento de esos datos ante sus alumnos.
            </p>

            <h3 className="mb-2 mt-4 text-[16px] font-semibold">3.2. Blox Athletes</h3>
            <p>
              Blox Athletes provee un perfil deportivo público con URL propia, donde los
              atletas pueden mostrar sus disciplinas, marcas personales y resultados competitivos.
              El perfil es voluntariamente público: el atleta decide qué información publicar.
            </p>

            <h3 className="mb-2 mt-4 text-[16px] font-semibold">3.3. Naturaleza del servicio</h3>
            <p>
              Blox es una herramienta de gestión y comunicación. <strong>No es</strong> un
              servicio médico, de salud, ni reemplaza la evaluación profesional de un médico o
              kinesiólogo. La información de salud ingresada (lesiones, presión arterial, etc.)
              es de uso interno entre el Coach y su cliente, y Blox no la interpreta ni valida
              médicamente.
            </p>
          </section>

          {/* 4 */}
          <section>
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">4. Uso aceptable</h2>
            <p>Al usar Blox, te comprometés a <strong>no</strong>:</p>
            <ul className="mt-2 list-disc space-y-1 pl-6">
              <li>Cargar información falsa, engañosa o que suplante la identidad de terceros.</li>
              <li>Usar el servicio para actividades ilegales, fraudulentas o que violen derechos de terceros.</li>
              <li>Intentar acceder a cuentas, sistemas o datos que no te corresponden.</li>
              <li>Realizar ingeniería inversa, descompilar o intentar extraer el código fuente.</li>
              <li>Usar herramientas automáticas (bots, scrapers) para acceder al servicio.</li>
              <li>Compartir credenciales de acceso con terceros.</li>
              <li>Cargar datos de salud de menores de 18 años sin el consentimiento de sus tutores legales.</li>
              <li>Enviar comunicaciones no solicitadas (spam) a través de la plataforma.</li>
            </ul>
          </section>

          {/* 5 */}
          <section>
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">5. Responsabilidades del Coach como tratante de datos</h2>
            <p>
              El Coach que usa Blox para gestionar clientes asume el rol de <strong>responsable
              del tratamiento</strong> de los datos personales de esos clientes. En consecuencia:
            </p>
            <ul className="mt-2 list-disc space-y-2 pl-6">
              <li>
                Debés obtener el consentimiento expreso de tus clientes antes de cargar sus
                datos en Blox, especialmente los datos de salud (considerados datos sensibles
                en toda la región LATAM).
              </li>
              <li>
                Debés informar a tus clientes que sus datos serán alojados en Blox e indicarles
                la Política de Privacidad de la plataforma.
              </li>
              <li>
                Sos responsable de la exactitud, pertinencia y licitud de los datos que cargás.
              </li>
              <li>
                Debés atender los derechos de acceso, rectificación, cancelación y oposición
                (ARCO) que tus clientes ejerzan sobre sus datos.
              </li>
            </ul>
            <p className="mt-3">
              Blox suscribirá, a pedido del Coach, un Acuerdo de Procesamiento de Datos (DPA)
              conforme a la normativa aplicable. Solicitalo en{' '}
              <a href={`mailto:${EMAIL}`} className="text-[#2a6b4a] underline">{EMAIL}</a>.
            </p>
          </section>

          {/* 6 */}
          <section>
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">6. Planes, precios y facturación</h2>
            <p>
              Blox ofrece planes de suscripción mensual. Los precios vigentes se publican en{' '}
              <a href={`https://www.${DOMAIN}/precios`} className="text-[#2a6b4a] underline">
                www.{DOMAIN}/precios
              </a>. Blox Athletes es gratuito para atletas.
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-6">
              <li>
                <strong>Facturación:</strong> los cobros se realizan mensualmente, al inicio de
                cada período, mediante el método de pago registrado.
              </li>
              <li>
                <strong>Precios:</strong> Blox se reserva el derecho de modificar precios con
                un preaviso de <strong>30 días corridos</strong>. Los usuarios con plan activo
                mantienen su tarifa vigente hasta el próximo ciclo de renovación.
              </li>
              <li>
                <strong>Cancelación:</strong> podés cancelar tu suscripción en cualquier momento
                desde tu panel. El servicio continúa activo hasta el fin del período ya pagado.
                No hay reembolsos por fracción de período.
              </li>
              <li>
                <strong>Impagos:</strong> ante un pago fallido, Blox puede suspender el acceso
                a las funcionalidades premium hasta regularizar el pago.
              </li>
            </ul>
          </section>

          {/* 7 */}
          <section>
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">7. Propiedad intelectual</h2>
            <p>
              Todo el contenido de Blox — código, diseño, marca, textos, íconos y funcionalidades —
              es propiedad exclusiva de {COMPANY} o sus licenciantes, y está protegido por las
              leyes de propiedad intelectual aplicables.
            </p>
            <p className="mt-3">
              Te otorgamos una licencia <strong>limitada, no exclusiva, intransferible y
              revocable</strong> para usar el servicio exclusivamente para los fines previstos
              en estos Términos.
            </p>
            <p className="mt-3">
              El contenido que vos cargás (rutinas, datos de clientes, imágenes de perfil, marcas
              deportivas) sigue siendo de tu propiedad. Nos otorgás una licencia no exclusiva para
              almacenarlo y procesarlo únicamente con el fin de prestar el servicio.
            </p>
          </section>

          {/* 8 */}
          <section>
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">8. Disponibilidad y mantenimiento</h2>
            <p>
              Nos esforzamos por mantener el servicio disponible las 24 horas. Sin embargo, no
              garantizamos disponibilidad ininterrumpida. Podemos realizar tareas de mantenimiento
              con o sin aviso previo. No somos responsables por interrupciones debidas a causas
              ajenas a nuestro control (fuerza mayor, fallas de proveedores de infraestructura,
              ataques, etc.).
            </p>
          </section>

          {/* 9 */}
          <section>
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">9. Limitación de responsabilidad</h2>
            <p>
              En la máxima medida permitida por la ley aplicable:
            </p>
            <ul className="mt-2 list-disc space-y-2 pl-6">
              <li>
                Blox no es responsable por daños indirectos, incidentales, especiales, consecuentes
                o punitivos (incluyendo pérdida de ingresos, datos o clientes) derivados del uso
                o imposibilidad de uso del servicio.
              </li>
              <li>
                La responsabilidad total de Blox ante vos, por cualquier causa, no excederá el
                monto que hayas pagado en los <strong>3 meses anteriores</strong> al evento que
                generó el reclamo.
              </li>
              <li>
                Blox no se responsabiliza por las decisiones de entrenamiento, salud o dietéticas
                que el Coach o el Atleta tomen basándose en información registrada en la plataforma.
              </li>
            </ul>
          </section>

          {/* 10 */}
          <section>
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">10. Suspensión y terminación</h2>
            <p>
              Blox puede suspender o terminar tu acceso, con o sin previo aviso, si:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-6">
              <li>Incumplís estos Términos.</li>
              <li>No abonás los cargos correspondientes.</li>
              <li>Tu uso causa daño a otros usuarios, a Blox o a terceros.</li>
              <li>Así lo requiere una autoridad competente.</li>
            </ul>
            <p className="mt-3">
              Ante la terminación de tu cuenta, tus datos permanecerán disponibles para descarga
              durante <strong>30 días</strong>. Pasado ese plazo, serán eliminados de forma
              permanente, salvo que la ley exija conservarlos por más tiempo.
            </p>
          </section>

          {/* 11 */}
          <section>
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">11. Modificaciones a los Términos</h2>
            <p>
              Podemos modificar estos Términos en cualquier momento. Los cambios sustanciales
              serán notificados por email con al menos <strong>15 días de anticipación</strong>.
              El uso continuado del servicio luego de la fecha de vigencia implica la aceptación
              de los nuevos Términos.
            </p>
          </section>

          {/* 12 */}
          <section>
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">12. Ley aplicable y jurisdicción</h2>
            <p>
              Estos Términos se rigen por las leyes de la <strong>República Argentina</strong>.
              Para la resolución de controversias, las partes se someten a la jurisdicción
              de los tribunales ordinarios de la Ciudad Autónoma de Buenos Aires, renunciando
              a cualquier otro fuero que pudiera corresponder.
            </p>
            <p className="mt-3">
              Para usuarios de México, Colombia y Chile, Blox reconoce los derechos reconocidos
              por las leyes de protección de datos de sus respectivos países (LFPDPPP, Ley 1581
              y Ley 19.628/21.719), sin perjuicio de la jurisdicción pactada.
            </p>
          </section>

          {/* 13 */}
          <section>
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">13. Contacto</h2>
            <p>
              Para consultas sobre estos Términos o cualquier aspecto legal:
            </p>
            <div className="mt-3 rounded-xl border border-[#edece7] bg-white p-4 text-[14px]">
              <p><strong>{COMPANY}</strong></p>
              <p>Ciudad Autónoma de Buenos Aires, Argentina</p>
              <p>
                Email:{' '}
                <a href={`mailto:${EMAIL}`} className="text-[#2a6b4a] underline">{EMAIL}</a>
              </p>
              <p>Web: <a href={`https://www.${DOMAIN}`} className="text-[#2a6b4a] underline">www.{DOMAIN}</a></p>
            </div>
          </section>

        </div>

        {/* Footer nav */}
        <div className="mt-14 flex flex-wrap items-center gap-6 border-t border-[#edece7] pt-8 text-[13px] text-[#726f6b]">
          <Link href="/" className="hover:text-[#302f2b]">← Volver al inicio</Link>
          <Link href="/privacidad" className="hover:text-[#302f2b]">Política de Privacidad</Link>
          <span>© {new Date().getFullYear()} Blox Technologies S.R.L.</span>
        </div>
      </main>
    </div>
  )
}
