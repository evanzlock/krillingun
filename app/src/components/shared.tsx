import { useEffect, useRef, type ReactNode } from "react"
import { animate, motion } from "framer-motion"
import { Crown } from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import type { Tier } from "@/game/data"
import type { ScoreEntry } from "@/game/leaderboard"

/** Fade in with a slight upward slide when scrolled into view. */
export function FadeIn({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode
  delay?: number
  className?: string
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.6, delay, ease: [0.21, 0.47, 0.32, 0.98] }}
    >
      {children}
    </motion.div>
  )
}

/** Counts smoothly from the previous value to the new one. */
export function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const prev = useRef(value)
  useEffect(() => {
    const controls = animate(prev.current, value, {
      duration: 0.9,
      ease: "easeOut",
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = String(Math.round(v))
      },
    })
    prev.current = value
    return () => controls.stop()
  }, [value])
  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {value}
    </span>
  )
}

export function TierBadge({ tier, className }: { tier: Tier; className?: string }) {
  return (
    <Badge className={className}>
      <span className="size-2 rounded-full" style={{ background: tier.color }} />
      {tier.label}
    </Badge>
  )
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("text-xs font-medium uppercase tracking-[0.25em] text-amber-400", className)}>{children}</p>
  )
}

export function LeaderboardList({
  rows,
  loading,
  error,
  highlightId,
}: {
  rows: ScoreEntry[]
  loading?: boolean
  error?: boolean
  highlightId?: ScoreEntry["id"]
}) {
  if (loading) return <p className="py-6 text-sm text-slate-500">Loading…</p>
  if (error) return <p className="py-6 text-sm text-slate-500">Couldn't load the leaderboard.</p>
  if (!rows.length) return <p className="py-6 text-sm text-slate-500">No scores yet. Be the first to build.</p>
  return (
    <ol className="flex flex-col">
      {rows.map((r, i) => (
        <li
          key={r.id}
          className={cn(
            "flex items-center gap-3 border-b border-neutral-800/70 py-3 last:border-0",
            String(r.id) === String(highlightId) && "-mx-3 rounded-xl border-transparent bg-amber-400/10 px-3"
          )}
        >
          <span className="w-6 text-sm font-semibold tabular-nums text-slate-500">
            {i === 0 ? <Crown className="size-4 text-amber-400" /> : i + 1}
          </span>
          <span className="min-w-0 flex-1 truncate font-medium text-white">{r.name}</span>
          <span className="text-xs tabular-nums text-slate-500">{r.floors} fl</span>
          <span className="w-12 text-right font-semibold tabular-nums text-white">{r.points}</span>
        </li>
      ))}
    </ol>
  )
}
