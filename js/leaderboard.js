/*
 * Leaderboard storage.
 *
 * Configure in questions.js -> GAME_CONFIG.leaderboard:
 *   provider: "local"     scores saved in this browser only (for testing)
 *   provider: "supabase"  shared online leaderboard (see supabase/setup.sql)
 *
 * Every provider exposes the same three async functions:
 *   submit({ name, points, floors }) -> saved entry (with id)
 *   top(limit)                       -> [{ id, name, points, floors, created_at }]
 *   rankOf(entry)                    -> 1-based position of that entry
 */
window.Leaderboard = (() => {
  const cfg = Object.assign(
    { provider: "local", supabaseUrl: "", supabaseAnonKey: "", table: "scores", size: 10 },
    (window.GAME_CONFIG && window.GAME_CONFIG.leaderboard) || {}
  );

  // Higher points first; on a tie, whoever got there first ranks higher.
  const byScore = (a, b) => b.points - a.points || String(a.created_at).localeCompare(String(b.created_at));

  // ---------------- local (this browser only) ----------------
  const LOCAL_KEY = "krillingun-scores";
  function readLocal() {
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY)) || []; } catch { return []; }
  }
  const local = {
    async submit(entry) {
      const saved = { id: Date.now() + "-" + Math.random().toString(36).slice(2, 7), created_at: new Date().toISOString(), ...entry };
      const all = readLocal();
      all.push(saved);
      try { localStorage.setItem(LOCAL_KEY, JSON.stringify(all)); } catch { /* storage blocked */ }
      return saved;
    },
    async top(limit) {
      return readLocal().sort(byScore).slice(0, limit);
    },
    async rankOf(entry) {
      return readLocal().sort(byScore).findIndex((e) => e.id === entry.id) + 1;
    },
  };

  // ---------------- Supabase (shared, online) ----------------
  function sbHeaders(extra) {
    return {
      apikey: cfg.supabaseAnonKey,
      Authorization: "Bearer " + cfg.supabaseAnonKey,
      "Content-Type": "application/json",
      ...extra,
    };
  }
  const sbUrl = (query) => `${cfg.supabaseUrl.replace(/\/$/, "")}/rest/v1/${cfg.table}${query || ""}`;

  const supabase = {
    async submit(entry) {
      const res = await fetch(sbUrl(), {
        method: "POST",
        headers: sbHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify(entry),
      });
      if (!res.ok) throw new Error("Save failed: " + res.status);
      return (await res.json())[0];
    },
    async top(limit) {
      const res = await fetch(sbUrl(`?select=id,name,points,floors,created_at&order=points.desc,created_at.asc&limit=${limit}`), {
        headers: sbHeaders(),
      });
      if (!res.ok) throw new Error("Load failed: " + res.status);
      return res.json();
    },
    async rankOf(entry) {
      // Count everyone strictly ahead: more points, or same points but earlier.
      const ahead = `or=(points.gt.${entry.points},and(points.eq.${entry.points},created_at.lt.${encodeURIComponent(entry.created_at)}))`;
      const res = await fetch(sbUrl(`?select=id&${ahead}`), {
        method: "HEAD",
        headers: sbHeaders({ Prefer: "count=exact" }),
      });
      if (!res.ok) throw new Error("Rank failed: " + res.status);
      const total = (res.headers.get("Content-Range") || "").split("/")[1];
      return Number(total) + 1;
    },
  };

  const useSupabase = cfg.provider === "supabase" && cfg.supabaseUrl && cfg.supabaseAnonKey;
  if (cfg.provider === "supabase" && !useSupabase) {
    console.warn("Leaderboard: provider is 'supabase' but URL/key are missing. Falling back to local.");
  }
  const impl = useSupabase ? supabase : local;

  return {
    size: cfg.size,
    isShared: !!useSupabase,
    submit: (e) => impl.submit(e),
    top: (n) => impl.top(n || cfg.size),
    rankOf: (e) => impl.rankOf(e),
  };
})();
