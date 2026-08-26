import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Política de Privacidad | Blox',
  description:
    'Conocé cómo Blox recopila, usa y protege tus datos personales. Cumplimiento con Ley 25.326 (AR), LFPDPPP (MX), Ley 1581 (CO), Ley 19.628/21.719 (CL) y GDPR.',
  alternates: { canonical: 'https://www.getblox.io/privacidad' },
  robots: { index: false, follow: false },
}

const LAST_UPDATE = '31 de mayo de 2026'
const COMPANY = 'Blox Technologies S.R.L.'
const EMAIL_PRIVACY = 'privacidad@getblox.io'
const EMAIL_LEGAL = 'legal@getblox.io'
const DOMAIN = 'getblox.io'

export default function PrivacidadPage() {
  return (
    <div className="min-h-screen bg-[#fafaf8]">
      {/* Header */}
      <header className="border-b border-[#edece7] bg-white">
        <div className="mx-auto flex max-w-[860px] items-center justify-between px-6 py-5">
          <Link href="/" className="text-[18px] font-black tracking-tight text-[#302f2b]">
            Blox
          </Link>
          <span className="text-[13px] text-[#726f6b]">Política de Privacidad</span>
        </div>
      </header>

      {/* Body */}
      <main className="mx-auto max-w-[860px] px-6 py-12 pb-24">
        {/* Title */}
        <div className="mb-10">
          <h1 className="mb-3 text-[32px] font-bold leading-tight text-[#302f2b]">
            Política de Privacidad
          </h1>
          <p className="text-[14px] text-[#726f6b]">
            Última actualización: <strong>{LAST_UPDATE}</strong>
          </p>
        </div>

        {/* Marco legal */}
        <div className="mb-10 rounded-xl border border-[#dde8ff] bg-[#f0f4ff] p-5">
          <p className="mb-2 text-[13px] font-semibold text-[#2a4a8b]">Marco normativo aplicable</p>
          <div className="flex flex-wrap gap-2">
            {[
              '🇦🇷 Ley 25.326 — Argentina',
              '🇲🇽 LFPDPPP — México',
              '🇨🇴 Ley 1581 — Colombia',
              '🇨🇱 Ley 19.628 / 21.719 — Chile',
              '🌐 GDPR — Unión Europea',
            ].map((law) => (
              <span
                key={law}
                className="rounded-full border border-[#c3d0f0] bg-white px-3 py-1 text-[12px] font-medium text-[#2a4a8b]"
              >
                {law}
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-10 text-[15px] leading-[1.8] text-[#302f2b]">

          {/* Índice */}
          <section>
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">Índice</h2>
            <ol className="list-decimal space-y-1 pl-6 text-[14px] text-[#2a6b4a]">
              {[
                'Quiénes somos y cómo contactarnos',
                'Qué datos recopilamos',
                'Para qué usamos tus datos',
                'Base legal del tratamiento',
                'Datos sensibles (salud)',
                'Con quién compartimos tus datos',
                'Transferencias internacionales',
                'Por cuánto tiempo conservamos tus datos',
                'Tus derechos (ARCO)',
                'Cookies y tecnologías similares',
                'Seguridad',
                'Menores de edad',
                'Links a terceros',
                'Cambios a esta política',
              ].map((item, i) => (
                <li key={i}><a href={`#s${i + 1}`} className="hover:underline">{item}</a></li>
              ))}
            </ol>
          </section>

          {/* 1 */}
          <section id="s1">
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">1. Quiénes somos y cómo contactarnos</h2>
            <p>
              <strong>{COMPANY}</strong> ("Blox", "nosotros") es el responsable del tratamiento
              de los datos personales recopilados a través de{' '}
              <span className="font-mono">{DOMAIN}</span>,{' '}
              <span className="font-mono">coach.{DOMAIN}</span> y{' '}
              <span className="font-mono">athletes.{DOMAIN}</span>.
            </p>
            <div className="mt-4 rounded-xl border border-[#edece7] bg-white p-4 text-[14px]">
              <p><strong>Responsable del tratamiento:</strong> {COMPANY}</p>
              <p><strong>Domicilio:</strong> Ciudad Autónoma de Buenos Aires, Argentina</p>
              <p>
                <strong>Consultas de privacidad:</strong>{' '}
                <a href={`mailto:${EMAIL_PRIVACY}`} className="text-[#2a6b4a] underline">{EMAIL_PRIVACY}</a>
              </p>
              <p>
                <strong>Asuntos legales:</strong>{' '}
                <a href={`mailto:${EMAIL_LEGAL}`} className="text-[#2a6b4a] underline">{EMAIL_LEGAL}</a>
              </p>
            </div>
          </section>

          {/* 2 */}
          <section id="s2">
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">2. Qué datos recopilamos</h2>
            <p>Recopilamos distintos tipos de datos según el rol:</p>

            <h3 className="mb-2 mt-5 text-[16px] font-semibold">2.1. Coaches (entrenadores personales)</h3>
            <ul className="list-disc space-y-1 pl-6">
              <li>Datos de registro: nombre completo, dirección de email, avatar.</li>
              <li>Datos de perfil profesional: especialidades, años de experiencia.</li>
              <li>Datos de pago: plan contratado, historial de facturación (los datos de tarjeta los procesa el proveedor de pagos, no Blox directamente).</li>
              <li>Datos de uso: sesiones iniciadas, rutinas creadas, clientes gestionados.</li>
            </ul>

            <h3 className="mb-2 mt-5 text-[16px] font-semibold">2.2. Clientes de Coaches (alumnos)</h3>
            <p className="mb-2 text-[14px] text-[#726f6b]">
              Estos datos los carga el Coach. El Coach es el responsable ante sus alumnos;
              Blox actúa como encargado del tratamiento.
            </p>
            <ul className="list-disc space-y-1 pl-6">
              <li>Identificación: nombre, email, número de WhatsApp.</li>
              <li>Datos de entrenamiento: rutinas asignadas, registros de sesiones, RPE, cargas, tiempo, comentarios.</li>
              <li>
                <strong className="text-[#c0392b]">Datos de salud (sensibles):</strong> lesiones preexistentes, nivel de presión arterial, estudios médicos adjuntos, notas clínicas del Coach.
              </li>
              <li>Datos de ciclo menstrual (cuando el Coach activa el seguimiento hormonal para programación de cargas).</li>
              <li>Historial de pagos al Coach.</li>
            </ul>

            <h3 className="mb-2 mt-5 text-[16px] font-semibold">2.3. Atletas (Blox Athletes)</h3>
            <ul className="list-disc space-y-1 pl-6">
              <li>Datos de registro via Google OAuth: nombre, email, foto de perfil.</li>
              <li>Datos de perfil deportivo: nombre de usuario (URL pública), disciplina, ubicación.</li>
              <li>Marcas personales y resultados competitivos (cuando el atleta los carga voluntariamente).</li>
            </ul>

            <h3 className="mb-2 mt-5 text-[16px] font-semibold">2.4. Datos técnicos (todos los usuarios)</h3>
            <ul className="list-disc space-y-1 pl-6">
              <li>Dirección IP, tipo de dispositivo y navegador.</li>
              <li>Páginas visitadas, acciones realizadas y tiempos de sesión.</li>
              <li>Cookies y tokens de sesión (ver sección 10).</li>
            </ul>

            <h3 className="mb-2 mt-5 text-[16px] font-semibold">2.5. Registros comerciales históricos</h3>
            <ul className="list-disc space-y-1 pl-6">
              <li>Email y código de referido de campañas anteriores (si aplica).</li>
            </ul>
          </section>

          {/* 3 */}
          <section id="s3">
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">3. Para qué usamos tus datos</h2>
            <div className="overflow-hidden rounded-xl border border-[#edece7]">
              <table className="w-full text-[14px]">
                <thead>
                  <tr className="bg-[#f5f4f1]">
                    <th className="px-4 py-3 text-left font-semibold">Finalidad</th>
                    <th className="px-4 py-3 text-left font-semibold">Descripción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edece7]">
                  {[
                    ['Prestar el servicio', 'Crear y gestionar tu cuenta, procesar sesiones de entrenamiento, mostrar rutinas, enviar notificaciones del servicio.'],
                    ['Facturación', 'Procesar pagos, emitir comprobantes, gestionar suscripciones.'],
                    ['Soporte', 'Responder consultas, resolver incidencias técnicas.'],
                    ['Mejora del producto', 'Analizar patrones de uso agregados (sin identificar individuos) para mejorar funcionalidades.'],
                    ['Comunicaciones de marketing', 'Enviarte novedades del producto, solo si aceptaste recibirlas. Podés darte de baja en cualquier momento.'],
                    ['Seguridad', 'Detectar y prevenir fraude, abusos y accesos no autorizados.'],
                    ['Cumplimiento legal', 'Atender requerimientos de autoridades judiciales o administrativas competentes.'],
                    ['Perfil público Athletes', 'Mostrar tu perfil deportivo en athletes.getblox.io/tu-username a cualquier visitante.'],
                  ].map(([fin, desc]) => (
                    <tr key={fin}>
                      <td className="px-4 py-3 font-medium align-top">{fin}</td>
                      <td className="px-4 py-3 text-[#5a5a56] align-top">{desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 4 */}
          <section id="s4">
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">4. Base legal del tratamiento</h2>
            <ul className="list-disc space-y-2 pl-6">
              <li><strong>Ejecución del contrato:</strong> el tratamiento necesario para prestarte el servicio que contrataste.</li>
              <li><strong>Consentimiento:</strong> para datos sensibles (salud), comunicaciones de marketing y perfiles públicos de atletas.</li>
              <li><strong>Interés legítimo:</strong> seguridad del servicio, prevención de fraude, mejoras del producto (siempre que no prevalezcan tus derechos).</li>
              <li><strong>Obligación legal:</strong> cuando la ley nos exige conservar o proporcionar información a autoridades.</li>
            </ul>
          </section>

          {/* 5 */}
          <section id="s5">
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">5. Datos sensibles (salud)</h2>
            <div className="rounded-xl border border-[#fde8e8] bg-[#fff5f5] p-5">
              <p className="mb-3 font-semibold text-[#c0392b]">⚠️ Tratamiento especial</p>
              <p>
                Los datos de salud (lesiones, presión arterial, ciclo menstrual, estudios médicos
                y cualquier información que revele condiciones físicas) son considerados{' '}
                <strong>datos sensibles</strong> bajo toda la normativa LATAM aplicable
                (Art. 2 Ley 25.326 AR; Art. 3 LFPDPPP MX; Art. 5 Ley 1581 CO; Art. 2 Ley 19.628 CL)
                y datos de categoría especial bajo el GDPR.
              </p>
              <ul className="mt-3 list-disc space-y-1 pl-6">
                <li>Solo el Coach que registró al cliente accede a sus datos de salud.</li>
                <li>Blox no cede, vende ni comparte datos de salud con terceros bajo ninguna circunstancia.</li>
                <li>El Coach es responsable de obtener el consentimiento expreso y escrito de su cliente antes de cargar datos de salud.</li>
                <li>Los datos de salud están cifrados en reposo y en tránsito.</li>
                <li>El cliente puede solicitar la eliminación de sus datos de salud en cualquier momento (ver sección 9).</li>
              </ul>
            </div>
          </section>

          {/* 6 */}
          <section id="s6">
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">6. Con quién compartimos tus datos</h2>
            <p>
              Blox no vende ni comercializa datos personales. Solo los compartimos con los
              siguientes proveedores de servicios, en la medida necesaria para operar la plataforma:
            </p>
            <div className="mt-4 overflow-hidden rounded-xl border border-[#edece7]">
              <table className="w-full text-[14px]">
                <thead>
                  <tr className="bg-[#f5f4f1]">
                    <th className="px-4 py-3 text-left font-semibold">Proveedor</th>
                    <th className="px-4 py-3 text-left font-semibold">Propósito</th>
                    <th className="px-4 py-3 text-left font-semibold">País</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edece7]">
                  {[
                    ['Supabase', 'Base de datos, autenticación y almacenamiento de archivos', 'EE.UU. (AWS us-east-1)'],
                    ['Vercel', 'Hosting de la aplicación web', 'EE.UU.'],
                    ['Google (OAuth)', 'Autenticación con Google (solo si usás ese método)', 'EE.UU.'],
                    ['Resend', 'Envío de emails transaccionales (bienvenida, notificaciones)', 'EE.UU.'],
                    ['Stripe / Mercado Pago', 'Procesamiento de pagos (próximamente)', 'EE.UU. / Argentina'],
                  ].map(([prov, prop, pais]) => (
                    <tr key={prov}>
                      <td className="px-4 py-3 font-medium align-top">{prov}</td>
                      <td className="px-4 py-3 text-[#5a5a56] align-top">{prop}</td>
                      <td className="px-4 py-3 text-[#5a5a56] align-top whitespace-nowrap">{pais}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4">
              Todos los proveedores están sujetos a acuerdos de confidencialidad y solo pueden
              tratar los datos para los fines indicados. Podés consultar sus políticas de
              privacidad individuales en sus respectivos sitios.
            </p>
            <p className="mt-3">
              Podemos revelar datos cuando lo exija una orden judicial o autoridad competente
              (AAIP en Argentina, INAI en México, SIC en Colombia, Consejo para la
              Transparencia en Chile).
            </p>
          </section>

          {/* 7 */}
          <section id="s7">
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">7. Transferencias internacionales de datos</h2>
            <p>
              Dado que nuestros proveedores de infraestructura operan principalmente en
              Estados Unidos, tus datos pueden ser transferidos a ese país. EE.UU. no cuenta
              con una declaración de adecuación de la Unión Europea, pero aplicamos las
              siguientes salvaguardas:
            </p>
            <ul className="mt-3 list-disc space-y-1 pl-6">
              <li>
                <strong>Supabase y Vercel:</strong> cuentan con certificaciones SOC 2 Tipo II
                y cláusulas contractuales estándar (SCCs) conforme al GDPR.
              </li>
              <li>
                <strong>Cifrado:</strong> todos los datos viajan por HTTPS (TLS 1.2+) y se
                almacenan cifrados en reposo (AES-256).
              </li>
              <li>
                Para usuarios de Argentina: conforme al Art. 12 de la Ley 25.326, la
                Dirección Nacional de Protección de Datos Personales ha reconocido la
                posibilidad de transferencias con garantías adecuadas contractuales.
              </li>
            </ul>
          </section>

          {/* 8 */}
          <section id="s8">
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">8. Por cuánto tiempo conservamos tus datos</h2>
            <div className="overflow-hidden rounded-xl border border-[#edece7]">
              <table className="w-full text-[14px]">
                <thead>
                  <tr className="bg-[#f5f4f1]">
                    <th className="px-4 py-3 text-left font-semibold">Tipo de dato</th>
                    <th className="px-4 py-3 text-left font-semibold">Plazo de retención</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edece7]">
                  {[
                    ['Datos de cuenta activa', 'Mientras la cuenta esté activa'],
                    ['Datos de cuenta cancelada', '30 días para descarga, luego eliminación permanente'],
                    ['Datos de facturación', '10 años (obligación fiscal argentina)'],
                    ['Logs de seguridad y acceso', '12 meses'],
                    ['Datos de campañas anteriores', '24 meses desde el registro, o hasta que solicitás la baja'],
                    ['Datos de salud (clientes de Coaches)', 'Mismo plazo que la cuenta del Coach; el cliente puede solicitar eliminación antes'],
                    ['Perfil público Athletes', 'Hasta que el atleta elimine su cuenta o solicite la baja'],
                    ['Emails transaccionales', '6 meses en logs del proveedor'],
                  ].map(([tipo, plazo]) => (
                    <tr key={tipo}>
                      <td className="px-4 py-3 font-medium align-top">{tipo}</td>
                      <td className="px-4 py-3 text-[#5a5a56] align-top">{plazo}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 9 */}
          <section id="s9">
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">9. Tus derechos (ARCO)</h2>
            <p>
              Conforme a la normativa aplicable de cada país, tenés los siguientes derechos
              sobre tus datos personales:
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                { sigla: 'A', nombre: 'Acceso', desc: 'Saber qué datos tenemos sobre vos y cómo los usamos.' },
                { sigla: 'R', nombre: 'Rectificación', desc: 'Corregir datos inexactos o incompletos.' },
                { sigla: 'C', nombre: 'Cancelación / Supresión', desc: 'Solicitar la eliminación de tus datos cuando no haya obligación legal de conservarlos.' },
                { sigla: 'O', nombre: 'Oposición', desc: 'Oponerte al tratamiento para fines de marketing o cuando el tratamiento se basa en interés legítimo.' },
                { sigla: '+', nombre: 'Portabilidad', desc: 'Recibir tus datos en formato estructurado y transferirlos a otro servicio (GDPR / usuarios de Europa).' },
                { sigla: '+', nombre: 'Limitación', desc: 'Solicitar que restrinjamos el tratamiento mientras se resuelve un reclamo.' },
              ].map(({ sigla, nombre, desc }) => (
                <div key={nombre} className="flex gap-3 rounded-xl border border-[#edece7] bg-white p-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2a6b4a] text-[13px] font-bold text-white">
                    {sigla}
                  </div>
                  <div>
                    <p className="font-semibold text-[14px]">{nombre}</p>
                    <p className="text-[13px] text-[#726f6b]">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 rounded-xl border border-[#edece7] bg-[#f5f4f1] p-4 text-[14px]">
              <p className="font-semibold mb-1">¿Cómo ejercer tus derechos?</p>
              <p>
                Enviá un email a{' '}
                <a href={`mailto:${EMAIL_PRIVACY}`} className="text-[#2a6b4a] underline font-medium">{EMAIL_PRIVACY}</a>{' '}
                indicando: tu nombre completo, email de la cuenta, el derecho que querés ejercer
                y una copia de tu documento de identidad. Respondemos dentro de los{' '}
                <strong>15 días hábiles</strong>.
              </p>
              <p className="mt-2 text-[#726f6b]">
                Si considerás que no atendemos tu solicitud correctamente, podés presentar
                una queja ante la autoridad competente de tu país: AAIP (Argentina),
                INAI (México), SIC (Colombia) o Consejo para la Transparencia (Chile).
              </p>
            </div>
          </section>

          {/* 10 */}
          <section id="s10">
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">10. Cookies y tecnologías similares</h2>
            <p>Usamos los siguientes tipos de cookies:</p>
            <div className="mt-4 overflow-hidden rounded-xl border border-[#edece7]">
              <table className="w-full text-[14px]">
                <thead>
                  <tr className="bg-[#f5f4f1]">
                    <th className="px-4 py-3 text-left font-semibold">Tipo</th>
                    <th className="px-4 py-3 text-left font-semibold">Finalidad</th>
                    <th className="px-4 py-3 text-left font-semibold">¿Opcional?</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edece7]">
                  {[
                    ['Sesión (Supabase)', 'Mantener tu sesión iniciada de forma segura. HttpOnly, SameSite=Lax.', 'No — necesaria para el servicio'],
                    ['Analytics (Vercel Analytics)', 'Métricas de uso anónimas y agregadas. No identifica individuos.', 'No — sin PII'],
                    ['Google Analytics (GA4)', 'Análisis de comportamiento en el sitio público. Solo si aceptaste.', 'Sí — podés bloquearla'],
                  ].map(([tipo, fin, opc]) => (
                    <tr key={tipo}>
                      <td className="px-4 py-3 font-medium align-top">{tipo}</td>
                      <td className="px-4 py-3 text-[#5a5a56] align-top">{fin}</td>
                      <td className="px-4 py-3 align-top">{opc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-[14px] text-[#726f6b]">
              Podés configurar tu navegador para bloquear o eliminar cookies. Ten en cuenta que
              bloquear las cookies de sesión impedirá que uses las funcionalidades autenticadas
              de Blox.
            </p>
          </section>

          {/* 11 */}
          <section id="s11">
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">11. Seguridad</h2>
            <p>Implementamos las siguientes medidas técnicas y organizativas de seguridad:</p>
            <ul className="mt-3 list-disc space-y-1 pl-6">
              <li>Cifrado en tránsito: TLS 1.2+ en todas las comunicaciones (HTTPS).</li>
              <li>Cifrado en reposo: AES-256 en la base de datos (Supabase / AWS).</li>
              <li>Control de acceso: Row Level Security (RLS) en Supabase — cada usuario solo accede a sus datos.</li>
              <li>Autenticación: contraseñas hasheadas con bcrypt; soporte de OAuth 2.0 con PKCE.</li>
              <li>Tokens de sesión: HttpOnly cookies, firmadas con HMAC-SHA256.</li>
              <li>Auditoría: logs de acceso conservados por 12 meses.</li>
              <li>Acceso interno: los empleados de Blox acceden a datos de producción solo en caso de soporte justificado y con registro de acceso.</li>
            </ul>
            <p className="mt-4">
              <strong>Violaciones de seguridad:</strong> en caso de una brecha que afecte tus
              datos personales, te notificaremos dentro de las <strong>72 horas</strong> de
              tomar conocimiento, conforme a la normativa aplicable.
            </p>
          </section>

          {/* 12 */}
          <section id="s12">
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">12. Menores de edad</h2>
            <p>
              Blox está dirigido a personas de <strong>18 años o más</strong>. No recopilamos
              deliberadamente datos de menores de edad. Si un Coach necesita registrar a un
              atleta menor de 18 años, es responsabilidad exclusiva del Coach obtener el
              consentimiento expreso y documentado del padre, madre o tutor legal antes de
              cargar cualquier dato en la plataforma.
            </p>
            <p className="mt-3">
              Si descubrimos que hemos recopilado datos de un menor sin el consentimiento
              adecuado, los eliminaremos a la brevedad. Para reportar este tipo de situaciones:{' '}
              <a href={`mailto:${EMAIL_PRIVACY}`} className="text-[#2a6b4a] underline">{EMAIL_PRIVACY}</a>.
            </p>
          </section>

          {/* 13 */}
          <section id="s13">
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">13. Links a sitios de terceros</h2>
            <p>
              Blox puede contener links a sitios externos (por ejemplo, videos de YouTube en
              ejercicios, links a competencias). No somos responsables por las prácticas de
              privacidad de esos sitios. Te recomendamos leer sus políticas antes de proveerles
              información.
            </p>
          </section>

          {/* 14 */}
          <section id="s14">
            <h2 className="mb-4 text-[20px] font-bold text-[#302f2b]">14. Cambios a esta política</h2>
            <p>
              Podemos actualizar esta Política periódicamente. Los cambios sustanciales serán
              notificados por email con al menos <strong>15 días de anticipación</strong>. La
              fecha de "Última actualización" al inicio de este documento refleja siempre la
              versión vigente. El uso continuado del servicio implica la aceptación de la
              Política actualizada.
            </p>
          </section>

          {/* Contacto final */}
          <section className="rounded-xl border border-[#edece7] bg-white p-6">
            <h2 className="mb-3 text-[18px] font-bold text-[#302f2b]">¿Preguntas sobre tu privacidad?</h2>
            <p className="text-[14px] text-[#5a5a56]">
              Escribinos a{' '}
              <a href={`mailto:${EMAIL_PRIVACY}`} className="font-medium text-[#2a6b4a] underline">{EMAIL_PRIVACY}</a>.
              Respondemos dentro de los 15 días hábiles. Para consultas urgentes relacionadas
              con una posible brecha de seguridad, contactar a{' '}
              <a href={`mailto:${EMAIL_LEGAL}`} className="font-medium text-[#2a6b4a] underline">{EMAIL_LEGAL}</a>.
            </p>
          </section>

        </div>

        {/* Footer nav */}
        <div className="mt-14 flex flex-wrap items-center gap-6 border-t border-[#edece7] pt-8 text-[13px] text-[#726f6b]">
          <Link href="/" className="hover:text-[#302f2b]">← Volver al inicio</Link>
          <Link href="/terminos" className="hover:text-[#302f2b]">Términos y Condiciones</Link>
          <span>© {new Date().getFullYear()} Blox Technologies S.R.L.</span>
        </div>
      </main>
    </div>
  )
}
