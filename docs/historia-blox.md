# La historia de BLOX — banco de hitos

> Generado por `/historia-blox`. Fuente: git log completo (31-mar-2026 →
> hoy) + memoria curada del proyecto. Se actualiza agregando hitos nuevos
> al final de cada tanda, no se reescribe desde cero.
>
> Última actualización: 2026-07-28 (cubre marzo → julio 2026, ~649 commits).

---

## Marzo 2026 — El día cero

**31 de marzo:** BLOX arranca como un proyecto generado con v0: una landing
de waitlist, nada más. El primer commit literalmente dice "Initial commit
from v0". Ese mismo día ya hay tres iteraciones de motor de captura de
emails — Firebase primero, después un webhook de Zapier — todo en una
tarde. La primera decisión de producto de BLOX fue técnica: qué tan
liviano puede ser un formulario de espera. No hay todavía ni rutinas, ni
clientes, ni admin. Solo la apuesta de que alguien iba a querer dejar su
email.

## Abril 2026 — Se cae Firebase, nace el admin

La primera semana de abril es logo, tipografía, landing — el maquillaje
de siempre. Pero el 6 de abril pasa algo más interesante: **se elimina
Firebase por completo** ("refactor: eliminar Firebase y abrir /blox/admin
sin login") y se reconstruye la autenticación del panel del coach desde
cero, con email/contraseña propio. La waitlist se muda a Make.com. Es la
primera vez que BLOX mata una decisión técnica temprana en vez de
apilarle parches — un patrón que se va a repetir todo el año. Con esa
base nueva aparece el primer esqueleto real de `/blox/admin`: login,
drawer de clientes, rutinas.

## Mayo 2026 — El día que se reescribió todo

Mayo es meses de trabajo comprimidos en explosiones puntuales. El 13 de
mayo aparece por primera vez una página de demo para **"Caranchos"** —
sin saberlo todavía, el primer indicio del que un mes después se iba a
convertir en el cliente ancla del pivote a clubes. El 14 y 15 de mayo hay
una sesión maratónica que reescribe: el builder de rutinas (estilo Hevy),
la PWA completa del alumno, un sistema de mensajes bidireccional
coach↔alumno integrado con WhatsApp, el catálogo de ejercicios con video,
un sistema de referidos, y el toggle de pricing mensual/anual. Todo eso
en dos días. Es el mes donde BLOX deja de ser un prototipo y empieza a
tener la forma de un producto que alguien podría usar todos los días.

## Junio 2026 — Dos apuestas al mismo tiempo, y una que gana

Junio es el mes bisagra: 267 commits, más que marzo+abril+mayo juntos.

- **1-2 de junio: nace Blox Athletes.** Un producto de consumo standalone
  para atletas — onboarding, tabla de PRs, perfil público, tarjetas para
  compartir, y una campaña de contenido SEO completa (blog de 5 artículos,
  10 ciudades HYROX en LATAM). Al principio con Outfit y dark theme "tipo
  Duolingo"; unas semanas después el founder fue tajante: **DM Sans para
  todo, nada de Outfit** — la primera de varias correcciones de identidad
  visual que se repiten en el año.
- **15 de junio: capa de organizaciones B2B.** Feature flags por empresa,
  para poder vender funcionalidad custom a un gym o club sin que el resto
  de la base de coaches la vea.
- **17 de junio: arquitectura de Blox Teams.** El modelo de club deportivo
  (planteles, staff, categorías, invitaciones) se construye completo y en
  paralelo al negocio de coach 1-a-1 — con la decisión explícita de que
  **nunca se mezclan los datos** entre el mundo "coach independiente" y
  el mundo "club".
- **23 de junio: RLS completo.** Hasta ese día, la clave anónima de
  Supabase podía leer clientes, rutinas y sesiones de cualquier coach —
  un agujero de seguridad que venía desde el día 1 para poder iterar
  rápido. Se cierra tabla por tabla, sin romper nada, con un método
  reproducible (RPCs `SECURITY DEFINER` + políticas atómicas). El primer
  hito de madurez técnica real del proyecto.
- **29 de junio: el pivote grande.** Después de meses construyendo tres
  productos a la vez (coach independiente, atleta funcional, club
  deportivo), el founder define el foco: **los próximos 6 meses son
  clubes deportivos, growth-first, sin monetizar.** El resto pasa a
  mantenimiento. La primera feature del nuevo foco —un armador de
  convocatoria para partidos, compartible por WhatsApp— se construye y
  se itera tres veces ESE MISMO DÍA hasta llegar a un flujo de
  disponibilidad tipo RSVP.

## Julio 2026 — Contar la historia bien, y matar lo que no sirve

Con el foco puesto en clubes, julio se reparte entre profundizar el
producto y encontrarle la voz correcta a la marca.

- **La web pivota a "Blox Teams".** De vender software de gestión para
  gimnasios pasa a posicionarse como plataforma sports-tech para clubes y
  equipos, con paleta neutra casi-negra y la menta como único acento.
- **Un hero entero se tira a la basura.** El founder rechazó de plano un
  copy que decía "el sábado sabés quién juega, toda la semana sabés cómo
  llegan" — lo consideró una herramienta de control, no de cuidado. La
  narrativa se reescribe alrededor de una tesis distinta: *"el
  rendimiento empieza por el cuidado"*. No es el único rechazo del mes:
  también se corrige una afirmación propia de que la app del atleta era
  "sin login" — nunca lo fue, y decirlo así hubiera sido mentir en el
  copy.
- **Rebrand de color en el producto.** La menta de la web baja al admin y
  a la app del atleta, reemplazando el verde bosque oscuro original de
  Blox Athletes — con una regla de contraste estricta (la menta pura no
  se lee sobre blanco) para que el cambio no rompa la legibilidad.
- **El wizard de planificaciones muere.** Un flujo de 4 pasos que había
  costado construir se borra entero (`programa-wizard.tsx` eliminado) y
  se reemplaza por un editor único con agenda semana×día — más simple,
  menos pasos, cero borradores huérfanos.
- **La racha se vuelve semanal, no diaria.** Al diseñar la gamificación
  de Blox Athletes, se descarta explícitamente el modelo tipo
  Duolingo/Strava (racha diaria) porque castiga el descanso planificado y
  empuja a entrenar lesionado. La racha respeta el deload y la fatiga del
  atleta — una decisión de producto con una postura filosófica detrás:
  performance con cuidado, no gamificación barata.
- **El motor de rutinas se pone serio.** Se sienta la base de una
  gramática de prescripción (reps, carga, tiempo, distancia, %1RM, RPE,
  ritmo) pensada para CrossFit/HYROX, no solo fuerza clásica — primer
  paso de un plan de 4 fases.
- **Esta última semana (21-27 jul):** se mató el visor legacy de rutina
  compartida que dejaba entrenar sin login (reemplazado por un embudo con
  identificación real), se construyó y se descartó un gráfico de
  evolución de carga en el mismo ciclo (con datos de pocas semanas
  mostraba variaciones sin sentido tipo "+8700%"), y se destrabó la carga
  semanal de entrenamiento para todos los coaches, no solo un puñado.

---

## Hitos elegidos para esta tanda de contenido

1. El día cero: BLOX nació como una landing de waitlist hecha con v0,
   sin producto detrás.
2. El pivote del 29 de junio: después de tres productos a medio camino,
   la apuesta de los próximos 6 meses son los clubes deportivos.
3. El hero que se tiró a la basura: "sabés quién juega" fue rechazado
   por sonar a control, no a cuidado.
4. La racha semanal, no diaria: se descartó el modelo Duolingo/Strava
   porque castigaba el descanso planificado.
5. El wizard de planificaciones que murió para dejar un editor único
   más simple.
