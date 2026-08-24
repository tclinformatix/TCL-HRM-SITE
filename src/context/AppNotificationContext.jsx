'use client'

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import BaseURL from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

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
  loadMore: () => {},
  fetchNotificationsWS: () => {},
  fetchInitialDataFromAPI: () => {},
  markAsRead: async () => {},
}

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

  const getToken = useCallback(() => {
    if (typeof window !== 'undefined') {
      return secureTokenManager.getToken('access_token')
    }
    return null
  }, [])

  const getWsUrl = useCallback(() => {
    const token = getToken()
    if (!token) return null
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    // BaseURL might not have the host, let's parse it
    const host = BaseURL.replace(/^https?:\/\//, '')
    return `${protocol}//${host}/ws/notifications/?token=${token}`
  }, [getToken])

  const fetchInitialDataFromAPI = useCallback(async () => {
    const token = getToken()
    if (!token) {
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      const [allResp, unreadResp] = await Promise.all([
        fetch(`${BaseURL}/api/service_notification/notification/fetch-user-notifications/?page=1`, {
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        }),
        fetch(`${BaseURL}/api/service_notification/notification/fetch-user-unread-notifications/?page=1`, {
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        }),
      ])

      if (allResp.ok && unreadResp.ok) {
        const allData = await allResp.json()
        const unreadData = await unreadResp.json()

        setAllNotificationsData(allData)
        setAllNotifications(allData.results || [])

        setUnreadNotificationsData(unreadData)
        setUnreadNotifications(unreadData.results || [])
        setUnreadCount(unreadData.count || (unreadData.results ? unreadData.results.length : 0))
      }
    } catch (error) {
      console.error('Error fetching initial notifications via REST:', error)
    } finally {
      setLoading(false)
    }
  }, [getToken])

  const [loadingMore, setLoadingMore] = useState(false)

  const lastRequestRef = useRef(null)

  const fetchNotificationsWS = useCallback((params = {}) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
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
      lastRequestRef.current = payload
      if (process.env.NODE_ENV === 'development') {
        console.log('📡 [WS Send fetch-notifications]:', payload)
      }
      wsRef.current.send(JSON.stringify(payload))
    }
  }, [])

  const connect = useCallback(() => {
    const wsUrl = getWsUrl()
    if (!wsUrl) {
      setAuthError(true)
      setLoading(false)
      return
    }

    if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)) {
      return
    }

    const ws = new WebSocket(wsUrl)
    wsRef.current = ws

    // Safety timeout to avoid hanging loading state
    const safetyTimer = setTimeout(() => {
      setLoading(false)
    }, 2500)

    ws.onopen = () => {
      clearTimeout(safetyTimer)
      setIsConnected(true)
      setAuthError(false)

      // Fetch initial notifications via WebSocket with unread_first
      fetchNotificationsWS({ page: 1, page_size: 20, unread_only: false, unread_first: true })
      fetchNotificationsWS({ page: 1, page_size: 20, unread_only: true })

      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
      }
    }

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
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
          const isUnreadQuery = Boolean(
            data.unread_only !== undefined
              ? data.unread_only
              : notificationsData.unread_only !== undefined
                ? notificationsData.unread_only
                : lastRequestRef.current?.unread_only,
          )
          const shouldAppend = Boolean(
            data.append ||
            data.is_load_more ||
            notificationsData.append ||
            notificationsData.is_load_more ||
            (lastRequestRef.current?.append && (lastRequestRef.current?.page > 1)) ||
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
      setIsConnected(false)
      setLoading(false)
      setLoadingMore(false)
      // Auto reconnect after 5s
      reconnectTimeoutRef.current = setTimeout(() => {
        if (getToken()) connect()
      }, 5000)
    }

    ws.onerror = (err) => {
      clearTimeout(safetyTimer)
      console.error('WebSocket error', err)
      setLoading(false)
      setLoadingMore(false)
      // Fallback to REST API if WS fails
      fetchInitialDataFromAPI()
    }
  }, [getWsUrl, getToken, fetchNotificationsWS, fetchInitialDataFromAPI])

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

      // 1. Send WS request if available
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        fetchNotificationsWS({
          page: nextPage,
          page_size: 20,
          unread_only: unreadOnly,
          unread_first: true,
          append: true,
          is_load_more: true,
        })
      }

      // 2. Fetch via REST API for immediate fallback and consistency
      try {
        const token = getToken()
        if (!token) {
          setLoadingMore(false)
          return
        }

        const endpoint = unreadOnly
          ? `${BaseURL}/api/service_notification/notification/fetch-user-unread-notifications/?page=${nextPage}&page_size=20`
          : `${BaseURL}/api/service_notification/notification/fetch-user-notifications/?page=${nextPage}&page_size=20`

        const resp = await fetch(endpoint, {
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        })

        if (resp.ok) {
          const data = await resp.json()
          const results = data.results || []

          if (results.length > 0) {
            if (unreadOnly) {
              setUnreadNotifications((prev) => {
                const existingIds = new Set(prev.map((n) => n.id || n.notification?.id))
                const uniqueNew = results.filter((n) => !existingIds.has(n.id || n.notification?.id))
                return [...prev, ...uniqueNew]
              })
              setUnreadNotificationsData((prev) => ({
                ...(prev || {}),
                ...data,
                current_page: nextPage,
                results: [
                  ...(prev?.results || []),
                  ...results.filter((n) => !(prev?.results || []).some((p) => (p.id || p.notification?.id) === (n.id || n.notification?.id))),
                ],
              }))
            } else {
              setAllNotifications((prev) => {
                const existingIds = new Set(prev.map((n) => n.id || n.notification?.id))
                const uniqueNew = results.filter((n) => !existingIds.has(n.id || n.notification?.id))
                return [...prev, ...uniqueNew]
              })
              setAllNotificationsData((prev) => ({
                ...(prev || {}),
                ...data,
                current_page: nextPage,
                results: [
                  ...(prev?.results || []),
                  ...results.filter((n) => !(prev?.results || []).some((p) => (p.id || p.notification?.id) === (n.id || n.notification?.id))),
                ],
              }))
            }
          }
        }
      } catch (err) {
        console.error('Error loading more notifications:', err)
      } finally {
        setLoadingMore(false)
      }
    },
    [allNotifications, unreadNotifications, allNotificationsData, unreadNotificationsData, loadingMore, fetchNotificationsWS, getToken],
  )

  useEffect(() => {
    // Initial fetch from REST as immediate bootstrap + WS connection for real-time
    fetchInitialDataFromAPI()
    connect()
    return () => {
      if (wsRef.current) {
        wsRef.current.close()
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
      }
    }
  }, [connect, fetchInitialDataFromAPI])

  const fetchAll = useCallback((params = {}) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      fetchNotificationsWS({ page: 1, page_size: 20, unread_only: false, unread_first: true, ...params })
    } else {
      connect()
    }
  }, [connect, fetchNotificationsWS])

  const fetchUnread = useCallback((params = {}) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      fetchNotificationsWS({ page: 1, page_size: 20, unread_only: true, ...params })
    } else {
      connect()
    }
  }, [connect, fetchNotificationsWS])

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

        const response = await fetch(`${BaseURL}/api/service_notification/notification/mark-as-read/`, {
          method: 'PUT',
          headers: { Authorization: `Bearer ${getToken()}` },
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
    [getToken, fetchAll, fetchUnread],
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
        loadMore,
        fetchNotificationsWS,
        fetchInitialDataFromAPI,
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
