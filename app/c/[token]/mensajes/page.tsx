import { StudentChat } from '@/components/client-app/student-chat'

export default async function MensajesPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  // La altura se gestiona en el shell: el contenedor ocupa todo el viewport menos la navbar (64px)
  return (
    <div className="flex h-[calc(100dvh-64px)] flex-col overflow-hidden">
      <StudentChat token={token} />
    </div>
  )
}
