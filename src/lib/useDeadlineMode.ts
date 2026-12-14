import { useRef } from 'react'

// 時刻を一時的に隠しても、保存前なら元に戻せるようにする。
export function useDeadlineMode() {
  const time = useRef('T23:59')
  return (value: string, mode: 'none' | 'date' | 'datetime') => {
    if (!value || mode === 'none') return value
    if (value.includes('T')) time.current = value.slice(10)
    const date = value.slice(0, 10)
    return mode === 'date' ? date : date + time.current
  }
}
