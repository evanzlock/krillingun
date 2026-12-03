import { useRef, useState, type FormEvent } from "react"
import {
  AudioLines,
  Building2,
  ChevronDown,
  Hammer,
  HardHat,
  Heart,
  Infinity as InfinityIcon,
  LayoutGrid,
  Layers,
  PencilRuler,
  Plus,
  SpellCheck,
  Timer,
  TrendingUp,
  Trophy,
  User,
} from "lucide-react"

import { GAME } from "@/game/config"
import { REGULAR_COUNT, TIERS } from "@/game/data"
import { Leaderboard } from "@/game/leaderboard"
import { useLeaderboard } from "@/hooks/useLeaderboard"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Eyebrow, FadeIn, LeaderboardList } from "@/components/shared"
import { Floor, Skyline } from "@/components/Skyline"

export function HomeScreen({ initialName, onStart }: { initialName: string; onStart: (name: string) => void }) {
  const [name, setName] = useState(initialName)
  const [error, setError] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)
  const board = useLeaderboard()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const clean = name.replace(/\s+/g, " ").trim().slice(0, 20)
    if (!clean) {
      setError("Enter your name to get on the leaderboard.")
      inputRef.current?.focus()
      return
    }
    onStart(clean)
  }

  const scrollToStart = () => {
    document.getElementById("start")?.scrollIntoView({ behavior: "smooth", block: "center" })
    setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 600)
  }

  return (
    <main>
      {/* ---------------- Hero ---------------- */}
      <section className="relative h-[100svh] min-h-[640px] overflow-hidden">
        <Skyline sections={[]} mode="idle" anchor={0.3} />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent from-75% to-neutral-950" />

        <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center px-6 py-24 text-center">
          <FadeIn>
            <Badge variant="outline" className="bg-neutral-950/50 px-3 py-1 backdrop-blur">
              <Building2 /> {GAME.projectLabel}
            </Badge>
          </FadeIn>
          <FadeIn delay={0.1}>
            <h1 className="mt-6 text-6xl font-extrabold tracking-tighter sm:text-8xl">{GAME.title}</h1>
          </FadeIn>
          <FadeIn delay={0.2}>
            <p className="mt-6 max-w-xl text-base text-slate-400 sm:text-lg">{GAME.description}</p>
          </FadeIn>
          <FadeIn delay={0.3}>
            <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-slate-400">
              <span className="inline-flex items-center gap-2">
                <LayoutGrid className="size-4 text-amber-400" /> {REGULAR_COUNT} categories
              </span>
              <span className="inline-flex items-center gap-2">
                <Timer className="size-4 text-amber-400" /> {GAME.secondsPerQuestion} seconds each
              </span>
              <span className="inline-flex items-center gap-2">
                <TrendingUp className="size-4 text-amber-400" /> rarer answers build higher
              </span>
            </div>
          </FadeIn>
          <FadeIn delay={0.4}>
            <Button size="lg" className="mt-10" onClick={scrollToStart}>
              <HardHat /> Break ground
            </Button>
          </FadeIn>
        </div>

        <button
          onClick={scrollToStart}
          className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2 rounded-xl p-2 text-slate-500 transition-all duration-200 hover:text-white"
          aria-label="Scroll to start"
        >
          <ChevronDown className="size-6 animate-bounce" />
        </button>
      </section>

      {/* ---------------- Bento ---------------- */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <FadeIn className="mb-12 max-w-2xl">
          <Eyebrow>Site office</Eyebrow>
          <h2 className="mt-3 text-3xl font-bold sm:text-4xl">Before you build</h2>
          <p className="mt-4 text-slate-400">
            Sign the site log, then name the most obscure answers you can. Common answers lay concrete; one-in-a-{GAME.title}{" "}
            answers crown your tower.
          </p>
        </FadeIn>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-flow-dense lg:grid-cols-4">
          {/* Start */}
          <FadeIn className="md:col-span-2 lg:row-span-2">
            <Card id="start" className="h-full justify-between">
              <CardHeader className="gap-4">
                <div className="grid size-12 place-items-center rounded-xl border border-neutral-800 bg-amber-400/10 text-amber-400">
                  <HardHat className="size-6" />
                </div>
                <h3 className="text-2xl font-bold sm:text-3xl">How well do you know {GAME.subjectName}?</h3>
                <CardDescription className="text-base">Sign the site log to get on the leaderboard.</CardDescription>
              </CardHeader>

              <form onSubmit={submit} noValidate className="flex flex-col gap-3">
                <label htmlFor="player-name" className="text-sm font-medium text-white">
                  Your name
                </label>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Input
                    id="player-name"
                    ref={inputRef}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value)
                      if (error) setError("")
                    }}
                    maxLength={20}
                    placeholder="Enter your name"
                    autoComplete="nickname"
                    spellCheck={false}
                    enterKeyHint="go"
                  />
                  <Button type="submit" size="lg">
                    <Hammer /> Break ground
                  </Button>
                </div>
                {error && <p className="text-sm text-rose-400">{error}</p>}
              </form>
            </Card>
          </FadeIn>

          {/* Couple */}
          <FadeIn className="md:col-span-2" delay={0.05}>
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="size-4 text-rose-400" /> The couple
                </CardTitle>
              </CardHeader>
              <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
                {GAME.couple.map((p, i) => {
                  const Icon = /architect/i.test(p.role ?? "") ? PencilRuler : /speech|language/i.test(p.role ?? "") ? AudioLines : User
                  return (
                    <div key={p.name} className={i === 1 ? "sm:order-3" : ""}>
                      <div className="flex h-full items-center gap-4 rounded-xl border border-neutral-800 bg-neutral-950/40 p-6 transition-all duration-200 hover:border-neutral-700">
                        <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-neutral-800 text-sky-300">
                          <Icon className="size-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-heading text-xl font-bold tracking-tight text-white">{p.name}</p>
                          {p.ipa && <p className="font-ipa text-lg text-sky-300">/{p.ipa}/</p>}
                          {p.role && <p className="text-sm text-slate-400">{p.role}</p>}
                        </div>
                      </div>
                    </div>
                  )
                })}
                <div className="hidden justify-center sm:order-2 sm:flex">
                  <Plus className="size-5 text-slate-500" />
                </div>
              </div>
            </Card>
          </FadeIn>

          {/* How it works */}
          <FadeIn delay={0.1}>
            <Card className="h-full">
              <CardHeader>
                <CardTitle>How it works</CardTitle>
              </CardHeader>
              <CardContent>
                {[
                  { icon: Timer, text: `${GAME.secondsPerQuestion} seconds per category` },
                  { icon: InfinityIcon, text: "Guess as many times as you like" },
                  { icon: SpellCheck, text: "Typos are fine. We'll ask." },
                  { icon: TrendingUp, text: "Rarer answers build higher" },
                ].map(({ icon: Icon, text }) => (
                  <div key={text} className="flex items-start gap-3 text-sm">
                    <Icon className="mt-0.5 size-4 shrink-0 text-amber-400" />
                    <span>{text}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </FadeIn>

          {/* Leaderboard */}
          <FadeIn className="lg:row-span-2" delay={0.15}>
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="size-4 text-amber-400" /> Top builders
                </CardTitle>
                {!Leaderboard.isShared && <CardDescription>Saved on this device only.</CardDescription>}
              </CardHeader>
              <LeaderboardList rows={board.rows} loading={board.loading} error={board.error} />
            </Card>
          </FadeIn>

          {/* Materials */}
          <FadeIn className="md:col-span-2 lg:col-span-3" delay={0.2}>
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Layers className="size-4 text-amber-400" /> Building materials
                </CardTitle>
                <CardDescription>Every 10 points adds a floor. Rarer answers use finer materials.</CardDescription>
              </CardHeader>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {[...TIERS].reverse().map((t) => (
                  <div
                    key={t.key}
                    className="flex flex-col items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-950/40 p-6 text-center transition-all duration-200 hover:border-neutral-700"
                  >
                    <div className="flex flex-col-reverse overflow-hidden rounded-md">
                      {[0, 1, 2].map((f) => (
                        <Floor key={f} tier={t.key} width={88} seed={t.points * 10 + f} />
                      ))}
                    </div>
                    <div>
                      <p className="font-heading text-2xl font-bold tracking-tight text-white">{t.points}</p>
                      <p className="text-sm font-medium text-white">{t.label}</p>
                      <p className="text-sm italic text-slate-400">{t.speech}</p>
                      <p className="mt-1 text-xs text-slate-500">{t.style}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </FadeIn>
        </div>
      </section>

      <footer className="border-t border-neutral-900 px-6 py-12 text-center text-sm text-slate-500">
        Built with love for {GAME.couple.map((p) => p.name).join(" + ")}
      </footer>
    </main>
  )
}
