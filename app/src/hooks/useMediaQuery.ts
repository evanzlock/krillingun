import { useEffect, useState } from "react"

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches)
  useEffect(() => {
    const mql = window.matchMedia(query)
    const update = () => setMatches(mql.matches)
    update()
    mql.addEventListener("change", update)
    return () => mql.removeEventListener("change", update)
  }, [query])
  return matches
}

/** Height of an element that may mount/unmount (use with a callback ref: ref={setEl}). */
export function useHeight(el: HTMLElement | null) {
  const [height, setHeight] = useState(0)
  useEffect(() => {
    if (!el) {
      setHeight(0)
      return
    }
    const update = () => setHeight(el.offsetHeight)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [el])
  return height
}
