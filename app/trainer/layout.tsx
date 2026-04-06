import { TrainerAuthGuard } from '@/components/firebase/trainer-auth-guard'

export default function TrainerLayout({ children }: { children: React.ReactNode }) {
  return <TrainerAuthGuard>{children}</TrainerAuthGuard>
}
