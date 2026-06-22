'use client'

/**
 * Breadcrumb compartido por los paneles admin. Las páginas setean sus items
 * con `useBreadcrumb().setItems(...)`; el PanelTopbar los renderiza navegables.
 */

import * as React from 'react'

export type BreadcrumbItem = {
  label: string
  href?: string
  /** Acción in-app (ej. cerrar un panel) en vez de navegar a una ruta. */
  onClick?: () => void
}

type BreadcrumbContextValue = {
  items: BreadcrumbItem[]
  setItems: (items: BreadcrumbItem[]) => void
}

const BreadcrumbContext = React.createContext<BreadcrumbContextValue>({
  items: [],
  setItems: () => {},
})

export function useBreadcrumb() {
  return React.useContext(BreadcrumbContext)
}

export function BreadcrumbProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<BreadcrumbItem[]>([])
  const value = React.useMemo(() => ({ items, setItems }), [items])
  return <BreadcrumbContext.Provider value={value}>{children}</BreadcrumbContext.Provider>
}
