/**
 * Cola local de notas — lo que hace que las Notas funcionen en el medio de la
 * cancha, sin señal.
 *
 * El coach escribe, toca Guardar, y la nota YA ESTÁ: entra en IndexedDB y
 * aparece en el hilo al instante. Cuando vuelve la señal, sube sola. Nunca hay
 * un spinner bloqueando, nunca se pierde texto, y nunca se descarta nada en
 * silencio.
 *
 * Por qué esto es simple y no hace falta un CRDT: una nota tiene UN SOLO autor
 * y solo su autor la edita. Dos personas nunca tocan el mismo texto, así que no
 * hay conflictos que resolver. Lo único que hay que garantizar es que reintentar
 * no duplique — y de eso se encarga el `clientKey`, que viaja con la nota y que
 * el servidor usa como llave de idempotencia.
 *
 * IndexedDB a mano, sin librería: es una tabla con cuatro operaciones.
 */

import type { PendingNote } from '@/lib/club/notas-types'

const DB_NAME    = 'blox-notas'
const DB_VERSION = 1
const OUTBOX     = 'outbox'
const DRAFTS     = 'drafts'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(OUTBOX)) {
        db.createObjectStore(OUTBOX, { keyPath: 'clientKey' })
      }
      if (!db.objectStoreNames.contains(DRAFTS)) {
        db.createObjectStore(DRAFTS, { keyPath: 'clubId' })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror   = () => reject(request.error)
  })
}

function tx<T>(store: string, mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then((db) => new Promise<T>((resolve, reject) => {
    const request = run(db.transaction(store, mode).objectStore(store))
    request.onsuccess = () => resolve(request.result)
    request.onerror   = () => reject(request.error)
  }))
}

/** ¿Se puede usar IndexedDB acá? (Safari privado, iframes raros, SSR.) */
export function outboxAvailable(): boolean {
  return typeof indexedDB !== 'undefined'
}

// ── Cola ────────────────────────────────────────────────────────────────────

export async function enqueue(note: PendingNote): Promise<void> {
  if (!outboxAvailable()) return
  await tx(OUTBOX, 'readwrite', (s) => s.put(note))
}

export async function pending(clubId: string): Promise<PendingNote[]> {
  if (!outboxAvailable()) return []
  try {
    const all = await tx<PendingNote[]>(OUTBOX, 'readonly', (s) => s.getAll() as IDBRequest<PendingNote[]>)
    return all
      .filter((n) => n.clubId === clubId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  } catch {
    return []
  }
}

export async function dequeue(clientKey: string): Promise<void> {
  if (!outboxAvailable()) return
  await tx(OUTBOX, 'readwrite', (s) => s.delete(clientKey))
}

/**
 * Intenta subir todo lo pendiente. Devuelve cuántas subieron.
 *
 * Un fallo de red NO saca la nota de la cola: se le suma un intento y queda
 * para el próximo flush. Un rechazo del servidor (4xx que no sea 401/408/429)
 * sí la saca, porque reintentar algo que el servidor considera inválido es
 * dejarla trabada para siempre.
 */
export async function flush(
  clubId: string,
  send: (note: PendingNote) => Promise<Response>,
): Promise<number> {
  const queue = await pending(clubId)
  let sent = 0

  for (const note of queue) {
    try {
      const res = await send(note)

      if (res.ok) {
        await dequeue(note.clientKey)
        sent++
        continue
      }

      const permanent = res.status >= 400 && res.status < 500
        && ![401, 408, 429].includes(res.status)

      if (permanent) {
        await dequeue(note.clientKey)
      } else {
        await enqueue({ ...note, attempts: note.attempts + 1 })
      }
    } catch {
      // Sin red. Se queda en la cola tal cual.
      await enqueue({ ...note, attempts: note.attempts + 1 })
      break   // si falló una por red, las que siguen también van a fallar
    }
  }

  return sent
}

// ── Borrador ────────────────────────────────────────────────────────────────
// Se guarda en cada tecla. Si el celular se queda sin batería a mitad de una
// frase, la frase está cuando vuelve.

export async function saveDraft(clubId: string, body: string): Promise<void> {
  if (!outboxAvailable()) return
  try {
    await tx<unknown>(DRAFTS, 'readwrite', (s) =>
      (body.trim() ? s.put({ clubId, body }) : s.delete(clubId)) as IDBRequest<unknown>)
  } catch {
    // Un borrador que no se pudo guardar no puede romper el tipeo.
  }
}

export async function loadDraft(clubId: string): Promise<string> {
  if (!outboxAvailable()) return ''
  try {
    const row = await tx<{ body?: string } | undefined>(DRAFTS, 'readonly', (s) => s.get(clubId))
    return row?.body ?? ''
  } catch {
    return ''
  }
}
