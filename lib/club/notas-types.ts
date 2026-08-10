/** Tipos compartidos de las Notas — los usan la API, la cola y la pantalla. */

export type NoteAuthor = {
  id: string
  name: string
  avatar: string | null
  /**
   * El rol crudo (`strength_coach`, `physio`…). Se manda sin traducir para que
   * la pantalla decida cuál mostrar — ver `roleLabel()` en notas-format.
   */
  role: string | null
}

export type NotePlayer = {
  id: string
  name: string
}

export type ClubNote = {
  id: string
  /** El club al que pertenece. Lo necesita el compositor de respuestas. */
  clubId: string
  body: string
  createdAt: string
  editedAt: string | null
  clientKey: string
  parentId: string | null
  author: NoteAuthor
  event: { id: string; title: string } | null
  players: NotePlayer[]
  /** Organización personal, no significado. Ver notas-colors.ts. */
  color: string
  pinned: boolean
  /** Cuándo se despega sola. null = hasta que la despeguen a mano. */
  pinUntil: string | null
}

/**
 * Una nota escrita en el celular que todavía no llegó al servidor.
 *
 * Se ve en el hilo igual que las demás, con un chip discreto. Nunca es un
 * error: estar sin señal en una cancha es lo normal, no una falla.
 */
export type PendingNote = {
  clientKey: string
  clubId: string
  body: string
  eventId: string | null
  parentId: string | null
  playerIds: string[]
  createdAt: string
  attempts: number
}
