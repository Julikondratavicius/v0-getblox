import Link from 'next/link'
import { MOCK_WORKOUTS } from '@/lib/mock-workouts'
import { EntrenarIndexHeader } from '@/components/entrenar/entrenar-index-header'

export default function EntrenarIndexPage() {
  const demos = Object.values(MOCK_WORKOUTS)

  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:px-5">
      <EntrenarIndexHeader />
      <ul className="mt-8 space-y-3">
        {demos.map((w) => (
          <li key={w.id}>
            <Link
              href={`/entrenar/${w.id}`}
              className="block rounded-xl border border-amber-100/90 bg-white/95 px-4 py-4 shadow-sm transition-colors hover:border-[#2a6b4a]/40 hover:bg-white"
            >
              <span className="text-xs font-medium text-[#2a6b4a]">{w.category}</span>
              <p className="mt-1 font-medium text-stone-900">{w.title}</p>
              <p className="mt-0.5 text-xs text-stone-500">{w.trainerName}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
