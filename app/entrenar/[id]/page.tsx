import { notFound } from 'next/navigation'
import { getMockWorkout } from '@/lib/mock-workouts'
import { WorkoutSessionView } from '@/components/entrenar/workout-session-view'

export default async function EntrenarWorkoutPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const workout = getMockWorkout(id)
  if (!workout) notFound()

  return <WorkoutSessionView workout={workout} />
}
