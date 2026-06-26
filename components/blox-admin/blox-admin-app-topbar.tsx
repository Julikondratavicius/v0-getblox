'use client'

import { useCoach } from '@/components/blox-admin/coach-context'
import { useBloxAdminNav } from '@/components/blox-admin/blox-admin-nav-context'
import { useBreadcrumb } from '@/components/blox-admin/blox-admin-breadcrumb-context'
import { useFeatures } from '@/hooks/useFeatures'
import { useNotifications } from '@/hooks/useNotifications'
import { NotificationsDropdown } from '@/components/blox-admin/notifications-dropdown'
import { PanelTopbar } from '@/components/shared/panel-topbar'

/** Barra superior del panel coach. El layout vive en PanelTopbar (compartido). */
export function BloxAdminAppTopbar() {
  const nav = useBloxAdminNav()
  const { email, name, signOut, avatarUrl } = useCoach()
  const features = useFeatures()
  const { notifications, unreadCount, loading: notifsLoading, dismiss, markAllRead } = useNotifications()
  const { items } = useBreadcrumb()
  const displayName = name.trim() || email.split('@')[0]

  return (
    <PanelTopbar
      nav={nav}
      breadcrumbItems={items}
      user={{ displayName, email, avatarUrl }}
      profileHref="/blox/admin/perfil"
      onLogout={() => void signOut()}
      logoutContext="coach"
      notificationsSlot={
        features.notificaciones ? (
          <NotificationsDropdown
            notifications={notifications}
            unreadCount={unreadCount}
            loading={notifsLoading}
            onDismiss={dismiss}
            onMarkAllRead={markAllRead}
          />
        ) : undefined
      }
    />
  )
}
