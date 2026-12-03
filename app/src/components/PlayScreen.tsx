import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowRight, Check, ChevronsUp, Hammer, Lightbulb, Ruler, SkipForward, Star, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { GAME } from "@/game/config"
import { floorsFor, metersFor, QUESTIONS, REGULAR_COUNT, TIERS, tierOf } from "@/game/data"
import type { Game } from "@/game/useGame"
import { useCountdown } from "@/hooks/useCountdown"
import { useHeight, useMediaQuery } from "@/hooks/useMediaQuery"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { AnimatedNumber, Eyebrow, TierBadge } from "@/components/shared"
import { Skyline } from "@/components/Skyline"

const BAR_H = 120
const HUD_H = 116 // space the top HUD occupies on phones
const TOTAL_MS = GAME.secondsPerQuestion * 1000

const cardMotion = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
  transition: { duration: 0.35, ease: "easeOut" },
} as const

export function PlayScreen({ game, player, onFinish }: { game: Game; player: string; onFinish: () => void }) {
  const [value, setValue] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)
  const q = game.question

  const running = !game.roundOver && !game.suggestion
  const remaining = useCountdown(TOTAL_MS, running, `${game.runId}-${game.qIndex}`, game.timeUp)

  // On phones the result card docks at the bottom, and the camera frames the
  // construction in the space between the HUD and the card.
  const isMobile = useMediaQuery("(max-width: 639px)")
  const [resultEl, setResultEl] = useState<HTMLDivElement | null>(null)
  const resultH = useHeight(resultEl)
  const docked = isMobile && game.roundOver

  useEffect(() => setValue(""), [game.qIndex])
  useEffect(() => {
    if (running) inputRef.current?.focus()
  }, [running, game.qIndex])

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (game.submit(value)) setValue("")
    else inputRef.current?.select()
  }
  const next = () => {
    if (!game.next()) onFinish()
  }

  const label = q.anyAnswer ? "Bonus round" : `Category ${game.qIndex + 1} of ${REGULAR_COUNT}`

  return (
    <div className="fixed inset-0 overflow-hidden bg-neutral-950">
      <Skyline
        sections={game.sections}
        mode="building"
        bottomInset={docked ? (resultH || 320) + 8 : BAR_H}
        topInset={docked ? HUD_H : undefined}
      />

      {/* HUD */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6">
        <div className="mx-auto flex max-w-5xl items-start justify-between gap-3">
          <HudStat icon={<Ruler className="size-3" />} label="Height">
            <AnimatedNumber value={metersFor(game.floors)} />
            <span className="ml-0.5 text-base text-slate-400">m</span>
          </HudStat>

          <div className="flex min-w-0 flex-col items-center gap-2 pt-3">
            <Pips game={game} />
            <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">{label}</span>
            <span className="max-w-[40vw] truncate text-[10px] uppercase tracking-[0.2em] text-slate-500">Builder · {player}</span>
          </div>

          <HudStat icon={<Star className="size-3" />} label="Score" align="right">
            <AnimatedNumber value={game.points} />
          </HudStat>
        </div>
      </div>

      {/* Result: docked to the bottom on phones, under the HUD on larger screens */}
      <div
        ref={setResultEl}
        className={cn(
          "absolute inset-x-0 z-20",
          docked ? "bottom-0 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]" : "top-32 px-4"
        )}
      >
        <AnimatePresence>
          {game.roundOver && <ResultCard key={`result-${game.qIndex}`} game={game} onNext={next} compact={isMobile} />}
        </AnimatePresence>
      </div>

      {/* Prompt */}
      <div className="absolute inset-x-0 top-[7.5rem] z-10 px-4 sm:top-32">
        <AnimatePresence>
          {!game.roundOver && (
            <motion.div
              key={`prompt-${game.qIndex}`}
              {...cardMotion}
              className="mx-auto max-w-xl rounded-xl border border-white/10 bg-neutral-950/70 p-6 text-center backdrop-blur-md sm:p-8"
            >
              <Eyebrow>{label}</Eyebrow>
              <h2 className="mt-3 text-2xl font-bold sm:text-3xl">{q.prompt}</h2>
              {q.description && <p className="mt-3 text-sm text-slate-400 sm:text-base">{q.description}</p>}
              {!q.anyAnswer && (
                <p className="mt-5 inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
                  <ChevronsUp className="size-4 text-amber-400" /> rarer answers build higher
                  <ChevronsUp className="size-4 text-amber-400" />
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Answer bar */}
      <AnimatePresence>
        {!game.roundOver && (
          <motion.div
            key="bar"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-neutral-950 via-neutral-950/90 to-transparent px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-10"
          >
            <div className="mx-auto max-w-2xl">
              <AnimatePresence>
                {game.suggestion && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-neutral-950/90 p-4 backdrop-blur"
                  >
                    <p className="text-white">
                      Did you mean <span className="font-semibold text-amber-300">{game.suggestion.answer.name}</span>?
                    </p>
                    <div className="flex gap-2">
                      <Button size="sm" autoFocus onClick={game.acceptSuggestion}>
                        <Check /> Yes
                      </Button>
                      <Button size="sm" variant="outline" onClick={game.rejectSuggestion}>
                        <X /> No
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="mb-3 flex min-h-6 flex-wrap items-center gap-2">
                {game.feedback > 0 && (
                  <motion.span
                    key={game.feedback}
                    initial={{ x: 0 }}
                    animate={{ x: [0, -6, 6, -4, 4, 0] }}
                    transition={{ duration: 0.35 }}
                    className="text-sm font-medium text-rose-400"
                  >
                    Try again
                  </motion.span>
                )}
                {game.misses.map((m) => (
                  <span key={m} className="rounded-md border border-neutral-800 px-2 py-0.5 text-xs text-slate-500 line-through">
                    {m}
                  </span>
                ))}
              </div>

              <form onSubmit={onSubmit} className="flex items-center gap-3">
                <TimerRing remaining={remaining} />
                <div className="relative min-w-0 flex-1">
                  <Input
                    ref={inputRef}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    placeholder="Type one answer…"
                    aria-label="Your answer"
                    disabled={!!game.suggestion}
                    autoComplete="off"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="go"
                  />
                  <div className="absolute inset-x-3 -bottom-2 h-0.5 overflow-hidden rounded-full bg-neutral-800">
                    <div
                      className={cn("h-full transition-[width] duration-100 ease-linear", remaining <= 10000 ? "bg-rose-400" : "bg-amber-400")}
                      style={{ width: `${(remaining / TOTAL_MS) * 100}%` }}
                    />
                  </div>
                </div>
                <Button type="submit" size="lg" disabled={!!game.suggestion} className="px-4 sm:px-6">
                  <Hammer /> <span className="hidden sm:inline">Build</span>
                </Button>
                <Button type="button" variant="ghost" size="icon" onClick={game.skip} title="Skip category" aria-label="Skip category">
                  <SkipForward />
                </Button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function HudStat({ icon, label, align = "left", children }: { icon: ReactNode; label: string; align?: "left" | "right"; children: ReactNode }) {
  return (
    <div
      className={cn(
        "min-w-[92px] rounded-xl border border-white/10 bg-neutral-950/70 px-4 py-3 backdrop-blur sm:min-w-[120px] sm:px-5",
        align === "right" && "text-right"
      )}
    >
      <p className={cn("flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-slate-500", align === "right" && "justify-end")}>
        {icon} {label}
      </p>
      <p className="mt-1 font-heading text-2xl font-bold tracking-tight text-white sm:text-3xl">{children}</p>
    </div>
  )
}

function Pips({ game }: { game: Game }) {
  return (
    <div className="flex gap-1.5">
      {QUESTIONS.map((q, i) => {
        // Keep bonus rounds hidden until reached
        if (q.anyAnswer && i > game.qIndex) return null
        const r = game.results[i]
        const color = r?.answer ? tierOf(r.points).color : undefined
        return (
          <span
            key={i}
            className={cn(
              "h-2.5 w-4 rounded-sm transition-all duration-200 sm:w-5",
              r ? (r.answer ? "" : "bg-neutral-700") : i === game.qIndex ? "bg-amber-400" : "bg-neutral-800"
            )}
            style={color ? { background: color } : undefined}
          />
        )
      })}
    </div>
  )
}

function TimerRing({ remaining }: { remaining: number }) {
  const low = remaining <= 10000
  const color = low ? "#fb7185" : "#fbbf24"
  return (
    <div
      className="relative grid size-12 shrink-0 place-items-center rounded-full"
      style={{ background: `conic-gradient(${color} ${(remaining / TOTAL_MS) * 360}deg, #262626 0deg)` }}
      role="timer"
      aria-label={`${Math.ceil(remaining / 1000)} seconds left`}
    >
      <div className="absolute inset-[3px] rounded-full bg-neutral-950" />
      <span className={cn("relative font-heading text-base font-bold tabular-nums", low ? "text-rose-400" : "text-white")}>
        {Math.ceil(remaining / 1000)}
      </span>
    </div>
  )
}

function TierMeter({ points }: { points: number }) {
  const tier = tierOf(points)
  return (
    <div className="mt-5 flex gap-1.5">
      {[...TIERS].reverse().map((t) => (
        <div
          key={t.key}
          className={cn(
            "flex-1 rounded-md border py-1 text-center text-[11px] font-semibold tabular-nums transition-all duration-200",
            t.points <= points ? "border-transparent text-neutral-950" : "border-neutral-800 text-slate-500"
          )}
          style={t.points <= points ? { background: tier.color } : undefined}
        >
          {t.points}
        </div>
      ))}
    </div>
  )
}

function ResultCard({ game, onNext, compact = false }: { game: Game; onNext: () => void; compact?: boolean }) {
  const r = game.lastResult
  const q = game.question
  if (!r) return null
  const sorted = [...q.answers].sort((a, b) => b.points - a.points)

  return (
    <motion.div
      initial={{ opacity: 0, y: compact ? 40 : 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: compact ? 40 : -12 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className={cn(
        "mx-auto max-w-xl rounded-xl border border-white/10 bg-neutral-950/85 text-center backdrop-blur-md",
        compact ? "p-5 [&_h2]:mt-2 [&_h2]:text-2xl" : "p-6 sm:p-8"
      )}
    >
      {r.answer ? (
        (() => {
          const tier = tierOf(r.answer.points)
          const rarer = sorted.filter((a) => a.points > r.answer!.points).slice(0, 3).map((a) => a.name)
          return (
            <>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <TierBadge tier={tier} />
                <span className="text-sm italic text-slate-400">{tier.speech}</span>
              </div>
              <h2 className="mt-4 text-3xl font-bold sm:text-4xl">{r.answer.name}</h2>
              <p className="mt-2 text-slate-400">
                <span className="font-semibold text-white">+{r.answer.points} points</span> · {floorsFor(r.answer.points)} floors of{" "}
                {tier.style.toLowerCase()}
              </p>
              {!compact && <TierMeter points={r.answer.points} />}
              {r.answer.note && (
                <p className="mt-4 flex gap-3 rounded-xl border border-neutral-800 bg-neutral-900/60 p-4 text-left text-sm text-slate-400">
                  <Lightbulb className="mt-0.5 size-4 shrink-0 text-amber-400" /> {r.answer.note}
                </p>
              )}
              <p className="mt-4 text-sm text-slate-400">
                {q.anyAnswer
                  ? "Every answer is a winner on a day like today."
                  : rarer.length
                    ? `Even rarer: ${rarer.join(", ")}.`
                    : "Nothing on the list is rarer. Perfect pick!"}
              </p>
            </>
          )
        })()
      ) : (
        <>
          <Badge variant="outline">0 points</Badge>
          <h2 className="mt-4 text-3xl font-bold sm:text-4xl">{r.reason === "time" ? "Time's up!" : "Skipped"}</h2>
          <p className="mt-3 text-sm text-slate-400">
            {q.anyAnswer || !sorted[0]
              ? `Any answer would have scored ${q.anyAnswerPoints} points!`
              : `The rarest answer was ${sorted[0].name} (${sorted[0].points} points).`}
          </p>
          {!q.anyAnswer && sorted[0]?.note && (
            <p className="mt-4 flex gap-3 rounded-xl border border-neutral-800 bg-neutral-900/60 p-4 text-left text-sm text-slate-400">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-amber-400" /> {sorted[0].note}
            </p>
          )}
        </>
      )}

      <Button autoFocus size="lg" className={compact ? "mt-4 w-full" : "mt-6"} onClick={onNext}>
        {game.isLast ? "See your building" : "Next category"} <ArrowRight />
      </Button>
    </motion.div>
  )
}
