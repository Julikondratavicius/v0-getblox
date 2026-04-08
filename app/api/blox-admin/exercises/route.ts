import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

const PRELOADED_EXERCISES = [
  {
    id: 'ex-1',
    name: 'Tirones de tríceps de pie a un brazo en polea',
    muscleGroup: 'Tríceps',
  },
  {
    id: 'ex-2',
    name: 'Toque de hombros',
    muscleGroup: 'Hombros',
  },
]

export async function GET() {
  return NextResponse.json({ ok: true, data: PRELOADED_EXERCISES })
}
