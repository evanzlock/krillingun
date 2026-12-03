# KrilLiNgun

Wedding trivia game. React + Vite + Tailwind CSS + shadcn/ui + Framer Motion + Lucide.

## Run it

```
npm install      # first time only
npm run dev      # http://localhost:5173 (also shown on your network for phone testing)
```

## Edit the questions

Everything lives in `src/game/config.ts`: title, couple, timer, leaderboard settings and every
category/answer. Point values are type-checked (10, 30, 60, 85, 100).

## Build for hosting

```
npm run build    # outputs the static site to dist/
```

Drag the `dist` folder onto https://app.netlify.com/drop (or any static host).

## Shared leaderboard

1. Create a Supabase project and run `../supabase/setup.sql` in its SQL Editor.
2. In `src/game/config.ts`, set `leaderboard.provider` to `"supabase"` and paste the
   Project URL and anon public key (Project Settings -> API).
