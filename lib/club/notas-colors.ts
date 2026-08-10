/**
 * Paleta de las Notas.
 *
 * La regla que ordena todo esto:
 *
 *   **Color = organización personal. Chip = significado.**
 *
 * Nunca "amarillo = nutrición". Un código de colores obliga a aprender un
 * sistema, se olvida, y se rompe con el primer daltónico del cuerpo técnico. El
 * color sirve para escanear y para que cada uno se arme su orden; lo que la nota
 * *es* lo dice el chip escrito.
 *
 * Muy desaturados a propósito: la sensación tiene que ser papelería, no
 * dashboard. Con tinta #1A1D1B sobre cualquiera de estos fondos el contraste
 * queda cómodo.
 *
 * En la base se guarda **el nombre**, nunca el HEX. Así se puede reafinar la
 * paleta sin migrar una sola fila.
 */

export type NoteColor =
  | 'neutral'
  | 'verde'
  | 'agua'
  | 'arena'
  | 'durazno'
  | 'rosa'
  | 'lavanda'
  | 'limon'

export const NOTE_COLORS: Record<NoteColor, { bg: string; border: string; label: string }> = {
  neutral: { bg: '#FFFFFF', border: '#E5E5E5', label: 'Sin color' },
  verde:   { bg: '#E7F3E9', border: '#D3E7D7', label: 'Verde'     },
  agua:    { bg: '#E7F0F2', border: '#D2E4E8', label: 'Agua'      },
  arena:   { bg: '#F2EEDD', border: '#E5DEC5', label: 'Arena'     },
  durazno: { bg: '#F4E5DD', border: '#E8D3C7', label: 'Durazno'   },
  rosa:    { bg: '#F1E5E8', border: '#E3D2D7', label: 'Rosa'      },
  lavanda: { bg: '#ECE8F2', border: '#DCD5E6', label: 'Lavanda'   },
  limon:   { bg: '#F3F0D9', border: '#E5E0BF', label: 'Limón'     },
}

export const NOTE_COLOR_KEYS = Object.keys(NOTE_COLORS) as NoteColor[]

/**
 * Tinta secundaria DENTRO de una card.
 *
 * No es el gris del resto del panel (`#737373`) y no puede serlo: sobre un
 * fondo de color ese gris cae a 2,6:1 y el nombre del autor se vuelve
 * ilegible. Es el defecto clásico de agregar color a algo diseñado en blanco —
 * se ve bien mientras nadie usa la feature.
 *
 * Este valor despeja 4,5:1 sobre los ocho fondos (4,92 en el peor) y 6,04 sobre
 * blanco. Si algún día se agrega un color más oscuro a la paleta, hay que
 * volver a verificar esto.
 */
export const NOTE_INK_MUTED = '#5C655E'

/** El valor puede venir de la base escrito por una versión futura: no confiar. */
export function noteColor(value: string | null | undefined): NoteColor {
  return value && value in NOTE_COLORS ? (value as NoteColor) : 'neutral'
}
