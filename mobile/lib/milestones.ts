import AsyncStorage from '@react-native-async-storage/async-storage'

export type MilestoneId =
  | 'first_session'
  | 'sessions_10'
  | 'streak_4'
  | 'streak_12'

export type Milestone = {
  id: MilestoneId
  title: string
  subtitle: string
  emoji: string
}

export const MILESTONES: Record<MilestoneId, Milestone> = {
  first_session: {
    id: 'first_session',
    title: '¡Primera sesión!',
    subtitle: 'Arrancaste. El primer paso es el más importante.',
    emoji: '🎉',
  },
  sessions_10: {
    id: 'sessions_10',
    title: '¡10 sesiones!',
    subtitle: 'La constancia te está llevando lejos.',
    emoji: '🔟',
  },
  streak_4: {
    id: 'streak_4',
    title: '¡Un mes de racha!',
    subtitle: '4 semanas cumpliendo tu plan.',
    emoji: '🔥',
  },
  streak_12: {
    id: 'streak_12',
    title: '¡3 meses de racha!',
    subtitle: 'Un trimestre entero sin fallar.',
    emoji: '🏆',
  },
}

const STORAGE_KEY = 'blox-shown-milestones'

async function getShown(): Promise<Set<MilestoneId>> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY)
    if (!raw) return new Set()
    return new Set(JSON.parse(raw) as MilestoneId[])
  } catch {
    return new Set()
  }
}

async function markShown(id: MilestoneId): Promise<void> {
  const shown = await getShown()
  shown.add(id)
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([...shown]))
}

/** Evalúa qué milestones nuevos se desbloquean y los marca como mostrados. */
export async function checkMilestones(params: {
  totalSessions: number
  streakWeeks: number
}): Promise<Milestone | null> {
  const { totalSessions, streakWeeks } = params
  const shown = await getShown()

  const candidates: MilestoneId[] = []
  if (totalSessions === 1) candidates.push('first_session')
  if (totalSessions >= 10) candidates.push('sessions_10')
  if (streakWeeks >= 4) candidates.push('streak_4')
  if (streakWeeks >= 12) candidates.push('streak_12')

  const next = candidates.find((id) => !shown.has(id))
  if (!next) return null

  await markShown(next)
  return MILESTONES[next]
}
