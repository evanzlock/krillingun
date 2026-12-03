import { useCallback, useEffect, useState } from "react"

import { Leaderboard, type ScoreEntry } from "@/game/leaderboard"

export function useLeaderboard(autoLoad = true) {
  const [rows, setRows] = useState<ScoreEntry[]>([])
  const [loading, setLoading] = useState(autoLoad)
  const [error, setError] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(false)
    try {
      setRows(await Leaderboard.top())
    } catch (e) {
      console.error(e)
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (autoLoad) refresh()
  }, [autoLoad, refresh])

  return { rows, loading, error, refresh, setRows, setLoading }
}
