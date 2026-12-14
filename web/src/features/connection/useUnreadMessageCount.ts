import { useEffect, useState } from 'react'
import { useAuth } from '../auth'
import { isRealModule } from './cutover'
import {
  getMyUnreadMessageCount,
  subscribeToMessaging,
} from './messagingService'

/**
 * Unread private-message badge count (Lot E). Real mode only: the RPC
 * counts the signed-in user's own participations (an admin badge only
 * ever counts the admin's own conversations). Realtime events trigger
 * a recount; polling every 30 s is the fallback. Demo mode keeps its
 * existing local behaviour (no badge from this hook).
 */
export function useUnreadMessageCount(): number {
  const { session, profile } = useAuth()
  const userId = profile?.id ?? session?.user.id ?? null
  const [count, setCount] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)
  const real = isRealModule('messaging')

  useEffect(() => {
    if (!real || !userId) {
      setCount(0)
      return
    }
    let cancelled = false
    void (async () => {
      const result = await getMyUnreadMessageCount()
      if (!cancelled && !result.error && result.data !== null) {
        setCount(result.data)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [real, userId, refreshKey])

  useEffect(() => {
    if (!real || !userId) return
    const unsubscribe = subscribeToMessaging(userId, () =>
      setRefreshKey((key) => key + 1),
    )
    const timer = window.setInterval(
      () => setRefreshKey((key) => key + 1),
      30000,
    )
    return () => {
      unsubscribe()
      window.clearInterval(timer)
    }
  }, [real, userId])

  return real && userId ? count : 0
}
