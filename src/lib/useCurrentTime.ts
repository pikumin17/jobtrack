import { useEffect, useState } from 'react'

// 締切は分単位。バックグラウンドから復帰したときも再取得なしで再判定する。
export function useCurrentTime() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let timer: number
    function tick() {
      window.clearTimeout(timer)
      if (document.hidden) return
      const current = new Date()
      setNow(current)
      timer = window.setTimeout(tick, 60_001 - (current.getTime() % 60_000))
    }
    tick()
    document.addEventListener('visibilitychange', tick)
    window.addEventListener('pageshow', tick)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', tick)
      window.removeEventListener('pageshow', tick)
    }
  }, [])
  return now
}
