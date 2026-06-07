// ================================================================
// TIPOS BLOX — WOD Feed + Athlete App
// ================================================================

export type WodType =
  | 'strength' | 'metcon' | 'endurance'
  | 'skill' | 'hyrox' | 'benchmark' | 'custom'

export type ScoreType =
  | 'time' | 'reps' | 'rounds' | 'weight'
  | 'calories' | 'distance' | 'pass_fail' | 'custom'

export type Modality = 'rx' | 'scaled' | 'masters' | 'custom'

export interface Wod {
  id: string
  coach_id: string
  box_slug: string | null
  title: string
  description: string | null
  type: WodType
  score_type: ScoreType
  rx_description: string | null
  scaled_description: string | null
  notes: string | null
  scheduled_date: string
  published_at: string | null
  created_at: string
  updated_at: string
}

export interface WodScore {
  id: string
  wod_id: string
  athlete_id: string
  score_value: string
  score_numeric: number | null
  modality: Modality
  rpe: number | null
  notes: string | null
  is_pr: boolean
  created_at: string
  athlete?: WodAthleteProfile
  reactions?: WodReaction[]
}

export interface WodReaction {
  id: string
  wod_score_id: string
  from_user_id: string
  type: string
  created_at: string
  from_user?: WodAthleteProfile
}

export interface WodAthleteProfile {
  id: string
  full_name: string | null
  avatar_url: string | null
}

export interface WodWithMyScore extends Wod {
  my_score: WodScore | null
  total_scores: number
}

export interface WodLeaderboard extends Wod {
  scores: (WodScore & { athlete: WodAthleteProfile })[]
}
