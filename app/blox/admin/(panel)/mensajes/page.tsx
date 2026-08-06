import { MensajesPageClient } from '@/components/blox-admin/mensajes-page-client'

export const metadata = { title: 'Chats y notas · BLOX' }

export default function MensajesPage() {
  return (
    <div className="h-full overflow-hidden">
      <MensajesPageClient />
    </div>
  )
}
