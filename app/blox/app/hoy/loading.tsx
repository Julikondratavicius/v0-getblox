import { Skeleton } from '@/components/ui/skeleton'

export default function HoyLoading() {
  return (
    <div className="px-4 pb-6 pt-5">
      <div className="mb-5">
        <Skeleton className="mb-1.5 h-3 w-32" />
        <Skeleton className="h-8 w-40" />
      </div>
      <div className="space-y-4">
        <Skeleton className="h-48 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    </div>
  )
}
