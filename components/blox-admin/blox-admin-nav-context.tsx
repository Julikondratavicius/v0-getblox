'use client'

/**
 * Navegación atrás/adelante del panel coach. Delegada al provider compartido
 * `PanelNavProvider` (components/shared/panel-nav-context.tsx), que también
 * usa el club — una sola implementación para todos los paneles.
 */

import * as React from 'react'
import { PanelNavProvider, usePanelNav } from '@/components/shared/panel-nav-context'

export const useBloxAdminNav = usePanelNav

export function BloxAdminNavProvider({ children }: { children: React.ReactNode }) {
  return (
    <PanelNavProvider prefix="/blox/admin" homePath="/blox/admin/dashboard">
      {children}
    </PanelNavProvider>
  )
}
