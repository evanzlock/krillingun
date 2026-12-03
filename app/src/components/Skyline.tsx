import { useMemo, useRef, type CSSProperties } from "react"
import { AnimatePresence, motion } from "framer-motion"

import { cn, seeded } from "@/lib/utils"
import { useElementSize } from "@/hooks/useElementSize"
import { MAX_FLOORS, MILESTONES, TIERS } from "@/game/data"
import type { Section, TierKey } from "@/game/types"

export const FLOOR_H = 28
const LOBBY_H = 44
const GROUND_H = 64
const CAP_H = 4
const TOWER_W = 168
const CRANE_H = 150
const SPIRE_H = 100

const camSpring = { type: "spring", stiffness: 55, damping: 20 } as const

const WIN_SPACING: Record<TierKey, number> = { basic: 20, common: 20, rare: 16, deep: 18, krill: 20 }
const CAP_COLOR: Record<TierKey, string> = {
  basic: "#2b313b",
  common: "#4a1d14",
  rare: "#7dd3fc",
  deep: "#fde7a8",
  krill: "#fbcfe8",
}

const sectionWidth = (i: number) => Math.round(TOWER_W * Math.max(0.62, 1 - i * 0.05))

/* ------------------------------------------------------------------ */

export function Floor({ tier, width, seed, className }: { tier: TierKey; width: number; seed: number; className?: string }) {
  const count = Math.max(3, Math.floor((width - 16) / WIN_SPACING[tier]))
  const rand = seeded(seed * 97 + 13)
  return (
    <div className={cn("floor", `floor-${tier}`, className)} style={{ width }}>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={cn("win", rand() < 0.62 && "lit")} />
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */

type Mode = "idle" | "building" | "done"

interface SkylineProps {
  sections: Section[]
  mode: Mode
  /** Pixels of UI covering the bottom of the scene (e.g. the answer bar). */
  bottomInset?: number
  /** Where the top of the tower sits while building, as a fraction of height from the bottom. */
  anchor?: number
  /** Alternative to anchor: keep the tower top + crane just below this many pixels of top UI. */
  topInset?: number
  /** Zoom out so the whole tower fits. */
  fit?: boolean
  /** Space to keep clear at the top when fitting (for overlaid text). */
  fitTopPad?: number
  className?: string
}

export function Skyline({ sections, mode, bottomInset = 0, anchor = 0.38, topInset, fit = false, fitTopPad = 0, className }: SkylineProps) {
  const ref = useRef<HTMLDivElement>(null)
  const { height } = useElementSize(ref)

  // Stack the sections
  let y = GROUND_H + LOBBY_H
  const layout = sections.map((s, i) => {
    const bottom = y
    const h = s.floors * FLOOR_H + CAP_H
    y += h
    return { ...s, i, bottom, height: h, width: sectionWidth(i) }
  })
  const towerTop = y
  const floors = sections.reduce((n, s) => n + s.floors, 0)
  const topWidth = layout.length ? layout[layout.length - 1].width : TOWER_W

  // Camera: follow the top of the tower, or zoom out to fit it
  let camera = -bottomInset
  let scale = 1
  if (height) {
    if (fit) {
      camera = 0
      scale = Math.min(1, (height - fitTopPad - 24) / (towerTop + (mode === "done" ? SPIRE_H : CRANE_H)))
    } else if (topInset !== undefined) {
      camera = Math.max(-bottomInset, towerTop + CRANE_H - (height - topInset))
    } else {
      camera = Math.max(-bottomInset, towerTop - height * anchor)
    }
  }
  const progress = Math.min(1, floors / Math.max(1, MAX_FLOORS))

  return (
    <div ref={ref} className={cn("absolute inset-0 overflow-hidden", className)} aria-hidden>
      {/* Sky: dusk at street level, deep night as you climb */}
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,#060a1d,#121836_45%,#2a1d44_80%,#3b2148)]" />
      <motion.div
        className="absolute inset-0 bg-[linear-gradient(to_bottom,#010207,#050816_60%,#0b0f24)]"
        animate={{ opacity: progress }}
        transition={{ duration: 1.4 }}
      />
      <Stars opacity={0.35 + progress * 0.65} />
      <div className="absolute right-[12%] top-[16%] size-12 rounded-full bg-amber-50 shadow-[0_0_60px_12px_rgba(254,243,199,0.18)] sm:size-16" />

      {/* Distant city, parallax */}
      <motion.div className="absolute inset-0" style={{ originY: 1 }} animate={{ y: camera * 0.25, scale }} transition={camSpring}>
        <Backdrop layer="far" />
      </motion.div>
      <motion.div className="absolute inset-0" style={{ originY: 1 }} animate={{ y: camera * 0.55, scale }} transition={camSpring}>
        <Backdrop layer="near" />
      </motion.div>

      {/* The world: ground, tower, crane */}
      <motion.div className="absolute inset-0" style={{ originY: 1 }} animate={{ y: camera, scale }} transition={camSpring}>
        <div
          className="absolute inset-x-0 bg-[linear-gradient(to_top,rgba(244,114,182,0.18),rgba(168,85,247,0.08)_45%,transparent)]"
          style={{ bottom: GROUND_H, height: 320 }}
        />
        <Clouds />
        <Milestones />
        <Ground />

        {/* Lobby */}
        <div className="absolute left-1/2" style={{ bottom: GROUND_H }}>
          <Lobby />
        </div>

        {/* Sections */}
        {layout.map((s) => (
          <div key={s.id} className="absolute left-1/2" style={{ bottom: s.bottom }}>
            <div className="-translate-x-1/2 flex flex-col-reverse items-center" style={{ width: s.width }}>
              {Array.from({ length: s.floors }, (_, f) => (
                <motion.div
                  key={f}
                  initial={{ y: -110, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.15 + f * 0.09, type: "spring", stiffness: 260, damping: 22 }}
                >
                  <Floor tier={s.tier} width={s.width} seed={s.id * 100 + f} />
                </motion.div>
              ))}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 + s.floors * 0.09 }}
                style={{ height: CAP_H, width: s.width + 8, background: CAP_COLOR[s.tier] }}
              />
            </div>
          </div>
        ))}

        <Bubbles layout={layout} />

        <AnimatePresence>
          {mode === "done" ? (
            <Spire key="spire" bottom={towerTop} width={topWidth} />
          ) : (
            <Crane key="crane" bottom={towerTop} dropKey={sections.length} />
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function Stars({ opacity }: { opacity: number }) {
  const stars = useMemo(() => {
    const r = seeded(42)
    return Array.from({ length: 90 }, () => ({
      left: r() * 100,
      top: r() * 75,
      size: r() < 0.15 ? 2 : 1,
      twinkle: r() < 0.2,
    }))
  }, [])
  return (
    <motion.div className="absolute inset-0" animate={{ opacity }} transition={{ duration: 1.4 }}>
      {stars.map((s, i) => (
        <span
          key={i}
          className={cn("absolute rounded-full bg-white", s.twinkle && "animate-pulse")}
          style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size }}
        />
      ))}
    </motion.div>
  )
}

function Backdrop({ layer }: { layer: "far" | "near" }) {
  const buildings = useMemo(() => {
    const far = layer === "far"
    const r = seeded(far ? 7 : 19)
    const list: { left: number; width: number; height: number; lit: number; antenna: boolean }[] = []
    for (let x = -3; x < 103; ) {
      const width = (far ? 3 : 4) + r() * (far ? 4 : 6)
      list.push({
        left: x,
        width,
        height: far ? 110 + r() * 190 : 50 + r() * 140,
        lit: far ? 0.12 + r() * 0.14 : 0.2 + r() * 0.2,
        antenna: r() < 0.2,
      })
      x += width + r() * (far ? 0.8 : 2.5)
    }
    return list
  }, [layer])

  const far = layer === "far"
  return (
    <>
      {buildings.map((b, i) => (
        <div
          key={i}
          className="city-windows absolute"
          style={
            {
              left: `${b.left}%`,
              width: `${b.width}%`,
              bottom: -1000,
              height: b.height + GROUND_H + 1000,
              backgroundColor: far ? "#0d1226" : "#141a2e",
              "--lit": b.lit,
            } as CSSProperties
          }
        >
          {b.antenna && (
            <span className="absolute -top-6 left-1/2 h-6 w-px bg-slate-600">
              <span className="absolute -left-[2px] -top-1 size-1.5 animate-pulse rounded-full bg-red-500/80" />
            </span>
          )}
        </div>
      ))}
    </>
  )
}

function Clouds() {
  const clouds = [
    { floors: 12, left: "6%", w: 200 },
    { floors: 24, left: "62%", w: 160 },
    { floors: 38, left: "12%", w: 240 },
    { floors: 54, left: "66%", w: 200 },
    { floors: 70, left: "4%", w: 180 },
  ]
  return (
    <>
      {clouds.map((c, i) => (
        <div
          key={i}
          className="absolute"
          style={{ left: c.left, bottom: GROUND_H + LOBBY_H + c.floors * FLOOR_H, width: c.w, height: 40 }}
        >
          <div className="absolute inset-x-0 bottom-0 h-6 rounded-full bg-slate-300/[0.07] blur-[2px]" />
          <div className="absolute bottom-2 left-[20%] h-8 w-[45%] rounded-full bg-slate-300/[0.07] blur-[2px]" />
        </div>
      ))}
    </>
  )
}

function Milestones() {
  return (
    <>
      {MILESTONES.map((m) => (
        <div
          key={m.floors}
          className="absolute inset-x-0 border-t border-dashed border-white/10"
          style={{ bottom: GROUND_H + LOBBY_H + m.floors * FLOOR_H }}
        >
          <span className="absolute bottom-1.5 left-4 text-[10px] font-medium uppercase tracking-[0.2em] text-slate-500">
            {m.label} · {m.floors} fl
          </span>
        </div>
      ))}
    </>
  )
}

function Ground() {
  const lights = ["12%", "32%", "68%", "88%"]
  return (
    <>
      <div className="absolute inset-x-0" style={{ bottom: -400, height: GROUND_H + 400 }}>
        <div className="absolute inset-x-0 top-0 h-1.5 bg-neutral-600" />
        <div className="absolute inset-x-0 top-1.5 h-5 bg-neutral-800" />
        <div className="absolute inset-x-0 bottom-0 top-[26px] bg-neutral-900" />
        <div className="absolute inset-x-0 top-[44px] h-0.5 bg-[repeating-linear-gradient(90deg,#f59e0b_0_18px,transparent_18px_40px)] opacity-50" />
      </div>
      {lights.map((left) => (
        <div key={left} className="absolute" style={{ left, bottom: GROUND_H - 2 }}>
          <div className="h-12 w-0.5 bg-neutral-500" />
          <div className="absolute -top-0.5 left-0 h-0.5 w-3 bg-neutral-500" />
          <div className="absolute -top-1 left-2 h-1.5 w-2 rounded-sm bg-amber-200 shadow-[0_0_24px_10px_rgba(253,230,138,0.22)]" />
        </div>
      ))}
    </>
  )
}

function Lobby() {
  return (
    <div className="relative -translate-x-1/2" style={{ width: TOWER_W + 16, height: LOBBY_H }}>
      <div className="absolute inset-x-0 top-0 h-1.5 rounded-t-sm bg-amber-400" />
      <div className="absolute inset-x-0 bottom-0 top-1.5 bg-[#1b2030]" />
      <div className="absolute inset-x-3 bottom-0 top-4 flex gap-1">
        <div className="flex-1 bg-amber-100/25" />
        <div className="flex-1 bg-amber-100/25" />
        <div className="w-8 bg-amber-200/70 shadow-[0_0_18px_4px_rgba(253,230,138,0.25)]" />
        <div className="flex-1 bg-amber-100/25" />
        <div className="flex-1 bg-amber-100/25" />
      </div>
      <span className="absolute inset-x-0 top-[7px] text-center text-[7px] font-semibold uppercase leading-none tracking-[0.3em] text-white/70">
        KrilLiNgun
      </span>
    </div>
  )
}

interface LaidOut extends Section {
  i: number
  bottom: number
  height: number
  width: number
}

function Bubbles({ layout }: { layout: LaidOut[] }) {
  const H = 30
  const GAP = 6
  const items = layout.map((s) => ({
    ...s,
    side: s.i % 2 ? ("left" as const) : ("right" as const),
    y: s.bottom + s.height / 2 - H / 2,
    offset: s.width / 2 + 16,
  }))
  for (const side of ["left", "right"] as const) {
    let minY = GROUND_H + 8
    for (const it of items.filter((x) => x.side === side)) {
      it.y = Math.max(it.y, minY)
      minY = it.y + H + GAP
    }
  }
  return (
    <>
      {items.map((it) => {
        const tier = TIERS.find((t) => t.key === it.tier)!
        return (
          <motion.div
            key={it.id}
            className="absolute z-10"
            style={{
              bottom: it.y,
              [it.side]: `calc(50% + ${it.offset}px)`,
              maxWidth: `calc(50% - ${it.offset + 12}px)`,
              transformOrigin: it.side === "right" ? "left center" : "right center",
            }}
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4 + it.floors * 0.09, type: "spring", stiffness: 300, damping: 18 }}
          >
            <div className="relative flex h-[30px] items-center gap-2 rounded-xl border border-neutral-700 bg-neutral-900/90 px-3 backdrop-blur">
              <span className="size-2 shrink-0 rounded-full" style={{ background: tier.color }} />
              <span className="truncate text-xs font-medium text-white">{it.name}</span>
              <span
                className={cn(
                  "absolute top-1/2 size-2.5 -translate-y-1/2 rotate-45 border-neutral-700 bg-neutral-900",
                  it.side === "right" ? "-left-[6px] border-b border-l" : "-right-[6px] border-r border-t"
                )}
              />
            </div>
          </motion.div>
        )
      })}
    </>
  )
}

