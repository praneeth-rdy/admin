import { useCallback, useEffect, useRef, useState } from 'react'

export type Load<T> = { state: 'loading' } | { state: 'error' } | { state: 'done'; data: T }

/**
 * Loads on mount and whenever `key` changes (showing the loading state).
 * `reload` fetches again quietly, keeping what's on screen until it arrives.
 */
export function useLoad<T>(fetcher: () => Promise<T>, key: string): Load<T> & { reload: () => void } {
  const [load, setLoad] = useState<Load<T>>({ state: 'loading' })
  const [n, setN] = useState(0)
  const last = useRef<{ key: string; n: number } | null>(null)
  useEffect(() => {
    let alive = true
    // Quiet only for a reload of the same key, not a new key or a re-run.
    const quiet = last.current?.key === key && last.current.n !== n
    last.current = { key, n }
    if (!quiet) setLoad({ state: 'loading' })
    fetcher().then(
      (data) => alive && setLoad({ state: 'done', data }),
      () => alive && !quiet && setLoad({ state: 'error' }),
    )
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, n])
  const reload = useCallback(() => setN((x) => x + 1), [])
  return { ...load, reload }
}
