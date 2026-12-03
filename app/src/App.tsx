import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"

import { GAME } from "@/game/config"
import { loadName, saveName } from "@/game/leaderboard"
import { useGame } from "@/game/useGame"
import { EndScreen } from "@/components/EndScreen"
import { HomeScreen } from "@/components/HomeScreen"
import { PlayScreen } from "@/components/PlayScreen"

type Phase = "home" | "play" | "end"

export default function App() {
  const [phase, setPhase] = useState<Phase>("home")
  const [player, setPlayer] = useState(loadName)
  const game = useGame()

  useEffect(() => {
    document.title = GAME.title
  }, [])

  const go = (p: Phase) => {
    setPhase(p)
    window.scrollTo({ top: 0 })
  }

  const start = (name: string) => {
    setPlayer(name)
    saveName(name)
    game.reset()
    go("play")
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div key={phase} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
        {phase === "home" && <HomeScreen initialName={player} onStart={start} />}
        {phase === "play" && <PlayScreen game={game} player={player} onFinish={() => go("end")} />}
        {phase === "end" && (
          <EndScreen
            game={game}
            player={player}
            onAgain={() => {
              game.reset()
              go("play")
            }}
            onHome={() => go("home")}
          />
        )}
      </motion.div>
    </AnimatePresence>
  )
}
