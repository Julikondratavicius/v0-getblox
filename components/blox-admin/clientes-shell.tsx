'use client'

/**
 * ClientesShell — wrapper de la página /blox/admin/clientes
 *
 * Si features.gruposClientes = true → muestra tabs "Mis clientes" / "Grupos"
 * Si features.gruposClientes = false → renderiza ClientesPageClient sin tabs
 */

import * as React from 'react'
import { useFeatures } from '@/hooks/useFeatures'
import { ClientesPageClient } from '@/components/blox-admin/clientes-page-client'
import { GruposTab } from '@/components/blox-admin/grupos-tab'

type Tab = 'clientes' | 'grupos'

export function ClientesShell() {
  const features = useFeatures()
  const [activeTab, setActiveTab] = React.useState<Tab>('clientes')

  // Sin feature de grupos → vista de siempre, sin tabs
  if (!features.gruposClientes) {
    return <ClientesPageClient />
  }

  const font = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" } as const

  return (
    <div style={font}>
      {/* ── Tabs ──────────────────────────────────────────────────────────────── */}
      <div className="border-b border-[#e5e7eb] px-6 pt-6">
        {/* Encabezado de la sección */}
        <h1 className="mb-4 text-[24px] font-medium text-[#0C0E0C]">Mis clientes</h1>

        {/* Tab pills */}
        <div className="flex gap-1">
          {(
            [
              { id: 'clientes', label: 'Lista de clientes' },
              { id: 'grupos',   label: 'Grupos' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative h-9 rounded-t-lg px-4 text-[14px] font-semibold transition-colors ${
                activeTab === tab.id
                  ? 'text-[#2a6b4a] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-[var(--admin-btn)] after:content-[""]'
                  : 'text-[#9ca3af] hover:text-[#6b7280]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Contenido ──────────────────────────────────────────────────────────── */}
      {activeTab === 'clientes' && (
        // ClientesPageClient ya tiene su propio padding y heading interno.
        // Quitamos el heading repetido usando un wrapper que oculta el h1
        // de ClientesPageClient (no es posible sin modificar el componente,
        // así que lo mostramos normal — el h1 de arriba ya sirve de contexto).
        <ClientesPageClient hideHeading />
      )}

      {activeTab === 'grupos' && (
        <div className="p-6">
          <GruposTab />
        </div>
      )}
    </div>
  )
}
