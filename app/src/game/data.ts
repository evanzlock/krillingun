import { GAME } from "./config"
import type { Answer, Question, TierKey } from "./types"

export interface Tier {
  points: number
  key: TierKey
  label: string
  speech: string
  style: string
  color: string
  emoji: string
}

// Highest first. Every 10 points = one floor.
export const TIERS: Tier[] = [
  { points: 100, key: "krill",  label: `One in a ${GAME.title}`, speech: "Speechless",     style: "Parametric crown",   color: "#f472b6", emoji: "🦐" },
  { points: 85,  key: "deep",   label: "Deep cut",               speech: "Silver-tongued", style: "Art Deco",           color: "#f5c451", emoji: "🟨" },
  { points: 60,  key: "rare",   label: "Rare",                   speech: "Articulate",     style: "Glass curtain wall", color: "#38bdf8", emoji: "🟦" },
  { points: 30,  key: "common", label: "Common",                 speech: "Small talk",     style: "Brick walk-up",      color: "#e07a5f", emoji: "🟧" },
  { points: 10,  key: "basic",  label: "Extremely common",       speech: "Babble",         style: "Concrete block",     color: "#9ca3af", emoji: "⬜" },
]

export const tierOf = (points: number): Tier => TIERS.find((t) => points >= t.points) ?? TIERS[TIERS.length - 1]
export const floorsFor = (points: number) => Math.round(points / 10)
export const metersFor = (floors: number) => Math.round(floors * GAME.floorHeightMeters)

export const QUESTIONS: Question[] = GAME.questions.map((q) => ({
  prompt: q.prompt,
  description: q.description ?? "",
  anyAnswer: !!q.anyAnswer,
  anyAnswerPoints: q.anyAnswerPoints ?? 100,
  answers: q.answers.map(
    (a): Answer =>
      Array.isArray(a)
        ? { name: a[0], points: a[1], aliases: a[2] ?? [], note: a[3] ?? "" }
        : { name: a.name, points: a.points, aliases: a.aliases ?? [], note: a.note ?? "" }
  ),
}))

QUESTIONS.forEach((q, i) => {
  const tops = q.answers.filter((a) => a.points === 100).length
  if (tops > 2) console.warn(`Question ${i + 1} has ${tops} answers worth 100. Keep it to one or two.`)
})

export const maxPointsFor = (q: Question) =>
  q.anyAnswer ? q.anyAnswerPoints : Math.max(0, ...q.answers.map((a) => a.points))

export const MAX_TOTAL = QUESTIONS.reduce((sum, q) => sum + maxPointsFor(q), 0)
export const MAX_FLOORS = QUESTIONS.reduce((sum, q) => sum + floorsFor(maxPointsFor(q)), 0)
export const REGULAR_COUNT = QUESTIONS.filter((q) => !q.anyAnswer).length

export const RANKS: [number, string][] = [
  [0, "Empty lot"], [0.01, "Garden shed"], [0.2, "Townhouse"], [0.4, "Office block"],
  [0.6, "Skyscraper"], [0.8, "Supertall landmark"], [0.95, "Wonder of the world"],
]
export const rankFor = (points: number) => {
  const share = MAX_TOTAL ? points / MAX_TOTAL : 0
  return [...RANKS].reverse().find(([min]) => share >= min)![1]
}

export const MILESTONES = [
  { floors: 3, label: "Townhouse" },
  { floors: 8, label: "Mid-rise" },
  { floors: 16, label: "High-rise" },
  { floors: 30, label: "Skyscraper" },
  { floors: 48, label: "Supertall" },
  { floors: 64, label: "Megatall" },
]
