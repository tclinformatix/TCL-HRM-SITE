'use client'

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import BaseURL from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

const AppNotificationContext = createContext(null)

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
        unread_first: params.unread_first ?? true,
        ...params,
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

      // Fetch initial notifications via WebSocket
      fetchNotificationsWS({ page: 1, page_size: 20, unread_only: false, unread_first: true })
      fetchNotificationsWS({ page: 1, page_size: 20, unread_only: true })

      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
      }
    }

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)

        // 1. Connection initial message
        if (data.type === 'initial') {
          if (data.unread_count !== undefined) {
            setUnreadCount(data.unread_count)
          }
          if (data.notifications) {
            const notificationsData = data.notifications
            setAllNotificationsData(notificationsData)
            setAllNotifications(notificationsData.results || [])
            if (notificationsData.count !== undefined) {
              setUnreadCount(notificationsData.unread_count ?? notificationsData.count)
            }
          }
          setLoading(false)
        } 
        // 2. Response to fetch-notifications action
        else if (data.type === 'notifications') {
          const notificationsData = data.notifications || data.data || data
          const results = Array.isArray(notificationsData) ? notificationsData : (notificationsData.results || [])
          
          setAllNotificationsData(notificationsData)
          setAllNotifications(results)

          // If unread_only or unread_count is provided
          if (data.unread_only || notificationsData.unread_only) {
            setUnreadNotificationsData(notificationsData)
            setUnreadNotifications(results)
            setUnreadCount(notificationsData.count || results.length)
          } else {
            const unreadItems = results.filter((n) => !n.read)
            setUnreadNotifications(unreadItems)
            if (notificationsData.unread_count !== undefined) {
              setUnreadCount(notificationsData.unread_count)
            } else if (data.unread_count !== undefined) {
              setUnreadCount(data.unread_count)
            } else {
              setUnreadCount(unreadItems.length)
            }
          }
          setLoading(false)
        } 
        // 3. Real-time new notification event
        else if (data.type === 'new_notification') {
          const newNotif = data.notification || data.data
          if (newNotif) {
            // Prepend new notification to state
            setUnreadNotifications((prev) => [newNotif, ...prev.filter((n) => n.id !== newNotif.id)])
            setUnreadCount((prev) => prev + 1)
            setAllNotifications((prev) => [newNotif, ...prev.filter((n) => n.id !== newNotif.id)])

            // Update pagination data wrappers if present
            setUnreadNotificationsData((prev) =>
              prev && !Array.isArray(prev)
                ? { ...prev, results: [newNotif, ...(prev.results || []).filter((n) => n.id !== newNotif.id)], count: (prev.count || 0) + 1 }
                : prev,
            )
            setAllNotificationsData((prev) =>
              prev && !Array.isArray(prev)
                ? { ...prev, results: [newNotif, ...(prev.results || []).filter((n) => n.id !== newNotif.id)], count: (prev.count || 0) + 1 }
                : prev,
            )
          }
        }
      } catch (err) {
        console.error('Error parsing WS message', err)
        setLoading(false)
      }
    }

    ws.onclose = () => {
      clearTimeout(safetyTimer)
      setIsConnected(false)
      setLoading(false)
      // Auto reconnect after 5s
      reconnectTimeoutRef.current = setTimeout(() => {
        if (getToken()) connect()
      }, 5000)
    }

    ws.onerror = (err) => {
      clearTimeout(safetyTimer)
      console.error('WebSocket error', err)
      setLoading(false)
      // Fallback to REST API if WS fails
      fetchInitialDataFromAPI()
    }
  }, [getWsUrl, getToken, fetchNotificationsWS, fetchInitialDataFromAPI])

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
        isConnected,
        authError,
        fetchAll,
        fetchUnread,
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
  if (!context) {
    throw new Error('useAppNotifications must be used within an AppNotificationProvider')
  }
  return context
}
