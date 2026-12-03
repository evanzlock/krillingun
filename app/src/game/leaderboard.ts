/*
 * Leaderboard storage. Configure in config.ts -> GAME.leaderboard.
 *   provider "local"     scores saved in this browser only (testing)
 *   provider "supabase"  shared online board (see supabase/setup.sql)
 */
import { GAME } from "./config"

export interface ScoreEntry {
  id: string | number
  name: string
  points: number
  floors: number
  created_at: string
}
type NewScore = Pick<ScoreEntry, "name" | "points" | "floors">

const cfg = GAME.leaderboard

const byScore = (a: ScoreEntry, b: ScoreEntry) =>
  b.points - a.points || String(a.created_at).localeCompare(String(b.created_at))

/* ---------------- local ---------------- */
const LOCAL_KEY = "krillingun-scores"
function readLocal(): ScoreEntry[] {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]")
  } catch {
    return []
  }
}
const local = {
  async submit(entry: NewScore): Promise<ScoreEntry> {
    const saved: ScoreEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      created_at: new Date().toISOString(),
      ...entry,
    }
    const all = readLocal()
    all.push(saved)
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(all))
    } catch {
      /* storage blocked */
    }
    return saved
  },
  async top(limit: number) {
    return readLocal().sort(byScore).slice(0, limit)
  },
  async rankOf(entry: ScoreEntry) {
    return readLocal().sort(byScore).findIndex((e) => e.id === entry.id) + 1
  },
}

/* ---------------- Supabase ---------------- */
const headers = (extra: Record<string, string> = {}) => ({
  apikey: cfg.supabaseAnonKey,
  Authorization: `Bearer ${cfg.supabaseAnonKey}`,
  "Content-Type": "application/json",
  ...extra,
})
const url = (query = "") => `${cfg.supabaseUrl.replace(/\/$/, "")}/rest/v1/${cfg.table}${query}`

const supabase = {
  async submit(entry: NewScore): Promise<ScoreEntry> {
    const res = await fetch(url(), {
      method: "POST",
      headers: headers({ Prefer: "return=representation" }),
      body: JSON.stringify(entry),
    })
    if (!res.ok) throw new Error(`Save failed: ${res.status}`)
    return (await res.json())[0]
  },
  async top(limit: number): Promise<ScoreEntry[]> {
    const res = await fetch(url(`?select=id,name,points,floors,created_at&order=points.desc,created_at.asc&limit=${limit}`), {
      headers: headers(),
    })
    if (!res.ok) throw new Error(`Load failed: ${res.status}`)
    return res.json()
  },
  async rankOf(entry: ScoreEntry) {
    const ahead = `or=(points.gt.${entry.points},and(points.eq.${entry.points},created_at.lt.${encodeURIComponent(entry.created_at)}))`
    const res = await fetch(url(`?select=id&${ahead}`), { method: "HEAD", headers: headers({ Prefer: "count=exact" }) })
    if (!res.ok) throw new Error(`Rank failed: ${res.status}`)
    return Number((res.headers.get("Content-Range") || "").split("/")[1]) + 1
  },
}

const useSupabase = cfg.provider === "supabase" && !!cfg.supabaseUrl && !!cfg.supabaseAnonKey
if (cfg.provider === "supabase" && !useSupabase) {
  console.warn("Leaderboard: provider is 'supabase' but URL/key are missing. Falling back to local.")
}
const impl = useSupabase ? supabase : local

export const Leaderboard = {
  isShared: useSupabase,
  size: cfg.size,
  submit: (e: NewScore) => impl.submit(e),
  top: (n = cfg.size) => impl.top(n),
  rankOf: (e: ScoreEntry) => impl.rankOf(e),
}

/* Player name persistence */
const NAME_KEY = "krillingun-name"
export const loadName = () => {
  try {
    return localStorage.getItem(NAME_KEY) || ""
  } catch {
    return ""
  }
}
export const saveName = (name: string) => {
  try {
    localStorage.setItem(NAME_KEY, name)
  } catch {
    /* storage blocked */
  }
}
