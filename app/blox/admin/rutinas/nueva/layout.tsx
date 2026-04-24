import { Toaster } from '@/components/ui/sonner'

export default function RutinaBuilderLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      {children}
      <Toaster position="top-center" richColors />
    </div>
  )
}
