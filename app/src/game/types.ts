export type Points = 10 | 30 | 60 | 85 | 100
export type TierKey = "basic" | "common" | "rare" | "deep" | "krill"

export type AnswerTuple =
  | [name: string, points: Points]
  | [name: string, points: Points, aliases: string[]]
  | [name: string, points: Points, aliases: string[], note: string]

export interface AnswerObject {
  name: string
  points: Points
  aliases?: string[]
  note?: string
}

export interface QuestionConfig {
  prompt: string
  description?: string
  anyAnswer?: boolean
  anyAnswerPoints?: number
  answers: (AnswerTuple | AnswerObject)[]
}

export interface GameConfig {
  title: string
  projectLabel: string
  description: string
  subjectName: string
  secondsPerQuestion: number
  floorHeightMeters: number
  couple: { name: string; ipa?: string; role?: string }[]
  leaderboard: {
    provider: "local" | "supabase"
    supabaseUrl: string
    supabaseAnonKey: string
    table: string
    size: number
  }
  questions: QuestionConfig[]
}

/* Normalised runtime shapes */
export interface Answer {
  name: string
  points: number
  aliases: string[]
  note: string
}

export interface Question {
  prompt: string
  description: string
  anyAnswer: boolean
  anyAnswerPoints: number
  answers: Answer[]
}

export interface RoundResult {
  question: Question
  answer: Answer | null
  points: number
  reason?: "time" | "skip"
}

export interface Section {
  id: number
  tier: TierKey
  floors: number
  name: string
}
