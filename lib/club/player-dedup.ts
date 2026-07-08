import type { SupabaseClient } from '@supabase/supabase-js'
import { documentKey } from '@/lib/identity/document'

export type DuplicatePlayer = { player_id: string; full_name: string }

/**
 * Busca en el plantel de un club un jugador cargado con el mismo documento
 * (tipo + número normalizados). El plantel es chico (decenas / bajos cientos),
 * así que traemos los documentos del club y comparamos en memoria — evita
 * depender de un índice de expresión en la DB.
 *
 * `excludePlayerId` permite ignorar al propio jugador al editar.
 */
export async function findDuplicateByDocument(
  supabase: SupabaseClient,
  clubId: string,
  documentType: string | null | undefined,
  documentNumber: string | null | undefined,
  excludePlayerId?: string,
): Promise<DuplicatePlayer | null> {
  const key = documentKey(documentType, documentNumber)
  if (!key) return null

  const { data } = await supabase
    .from('players')
    .select('id, full_name, document_type, document_number')
    .eq('club_id', clubId)

  for (const row of data ?? []) {
    if (excludePlayerId && row.id === excludePlayerId) continue
    if (documentKey(row.document_type, row.document_number) === key) {
      return { player_id: row.id, full_name: row.full_name }
    }
  }
  return null
}
