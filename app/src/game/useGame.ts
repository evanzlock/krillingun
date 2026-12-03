import { useCallback, useMemo, useRef, useState } from "react"

import { floorsFor, QUESTIONS, tierOf } from "./data"
import { match, normalize } from "./matcher"
import type { Answer, RoundResult, Section } from "./types"

export interface Suggestion {
  raw: string
  answer: Answer
}

export function useGame() {
  const [runId, setRunId] = useState(0)
  const [qIndex, setQIndex] = useState(0)
  const [results, setResults] = useState<RoundResult[]>([])
  const [sections, setSections] = useState<Section[]>([])
  const [misses, setMisses] = useState<string[]>([])
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null)
  const [feedback, setFeedback] = useState(0) // bump to replay the "Try again" shake
  const [roundOver, setRoundOver] = useState(false)
  const tried = useRef(new Set<string>())

  const question = QUESTIONS[qIndex]
  const points = useMemo(() => results.reduce((s, r) => s + r.points, 0), [results])
  const floors = useMemo(() => sections.reduce((s, x) => s + x.floors, 0), [sections])
  const lastResult = results[results.length - 1]
  const isLast = qIndex === QUESTIONS.length - 1

  const resetRound = () => {
    tried.current = new Set()
    setMisses([])
    setSuggestion(null)
    setFeedback(0)
    setRoundOver(false)
  }

  const reset = useCallback(() => {
    setRunId(Date.now())
    setQIndex(0)
    setResults([])
    setSections([])
    resetRound()
  }, [])

  const endRound = useCallback(
    (answer: Answer | null, reason?: RoundResult["reason"]) => {
      if (roundOver) return
      const pts = answer ? answer.points : 0
      setResults((r) => [...r, { question, answer, points: pts, reason }])
      const f = floorsFor(pts)
      if (answer && f > 0) {
        setSections((s) => [...s, { id: s.length + 1, tier: tierOf(pts).key, floors: f, name: answer.name }])
      }
      setSuggestion(null)
      setRoundOver(true)
    },
    [question, roundOver]
  )

  const registerMiss = (raw: string) => {
    const key = normalize(raw)
    if (!tried.current.has(key)) {
      tried.current.add(key)
      setMisses((m) => [...m, raw])
    }
    setFeedback((n) => n + 1)
  }

  /** Returns true when the input should be cleared. */
  const submit = (rawInput: string): boolean => {
    const raw = rawInput.trim()
    if (!raw || roundOver || suggestion) return false

    if (question.anyAnswer) {
      endRound({ name: raw.replace(/\s+/g, " ").slice(0, 40), points: question.anyAnswerPoints, aliases: [], note: "" })
      return true
    }

    const m = match(raw, question.answers)
    if (m.type === "exact") {
      endRound(m.answer)
      return true
    }
    if (m.type === "suggest" && !tried.current.has(normalize(raw))) {
      setSuggestion({ raw, answer: m.answer })
      return false
    }
    registerMiss(raw)
    return false
  }

  const acceptSuggestion = () => suggestion && endRound(suggestion.answer)
  const rejectSuggestion = () => {
    if (!suggestion) return
    registerMiss(suggestion.raw)
    setSuggestion(null)
  }
  const skip = () => endRound(null, "skip")
  const timeUp = () => endRound(null, "time")

  /** Advance; returns false when the game is over. */
  const next = () => {
    if (isLast) return false
    setQIndex((i) => i + 1)
    resetRound()
    return true
  }

  return {
    runId, qIndex, question, results, sections, misses, suggestion, feedback, roundOver,
    points, floors, lastResult, isLast,
    reset, submit, acceptSuggestion, rejectSuggestion, skip, timeUp, next,
  }
}

export type Game = ReturnType<typeof useGame>
