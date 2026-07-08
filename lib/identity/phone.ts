/**
 * Validación de teléfono liviana, gratuita y sin dependencias.
 *
 * No verifica la propiedad del número (eso requiere OTP por SMS/WhatsApp, que
 * cuesta plata y suma fricción). Solo confirma que el número tenga una cantidad
 * de dígitos plausible para el país elegido, para evitar errores de tipeo sin
 * frenar la adopción.
 */

// Cantidad de dígitos del número nacional (sin el código de país) por prefijo.
// Rango amplio a propósito: preferimos no rechazar números válidos.
const NATIONAL_DIGITS: Record<string, { min: number; max: number }> = {
  '+54': { min: 10, max: 11 }, // AR (con o sin el 9 de celular)
  '+52': { min: 10, max: 11 }, // MX
  '+57': { min: 10, max: 10 }, // CO
  '+56': { min: 8,  max: 9  }, // CL
  '+598': { min: 8, max: 9  }, // UY
  '+51': { min: 9,  max: 9  }, // PE
  '+55': { min: 10, max: 11 }, // BR
  '+58': { min: 10, max: 10 }, // VE
  '+593': { min: 9, max: 9  }, // EC
  '+595': { min: 9, max: 9  }, // PY
  '+591': { min: 8, max: 8  }, // BO
  '+1': { min: 10, max: 10 },  // US
  '+34': { min: 9,  max: 9  }, // ES
}

const DEFAULT_RANGE = { min: 7, max: 13 }

export function phoneDigits(national: string | null | undefined): string {
  return (national ?? '').replace(/\D/g, '')
}

/**
 * Valida el número nacional para el código de país dado.
 * `national` es lo que escribe el usuario sin el código de país.
 */
export function validatePhone(
  countryCode: string,
  national: string | null | undefined,
): { ok: boolean; message?: string } {
  const digits = phoneDigits(national)
  if (!digits) return { ok: false, message: 'Ingresá tu número de teléfono.' }

  const range = NATIONAL_DIGITS[countryCode] ?? DEFAULT_RANGE
  if (digits.length < range.min || digits.length > range.max) {
    return { ok: false, message: 'Revisá el número: no parece tener la cantidad de dígitos correcta.' }
  }
  return { ok: true }
}

/** Une código de país + número nacional en un solo string guardable. */
export function composePhone(countryCode: string, national: string | null | undefined): string {
  const digits = phoneDigits(national)
  return digits ? `${countryCode} ${digits}` : ''
}
