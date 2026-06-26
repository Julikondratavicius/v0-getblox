import { ClubDashboardClient } from '@/components/club/club-dashboard-client'

export default function ClubDashboardPage({ params }: { params: { slug: string } }) {
  return <ClubDashboardClient slug={params.slug} />
}
