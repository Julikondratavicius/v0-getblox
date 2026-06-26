import { redirect } from 'next/navigation'

export default function ClubRootPage({ params }: { params: { slug: string } }) {
  redirect(`/club/${params.slug}/dashboard`)
}
