import { useEffect, useState } from "react"
import { Building2, Check, Copy, ListChecks, RotateCcw, Trophy, UserPen } from "lucide-react"

import { GAME } from "@/game/config"
import { MAX_TOTAL, metersFor, rankFor, tierOf } from "@/game/data"
import { Leaderboard, type ScoreEntry } from "@/game/leaderboard"
import type { Game } from "@/game/useGame"
import { useLeaderboard } from "@/hooks/useLeaderboard"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { AnimatedNumber, Eyebrow, FadeIn, LeaderboardList } from "@/components/shared"
import { Skyline } from "@/components/Skyline"

// Guards against double submission (React StrictMode runs effects twice in dev).
const submittedRuns = new Set<number>()

export function EndScreen({
  game,
  player,
  onAgain,
  onHome,
}: {
  game: Game
  player: string
  onAgain: () => void
  onHome: () => void
}) {
  const board = useLeaderboard(false)
  const [saved, setSaved] = useState<ScoreEntry | null>(null)
  const [rank, setRank] = useState<number | null>(null)
  const [status, setStatus] = useState<"saving" | "saved" | "error">("saving")
  const [copied, setCopied] = useState(false)

  const metres = metersFor(game.floors)
  const title = rankFor(game.points)

  useEffect(() => {
    if (submittedRuns.has(game.runId)) return
    submittedRuns.add(game.runId)
    ;(async () => {
      try {
        const entry = await Leaderboard.submit({ name: player, points: game.points, floors: game.floors })
        setSaved(entry)
        await board.refresh()
        setRank(await Leaderboard.rankOf(entry))
        setStatus("saved")
      } catch (e) {
        console.error(e)
        setStatus("error")
        board.refresh()
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.runId])

  const copy = async () => {
    const lines = game.results.map(
      (r, i) => `${r.answer ? tierOf(r.points).emoji : "⬛"} ${i + 1}. ${r.answer ? r.answer.name : "—"} (+${r.points})`
    )
    const text = `${GAME.title}: ${game.points} points, ${game.floors} floors\n${lines.join("\n")}`
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const ta = document.createElement("textarea")
      ta.value = text
      document.body.append(ta)
      ta.select()
      document.execCommand("copy")
      ta.remove()
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <main>
      {/* Finished tower */}
      <section className="relative h-[80svh] min-h-[560px] overflow-hidden">
        <Skyline sections={game.sections} mode="done" fit fitTopPad={250} />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent from-80% to-neutral-950" />
        <div className="relative z-10 mx-auto max-w-3xl px-6 pt-16 text-center sm:pt-20">
          <FadeIn>
            <Eyebrow>Topped out</Eyebrow>
          </FadeIn>
          <FadeIn delay={0.1}>
            <h1 className="mt-4 text-5xl font-extrabold tracking-tighter sm:text-7xl">
              <AnimatedNumber value={game.points} /> points
            </h1>
          </FadeIn>
          <FadeIn delay={0.2}>
            <p className="mt-4 text-slate-400">
              {game.floors} floors · {metres} m · {title}
            </p>
          </FadeIn>
        </div>
      </section>

      {/* Results bento */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-flow-dense lg:grid-cols-4">
          {/* Score */}
          <FadeIn className="md:col-span-2">
            <Card className="h-full">
              <CardHeader className="gap-4">
                <div className="grid size-12 place-items-center rounded-xl border border-neutral-800 bg-amber-400/10 text-amber-400">
                  <Building2 className="size-6" />
                </div>
                <h2 className="text-2xl font-bold sm:text-3xl">
                  {player}, you built a {title.toLowerCase()}.
                </h2>
              </CardHeader>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Points", value: game.points },
                  { label: "Floors", value: game.floors },
                  { label: "Metres", value: metres },
                ].map((s) => (
                  <div key={s.label} className="rounded-xl border border-neutral-800 bg-neutral-950/40 p-4">
                    <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-500">{s.label}</p>
                    <p className="mt-1 font-heading text-2xl font-bold tracking-tight text-white">
                      <AnimatedNumber value={s.value} />
                    </p>
                  </div>
                ))}
              </div>
              <div>
                <div className="h-1.5 overflow-hidden rounded-full bg-neutral-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 to-pink-400 transition-all duration-700"
                    style={{ width: `${MAX_TOTAL ? (game.points / MAX_TOTAL) * 100 : 0}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-500">Out of a possible {MAX_TOTAL} points</p>
              </div>
              <CardFooter>
                <Button onClick={onAgain}>
                  <RotateCcw /> Build again
                </Button>
                <Button variant="outline" onClick={copy}>
                  {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy result"}
                </Button>
                <Button variant="ghost" onClick={onHome}>
                  <UserPen /> Change name
                </Button>
              </CardFooter>
            </Card>
          </FadeIn>

          {/* Leaderboard */}
          <FadeIn className="md:col-span-2 lg:row-span-2" delay={0.1}>
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="size-4 text-amber-400" /> Top builders
                </CardTitle>
                <CardDescription>
                  {status === "saving" && "Saving your score…"}
                  {status === "saved" && rank && (
                    <span className="font-medium text-white">
                      {player}, you placed #{rank}.
                    </span>
                  )}
                  {status === "error" && "Couldn't save your score. Check your connection."}
                  {!Leaderboard.isShared && " Saved on this device only."}
                </CardDescription>
              </CardHeader>
              <LeaderboardList rows={board.rows} loading={board.loading && !board.rows.length} error={board.error} highlightId={saved?.id} />
            </Card>
          </FadeIn>

          {/* Summary */}
          <FadeIn className="md:col-span-2" delay={0.2}>
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ListChecks className="size-4 text-amber-400" /> Your floors
                </CardTitle>
              </CardHeader>
              <ol className="flex flex-col">
                {game.results.map((r, i) => {
                  const tier = r.answer ? tierOf(r.points) : null
                  return (
                    <li key={i} className="flex items-center gap-4 border-b border-neutral-800/70 py-3 last:border-0">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs text-slate-500">{r.question.prompt}</p>
                        <p className="truncate font-medium text-white">
                          {r.answer ? r.answer.name : r.reason === "time" ? "Time's up" : "Skipped"}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-neutral-800 px-2 py-0.5 text-xs font-semibold tabular-nums text-white">
                        {tier && <span className="size-2 rounded-full" style={{ background: tier.color }} />}+{r.points}
                      </span>
                    </li>
                  )
                })}
              </ol>
            </Card>
          </FadeIn>
        </div>
      </section>
    </main>
  )
}
