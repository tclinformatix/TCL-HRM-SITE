'use client'

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import BaseURL from '@/components/utils/BaseURL'
import { secureTokenManager, authManager } from '@/utils/secureTokenManager'
import { applyPermissionVersion } from '@/utils/permissionSession'

const defaultContextValue = {
  unreadNotifications: [],
  allNotifications: [],
  unreadNotificationsData: null,
  allNotificationsData: null,
  unreadCount: 0,
  loading: false,
  loadingMore: false,
  isConnected: false,
  authError: false,
  fetchAll: () => {},
  fetchUnread: () => {},
  refreshNotifications: () => {},
  loadMore: () => {},
  fetchNotificationsWS: () => {},
  markAsRead: async () => {},
}

// Matches the 30s cadence the notification bell polled at before the WebSocket
// rewrite removed it.
const NOTIFICATION_REFRESH_INTERVAL_MS = 30000
const SOCKET_HEARTBEAT_MS = 25000
const SOCKET_STABLE_AFTER_MS = 60000

const AppNotificationContext = createContext(defaultContextValue)

export const AppNotificationProvider = ({ children }) => {
  const [unreadNotifications, setUnreadNotifications] = useState([])
  const [allNotifications, setAllNotifications] = useState([])
  const [unreadNotificationsData, setUnreadNotificationsData] = useState(null)
  const [allNotificationsData, setAllNotificationsData] = useState(null)
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [isConnected, setIsConnected] = useState(false)
  const [authError, setAuthError] = useState(false)

  const wsRef = useRef(null)
  const reconnectTimeoutRef = useRef(null)
  const isMountedRef = useRef(true)
  const connectingRef = useRef(false)

  const getToken = useCallback(() => {
    if (typeof window !== 'undefined') {
      return secureTokenManager.getToken('access_token')
    }
    return null
  }, [])

  // secureTokenManager.getToken() drops an expired access token and returns null,
  // so reading it directly leaves the socket permanently unauthenticated once the
  // token ages out — the reason notifications only came back on a page reload.
  // Go through the refresh-aware path the rest of the app uses instead.
  const getValidToken = useCallback(async () => {
    if (typeof window === 'undefined') return null
    try {
      return await authManager.getValidAccessToken()
    } catch (error) {
      console.error('Notification token refresh failed', error)
      return null
    }
  }, [])

  const getWsUrl = useCallback(async () => {
    const token = await getValidToken()
    if (!token) return null
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    // BaseURL might not have the host, let's parse it
    const host = BaseURL.replace(/^https?:\/\//, '')

    // A single-use, one-minute ticket goes in the URL instead of the JWT, so
    // the token never lands in proxy or server access logs. Older HRM builds
    // have no ticket endpoint; fall back to the token there.
    try {
      const response = await fetch(`${BaseURL}/api/auth/ws-ticket/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      })
      if (response.ok) {
        const { ticket } = await response.json()
        if (ticket) return `${protocol}//${host}/ws/notifications/?ticket=${encodeURIComponent(ticket)}`
      } else if (response.status !== 404) {
        return null
      }
    } catch (error) {
      return null
    }
    return `${protocol}//${host}/ws/notifications/?token=${token}`
  }, [getValidToken])

  const [loadingMore, setLoadingMore] = useState(false)

  const lastRequestRef = useRef(null)
  // Requests raised before the socket is open (page mount, mid-reconnect) used to
  // be dropped on the floor, which is what made a filter or page change look like
  // it needed a manual refresh. Hold them and flush once the socket opens.
  const pendingRequestsRef = useRef([])
  // The newest non-append request per stream — what the auto-refresh replays so a
  // poll reproduces the view the user is actually looking at (filters, page)
  // instead of resetting it to page 1.
  const lastViewRequestRef = useRef({ all: null, unread: null })
  // Sent-but-unanswered requests, oldest first. The refresh fires the "all" and
  // "unread" queries back to back, so a server response that does not echo
  // unread_only has to be matched to its own request — falling back to "the last
  // thing we sent" would file the all-results under unread.
  const inFlightRef = useRef([])

  const fetchNotificationsWS = useCallback((params = {}) => {
    const payload = {
      action: 'fetch-notifications',
      page: params.page ?? 1,
      page_size: params.page_size ?? 20,
      search: params.search ?? '',
      start_date: params.start_date ?? null,
      end_date: params.end_date ?? null,
      unread_only: params.unread_only ?? false,
      ...params,
    }

    if (!payload.append && !payload.is_load_more) {
      lastViewRequestRef.current[payload.unread_only ? 'unread' : 'all'] = payload
    }

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      lastRequestRef.current = payload
      inFlightRef.current.push(payload)
      if (process.env.NODE_ENV === 'development') {
        console.log('📡 [WS Send fetch-notifications]:', payload)
      }
      wsRef.current.send(JSON.stringify(payload))
      return
    }

    // Keep only the latest request per unread_only stream so a burst of filter
    // changes while offline does not replay as a burst of stale fetches.
    pendingRequestsRef.current = [
      ...pendingRequestsRef.current.filter((p) => Boolean(p.unread_only) !== Boolean(payload.unread_only)),
      payload,
    ]
  }, [])

  const flushPendingRequests = useCallback(() => {
    const queued = pendingRequestsRef.current
    pendingRequestsRef.current = []
    queued.forEach((payload) => fetchNotificationsWS(payload))
  }, [fetchNotificationsWS])

  const connectRef = useRef(null)
  const reconnectAttemptsRef = useRef(0)
  const heartbeatRef = useRef(null)
  const stableTimerRef = useRef(null)

  const stopSocketTimers = useCallback(() => {
    if (heartbeatRef.current) clearInterval(heartbeatRef.current)
    if (stableTimerRef.current) clearTimeout(stableTimerRef.current)
    heartbeatRef.current = null
    stableTimerRef.current = null
  }, [])

  const scheduleReconnect = useCallback(() => {
    if (!isMountedRef.current) return
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current)
    }
    // Back off up to 30s so a logged-out tab does not retry every 5s forever.
    // Jitter keeps every tab behind one office IP from reconnecting in lockstep.
    const base = Math.min(5000 * 2 ** Math.min(reconnectAttemptsRef.current, 3), 30000)
    const delay = Math.round(base * (0.8 + Math.random() * 0.4))
    reconnectAttemptsRef.current += 1
    reconnectTimeoutRef.current = setTimeout(() => {
      reconnectTimeoutRef.current = null
      connectRef.current?.()
    }, delay)
  }, [])

  const connect = useCallback(async () => {
    if (!isMountedRef.current || connectingRef.current) return

    if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)) {
      return
    }

    connectingRef.current = true

    let wsUrl = null
    try {
      wsUrl = await getWsUrl()
    } catch (error) {
      console.error('Notification socket URL resolution failed', error)
    }

    if (!isMountedRef.current) {
      connectingRef.current = false
      return
    }

    if (!wsUrl) {
      // No usable token yet. Keep retrying instead of stranding the socket:
      // a mount that races session restore, or an expired token that could not
      // be refreshed this instant, used to leave notifications dead until reload.
      connectingRef.current = false
      setAuthError(true)
      setLoading(false)
      scheduleReconnect()
      return
    }

    // Another connect may have won the race while we were awaiting the token.
    if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)) {
      connectingRef.current = false
      return
    }

    let ws
    try {
      ws = new WebSocket(wsUrl)
    } catch (error) {
      console.error('WebSocket construction failed', error)
      connectingRef.current = false
      setLoading(false)
      scheduleReconnect()
      return
    }
    wsRef.current = ws
    connectingRef.current = false

    // Safety timeout to avoid hanging loading state
    const safetyTimer = setTimeout(() => {
      setLoading(false)
    }, 2500)

    ws.onopen = () => {
      clearTimeout(safetyTimer)
      setIsConnected(true)
      setAuthError(false)
      // Reset the backoff only once the socket has proved stable. Resetting on
      // open let a socket that a proxy kept dropping reconnect every 5s — a new
      // ws-ticket and upgrade each time.
      stopSocketTimers()
      stableTimerRef.current = setTimeout(() => {
        reconnectAttemptsRef.current = 0
      }, SOCKET_STABLE_AFTER_MS)
      // Cloudflare closes a WebSocket idle for ~100s; a small ping keeps it open.
      heartbeatRef.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ action: 'ping' }))
      }, SOCKET_HEARTBEAT_MS)
      // Anything sent on the previous socket will never be answered.
      inFlightRef.current = []

      // Fetch initial notifications via WebSocket with unread_first
      fetchNotificationsWS({ page: 1, page_size: 20, unread_only: false, unread_first: true })
      fetchNotificationsWS({ page: 1, page_size: 20, unread_only: true })

      // Replay anything requested while the socket was down (filters, paging).
      flushPendingRequests()

      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
        reconnectTimeoutRef.current = null
      }
    }

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data.type === 'pong') return
        // Pushed on connect and whenever roles/permissions change, replacing
        // most of the `permission-check/version/` polling.
        if (data.type === 'permission_version') {
          applyPermissionVersion(data.version)
          return
        }
        if (process.env.NODE_ENV === 'development') {
          console.log('📥 [WS Receive]:', data)
        }

        // Globally extract unread_count whenever provided by socket
        const incomingUnreadCount =
          data.unread_count !== undefined
            ? data.unread_count
            : data.notifications?.unread_count !== undefined
              ? data.notifications.unread_count
              : data.data?.unread_count !== undefined
                ? data.data.unread_count
                : undefined

        if (incomingUnreadCount !== undefined && incomingUnreadCount !== null) {
          setUnreadCount(Number(incomingUnreadCount))
        }

        // 1. Connection initial message
        if (data.type === 'initial') {
          if (data.notifications) {
            const notificationsData = data.notifications
            setAllNotificationsData(notificationsData)
            setAllNotifications(notificationsData.results || [])
            if (incomingUnreadCount === undefined) {
              const unreadInResults = (notificationsData.results || []).filter((n) => !n.read).length
              setUnreadCount(unreadInResults)
            }
          }
          setLoading(false)
        } 
        // 2. Response to fetch-notifications action
        else if (data.type === 'notifications') {
          const notificationsData = data.notifications || data.data || data
          const results = Array.isArray(notificationsData) ? notificationsData : (notificationsData.results || [])
          const page = Number(notificationsData.current_page || data.current_page || 1)
          // Responses come back in send order, so the oldest unanswered request
          // is this one's origin.
          const originRequest = inFlightRef.current.shift() || lastRequestRef.current
          const isUnreadQuery = Boolean(
            data.unread_only !== undefined
              ? data.unread_only
              : notificationsData.unread_only !== undefined
                ? notificationsData.unread_only
                : originRequest?.unread_only,
          )
          // An auto-refresh replays the current view, including page 2+. Without
          // this it would fall into the `page > 1` append branch and merge into
          // the list it was meant to replace, so the poll would never actually
          // refresh a paginated view.
          const shouldAppend = originRequest?.is_refresh
            ? false
            : Boolean(
                data.append ||
                data.is_load_more ||
                notificationsData.append ||
                notificationsData.is_load_more ||
                (originRequest?.append && (originRequest?.page > 1)) ||
                page > 1
              )

          // Direct unread_count mapping from notifications object
          if (notificationsData.unread_count !== undefined && notificationsData.unread_count !== null) {
            setUnreadCount(Number(notificationsData.unread_count))
          }

          if (isUnreadQuery) {
            if (shouldAppend && page > 1) {
              setUnreadNotifications((prev) => {
                const existingIds = new Set(prev.map((n) => n.id || n.notification?.id))
                const uniqueNew = results.filter((n) => !existingIds.has(n.id || n.notification?.id))
                return [...prev, ...uniqueNew]
              })
              setUnreadNotificationsData((prev) => ({
                ...(prev || {}),
                ...notificationsData,
                current_page: page,
                results: [
                  ...(prev?.results || []),
                  ...results.filter((n) => !(prev?.results || []).some((p) => (p.id || p.notification?.id) === (n.id || n.notification?.id))),
                ],
              }))
            } else {
              setUnreadNotificationsData(notificationsData)
              setUnreadNotifications(results)
            }
          } else {
            if (shouldAppend && page > 1) {
              setAllNotifications((prev) => {
                const existingIds = new Set(prev.map((n) => n.id || n.notification?.id))
                const uniqueNew = results.filter((n) => !existingIds.has(n.id || n.notification?.id))
                return [...prev, ...uniqueNew]
              })
              setAllNotificationsData((prev) => ({
                ...(prev || {}),
                ...notificationsData,
                current_page: page,
                results: [
                  ...(prev?.results || []),
                  ...results.filter((n) => !(prev?.results || []).some((p) => (p.id || p.notification?.id) === (n.id || n.notification?.id))),
                ],
              }))
            } else {
              setAllNotificationsData(notificationsData)
              setAllNotifications(results)

              const unreadItems = results.filter((n) => !n.read)
              setUnreadNotifications(unreadItems)
            }
          }

          setLoading(false)
          setLoadingMore(false)
        } 
        // 3. Real-time new notification event
        else if (data.type === 'new_notification') {
          const newNotif = data.notification || data.data
          if (newNotif) {
            const notifId = newNotif.id || newNotif.notification?.id
            // Prepend new notification to state
            setUnreadNotifications((prev) => [newNotif, ...prev.filter((n) => (n.id || n.notification?.id) !== notifId)])
            setUnreadCount((prev) => prev + 1)
            setAllNotifications((prev) => [newNotif, ...prev.filter((n) => (n.id || n.notification?.id) !== notifId)])

            // Update pagination data wrappers if present
            setUnreadNotificationsData((prev) =>
              prev && !Array.isArray(prev)
                ? { ...prev, results: [newNotif, ...(prev.results || []).filter((n) => (n.id || n.notification?.id) !== notifId)], count: (prev.count || 0) + 1 }
                : prev,
            )
            setAllNotificationsData((prev) =>
              prev && !Array.isArray(prev)
                ? { ...prev, results: [newNotif, ...(prev.results || []).filter((n) => (n.id || n.notification?.id) !== notifId)], count: (prev.count || 0) + 1 }
                : prev,
            )
          }
        }
      } catch (err) {
        console.error('Error parsing WS message', err)
        setLoading(false)
        setLoadingMore(false)
      }
    }

    ws.onclose = () => {
      clearTimeout(safetyTimer)
      if (wsRef.current === ws || !wsRef.current) stopSocketTimers()
      if (wsRef.current === ws) wsRef.current = null
      inFlightRef.current = []
      setIsConnected(false)
      setLoading(false)
      setLoadingMore(false)
      // Reconnect through the refresh-aware token path — reading the raw token
      // here meant an expired one killed the retry loop for good.
      scheduleReconnect()
    }

    ws.onerror = (err) => {
      clearTimeout(safetyTimer)
      console.error('WebSocket error', err)
      setLoading(false)
      setLoadingMore(false)
    }
  }, [getWsUrl, fetchNotificationsWS, flushPendingRequests, scheduleReconnect, stopSocketTimers])

  connectRef.current = connect

  const loadMore = useCallback(
    async (unreadOnly = false) => {
      if (loadingMore) return
      const currentList = unreadOnly ? unreadNotifications : allNotifications
      const currentData = unreadOnly ? unreadNotificationsData : allNotificationsData

      const totalCount = Number(currentData?.count ?? currentList.length)
      if (totalCount > 0 && currentList.length >= totalCount) return

      const currentPage = Number(
        currentData?.current_page || Math.ceil(currentList.length / 20) || 1
      )
      const nextPage = currentPage + 1

      setLoadingMore(true)

      // Send pagination request over WebSocket (queued if it is not open yet)
      fetchNotificationsWS({
        page: nextPage,
        page_size: 20,
        unread_only: unreadOnly,
        unread_first: true,
        append: true,
        is_load_more: true,
      })
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
        connect()
      }
    },
    [allNotifications, unreadNotifications, allNotificationsData, unreadNotificationsData, loadingMore, fetchNotificationsWS, connect],
  )

  useEffect(() => {
    // Pure WebSocket real-time connection
    isMountedRef.current = true
    connect()
    return () => {
      isMountedRef.current = false
      stopSocketTimers()
      if (wsRef.current) {
        wsRef.current.close()
        wsRef.current = null
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
        reconnectTimeoutRef.current = null
      }
    }
  }, [connect])

  const fetchAll = useCallback((params = {}) => {
    // Queues when the socket is down and replays on open, so callers never need
    // the user to reload the page to get their data.
    fetchNotificationsWS({ page: 1, page_size: 20, unread_only: false, unread_first: true, ...params })
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      connect()
    }
  }, [connect, fetchNotificationsWS])

  const fetchUnread = useCallback((params = {}) => {
    fetchNotificationsWS({ page: 1, page_size: 20, unread_only: true, ...params })
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      connect()
    }
  }, [connect, fetchNotificationsWS])

  // Re-issue whatever the current view is asking for, rather than forcing page 1:
  // the bell and the /notifications table share this state, so a blind page-1
  // fetch would throw away the table's filters and paging.
  const loadedCountRef = useRef(0)
  useEffect(() => {
    loadedCountRef.current = allNotifications.length
  }, [allNotifications.length])

  const refreshNotifications = useCallback(() => {
    const { all, unread } = lastViewRequestRef.current

    const allRequest = all || { page: 1, page_size: 20, unread_only: false, unread_first: true }
    // A load-more grew the list past the recorded page_size; widen the refresh to
    // cover the whole loaded window so replaying page 1 does not truncate it.
    const allPageSize =
      allRequest.page === 1 ? Math.max(allRequest.page_size ?? 20, loadedCountRef.current) : allRequest.page_size
    fetchNotificationsWS({ ...allRequest, page_size: allPageSize, is_refresh: true })

    // Both streams, so the unread tab and the badge stay in step with the list.
    fetchNotificationsWS({ ...(unread || { page: 1, page_size: 20, unread_only: true }), is_refresh: true })

    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      connect()
    }
  }, [connect, fetchNotificationsWS])

  // Auto-refresh every 30s. This poll predated the WebSocket and was dropped in
  // 0313a17b on the assumption that `new_notification` pushes would replace it;
  // they do not arrive reliably, which is why notifications sat stale until a
  // page reload. The socket still handles pushes when they do come — this is the
  // floor underneath it.
  useEffect(() => {
    if (typeof document === 'undefined') return undefined

    const tick = () => {
      // Nothing to show a hidden tab; the visibility handler catches it up.
      if (document.visibilityState === 'hidden') return
      refreshNotifications()
    }

    const interval = setInterval(tick, NOTIFICATION_REFRESH_INTERVAL_MS)

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') tick()
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [refreshNotifications])

  const markAsRead = useCallback(
    async (notificationIds, markAll = false) => {
      try {
        const formData = new FormData()
        if (markAll) {
          formData.append('mark_all', 'true')
          formData.append('notification_ids', [])
        } else {
          notificationIds.forEach((id) => formData.append('notification_ids', id))
        }

        const token = (await getValidToken()) || getToken()

        const response = await fetch(`${BaseURL}/api/service_notification/notification/mark-as-read/`, {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        })

        if (!response.ok) throw new Error('Failed to mark as read')

        // Optimistically update states
        const now = new Date().toISOString()
        if (markAll) {
          setUnreadNotifications([])
          setUnreadCount(0)
          setAllNotifications((prev) => prev.map((n) => ({ ...n, read: true, read_at: n.read_at || now })))

          setUnreadNotificationsData((prev) => (prev && !Array.isArray(prev) ? { ...prev, results: [], count: 0 } : prev))
          setAllNotificationsData((prev) =>
            prev && !Array.isArray(prev)
              ? {
                  ...prev,
                  results: prev.results.map((n) => ({ ...n, read: true, read_at: n.read_at || now })),
                }
              : prev,
          )
        } else {
          setUnreadNotifications((prev) => prev.filter((n) => !notificationIds.includes(n.id)))
          setUnreadCount((prev) => Math.max(0, prev - notificationIds.length))
          setAllNotifications((prev) => prev.map((n) => (notificationIds.includes(n.id) ? { ...n, read: true, read_at: n.read_at || now } : n)))

          setUnreadNotificationsData((prev) =>
            prev && !Array.isArray(prev)
              ? {
                  ...prev,
                  results: prev.results.filter((n) => !notificationIds.includes(n.id)),
                  count: Math.max(0, (prev.count || 0) - notificationIds.length),
                }
              : prev,
          )
          setAllNotificationsData((prev) =>
            prev && !Array.isArray(prev)
              ? {
                  ...prev,
                  results: prev.results.map((n) => (notificationIds.includes(n.id) ? { ...n, read: true, read_at: n.read_at || now } : n)),
                }
              : prev,
          )
        }

        // Re-fetch updated data from server via WebSocket
        fetchAll()
        fetchUnread()

        return await response.json()
      } catch (error) {
        console.error('Error marking as read', error)
        throw error
      }
    },
    [getToken, getValidToken, fetchAll, fetchUnread],
  )

  return (
    <AppNotificationContext.Provider
      value={{
        unreadNotifications,
        allNotifications,
        unreadNotificationsData,
        allNotificationsData,
        unreadCount,
        loading,
        loadingMore,
        isConnected,
        authError,
        fetchAll,
        fetchUnread,
        refreshNotifications,
        loadMore,
        fetchNotificationsWS,
        markAsRead,
      }}>
      {children}
    </AppNotificationContext.Provider>
  )
}

export const useAppNotifications = () => {
  const context = useContext(AppNotificationContext)
  return context || defaultContextValue
}
