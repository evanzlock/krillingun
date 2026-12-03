import { useEffect, useRef, useState } from "react"

/**
 * Countdown that can pause and resume without losing time.
 * Changing resetKey restarts it from the full duration.
 */
export function useCountdown(durationMs: number, running: boolean, resetKey: unknown, onExpire: () => void) {
  const [remaining, setRemaining] = useState(durationMs)
  const remainingRef = useRef(durationMs)
  const expireRef = useRef(onExpire)

  useEffect(() => {
    expireRef.current = onExpire
  })

  useEffect(() => {
    remainingRef.current = durationMs
    setRemaining(durationMs)
  }, [resetKey, durationMs])

  useEffect(() => {
    if (!running || remainingRef.current <= 0) return
    const start = performance.now()
    const startRemaining = remainingRef.current
    const id = setInterval(() => {
      const left = Math.max(0, startRemaining - (performance.now() - start))
      remainingRef.current = left
      setRemaining(left)
      if (left <= 0) {
        clearInterval(id)
        expireRef.current()
      }
    }, 100)
    return () => clearInterval(id)
  }, [running, resetKey])

  return remaining
}
