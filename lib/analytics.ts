/**
 * GA4 event tracking helpers.
 * Requiere que NEXT_PUBLIC_GA_ID esté definido en las variables de entorno.
 * Si no está, las funciones son no-op silenciosos.
 */

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
    dataLayer?: unknown[]
  }
}

function track(event: string, params?: Record<string, unknown>) {
  if (typeof window === 'undefined' || !window.gtag) return
  window.gtag('event', event, params)
}

export const analytics = {
  /** Formulario de waitlist enviado exitosamente */
  formSubmit(location: 'hero' | 'cta') {
    track('form_submit', {
      form_name: 'waitlist',
      form_location: location,
    })
  },

  /** Click en el botón de WhatsApp (share o routine) */
  whatsappClick(context: 'share_waitlist' | 'share_routine') {
    track('whatsapp_click', { click_context: context })
  },

  /** Click en un CTA principal */
  ctaClick(label: string, destination?: string) {
    track('cta_click', { cta_label: label, destination })
  },
}
