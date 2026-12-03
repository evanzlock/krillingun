import type { Answer } from "./types"

export type MatchResult =
  | { type: "exact"; answer: Answer }
  | { type: "suggest"; answer: Answer }
  | { type: "none" }

export function normalize(s: string) {
  return String(s)
    .normalize("NFD").replace(/[̀-ͯ]/g, "") // strip accents
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’]/g, "") // night's -> nights
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^(the|a|an) /, "")
}

const compact = (s: string) => normalize(s).replace(/ /g, "")

// Simple plural handling: "drums" ~ "drum", "mangoes" ~ "mango".
function variants(c: string) {
  const out = [c]
  if (c.length > 4 && c.endsWith("es")) out.push(c.slice(0, -2))
  if (c.length > 3 && c.endsWith("s")) out.push(c.slice(0, -1))
  return out
}

// Optimal string alignment distance (Levenshtein + adjacent transpositions),
// so "architcet" -> "architect" counts as a single typo.
function distance(a: string, b: string) {
  const m = a.length, n = b.length
  if (!m) return n
  if (!n) return m
  const d = Array.from({ length: m + 1 }, (_, i) => {
    const row = new Array<number>(n + 1).fill(0)
    row[0] = i
    return row
  })
  for (let j = 0; j <= n; j++) d[0][j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
      }
    }
  }
  return d[m][n]
}

function allowedTypos(len: number) {
  if (len <= 3) return 0 // "On", "UGG", "Boa": too short to guess at typos
  if (len <= 4) return 1
  if (len <= 8) return 2
  return 3
}

export function match(input: string, answers: Answer[]): MatchResult {
  const typed = compact(input)
  if (!typed) return { type: "none" }
  const typedVariants = variants(typed)

  // 1. Exact (after normalisation / plural folding)
  for (const answer of answers) {
    for (const key of [answer.name, ...answer.aliases]) {
      const k = compact(key)
      if (typedVariants.includes(k) || variants(k).includes(typed)) return { type: "exact", answer }
    }
  }

  // 2. Fuzzy: closest candidate wins. Lower score = better.
  let best: { answer: Answer; score: number } | null = null
  const consider = (answer: Answer, score: number) => {
    if (!best || score < best.score) best = { answer, score }
  }

  for (const answer of answers) {
    for (const key of [answer.name, ...answer.aliases]) {
      const k = compact(key)

      const dist = distance(typed, k)
      if (dist <= allowedTypos(k.length)) consider(answer, dist / k.length)

      // Started typing a long answer: "midsummer" -> A Midsummer Night's Dream
      if (typed.length >= 4 && k.startsWith(typed) && typed.length >= k.length * 0.4) consider(answer, 0.2)

      // Typed one distinctive word of a multi-word answer: "lear" -> King Lear
      const words = normalize(key).split(" ").filter((w) => w.length >= 4)
      if (words.length > 1) {
        for (const w of words) {
          const wd = distance(typed, w)
          if (wd <= (w.length > 6 ? 1 : 0)) consider(answer, 0.25 + wd * 0.1)
        }
      }
    }
  }

  const found = best as { answer: Answer; score: number } | null
  return found ? { type: "suggest", answer: found.answer } : { type: "none" }
}
