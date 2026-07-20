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
    track('generate_lead', {
      form_name: 'waitlist',
      form_location: location,
      currency: 'USD',
      value: 1,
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

  /** Toggle del switch de pricing (mensual/anual) */
  pricingToggle(annual: boolean) {
    track('pricing_toggle', { billing_period: annual ? 'annual' : 'monthly' })
  },

  /** Click en un plan de pricing */
  pricingPlanClick(planName: string, price: number, annual: boolean) {
    track('select_item', {
      item_list_name: 'pricing',
      items: [{
        item_name: planName,
        price,
        currency: 'USD',
        item_category: annual ? 'annual' : 'monthly',
      }],
    })
  },

  /** Apertura de una pregunta del FAQ */
  faqOpen(question: string) {
    track('faq_interaction', {
      question,
      action: 'open',
    })
  },

  /** Scroll a una sección específica de la landing */
  sectionView(sectionId: string) {
    track('section_view', { section: sectionId })
  },

  /** Click en link del footer o navbar */
  navigationClick(label: string, location: 'navbar' | 'footer' | 'mobile_menu') {
    track('navigation_click', { link_label: label, nav_location: location })
  },

  /** Click en email de contacto */
  contactClick(source: string) {
    track('contact_click', { contact_source: source })
  },

  /** Propuesta enviada desde Blox Partners */
  partnerFormSubmit(category: string, contributionType: string, location: 'landing' | 'deck') {
    track('generate_lead', {
      form_name: 'partners',
      form_location: location,
      partner_category: category,
      contribution_type: contributionType,
      currency: 'USD',
      value: 1,
    })
  },

  /** Vista de tarjeta de PR generada */
  cardViewed(prId: string, template: 'strength' | 'hyrox') {
    track('card_viewed', { pr_id: prId, template })
  },

  /** Acción de compartir sobre una tarjeta de PR */
  cardShared(prId: string, template: 'strength' | 'hyrox', destination: 'instagram' | 'whatsapp' | 'download' | 'link') {
    track('card_shared', { pr_id: prId, template, destination })
  },
}
