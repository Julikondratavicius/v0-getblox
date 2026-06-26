import { use } from 'react'
import { ClubDashboardClient } from '@/components/club/club-dashboard-client'

export default function ClubDashboardPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  return <ClubDashboardClient slug={slug} />
}