function Crane({ bottom, dropKey }: { bottom: number; dropKey: number }) {
  return (
    <motion.div
      className="absolute"
      style={{ left: "calc(50% - 70px)", width: 260, height: CRANE_H }}
      initial={{ opacity: 0, bottom }}
      animate={{ opacity: 1, bottom }}
      exit={{ opacity: 0, y: -60, transition: { duration: 0.6 } }}
      transition={{ type: "spring", stiffness: 70, damping: 18 }}
    >
      {/* mast */}
      <div className="lattice-v absolute bottom-0 left-[64px] h-[128px] w-3" />
      {/* operator cab */}
      <div className="absolute bottom-[108px] left-[54px] h-4 w-8 rounded-sm bg-amber-500">
        <div className="absolute right-1 top-1 h-2 w-3 rounded-[2px] bg-sky-200/80" />
      </div>
      {/* jib */}
      <div className="lattice-h absolute bottom-[128px] left-0 h-2.5 w-[260px]" />
      {/* apex + tie rods */}
      <div className="absolute bottom-[138px] left-[66px] h-3 w-2 bg-amber-400" />
      <div className="absolute h-px origin-left bg-amber-300/80" style={{ left: 70, bottom: 149, width: 190, transform: "rotate(3.6deg)" }} />
      <div className="absolute h-px origin-right bg-amber-300/80" style={{ left: 0, bottom: 149, width: 70, transform: "rotate(-9deg)" }} />
      <span className="absolute bottom-[149px] left-[67px] size-1.5 animate-pulse rounded-full bg-red-500 shadow-[0_0_8px_2px_rgba(239,68,68,0.6)]" />
      {/* counterweight */}
      <div className="absolute bottom-[113px] left-1 h-3.5 w-8 rounded-sm bg-neutral-500" />
      {/* trolley, cable, hook */}
      <div className="absolute bottom-[124px] left-[196px] h-1.5 w-4 rounded-sm bg-neutral-300" />
      <motion.div
        key={dropKey}
        className="absolute left-[203px] w-px bg-neutral-300"
        style={{ top: CRANE_H - 124 }}
        initial={{ height: 20 }}
        animate={{ height: [20, 78, 20] }}
        transition={{ duration: 1.5, ease: "easeInOut" }}
      >
        <div className="absolute -bottom-2.5 -left-[4px] h-2.5 w-[9px] rounded-sm bg-amber-500" />
      </motion.div>
    </motion.div>
  )
}

function Spire({ bottom, width }: { bottom: number; width: number }) {
  return (
    <div className="absolute left-1/2" style={{ bottom }}>
      <motion.div
        className="-translate-x-1/2 flex flex-col items-center"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.9, ease: "easeOut" }}
      >
        <span className="size-2 animate-pulse rounded-full bg-red-500 shadow-[0_0_12px_3px_rgba(239,68,68,0.7)]" />
        <div className="h-16 w-1 bg-gradient-to-b from-neutral-300 to-neutral-500" />
        <div className="h-4 rounded-t-md bg-gradient-to-b from-neutral-300 to-neutral-500" style={{ width: width * 0.35 }} />
        <div className="h-5 bg-gradient-to-b from-neutral-400 to-neutral-600" style={{ width: width * 0.65 }} />
      </motion.div>
    </div>
  )
}
