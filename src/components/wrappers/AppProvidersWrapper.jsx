'use client'

import { useEffect } from 'react'
import { ToastContainer } from 'react-toastify'
import { DEFAULT_PAGE_TITLE } from '@/context/constants'
import { BaseURL, ERP_BASE_URL } from '@/components/BaseURL'
import dynamic from 'next/dynamic'

const LayoutProvider = dynamic(() => import('@/context/useLayoutContext').then((mod) => mod.LayoutProvider), {
  ssr: false,
})
import { NotificationProvider } from '@/context/useNotificationContext'
import { MenuPermissionProvider } from '@/context/MenuPermissionContext'

const AppProvidersWrapper = ({ children }) => {
  const handleChangeTitle = () => {
    if (document.visibilityState == 'hidden') document.title = 'Please come back 🥺'
    else document.title = DEFAULT_PAGE_TITLE
  }

  useEffect(() => {
    if (document) {
      const nextSplashElement = document.querySelector('#__next_splash')
      const splashScreenElement = document.querySelector('#splash-screen')

      if (nextSplashElement?.hasChildNodes()) {
        splashScreenElement?.classList.add('remove')
      }

      if (nextSplashElement) {
        const observer = new MutationObserver((mutations) => {
          mutations.forEach((mutation) => {
            if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
              splashScreenElement?.classList.add('remove')
              observer.disconnect()
            }
          })
        })

        observer.observe(nextSplashElement, {
          childList: true,
          subtree: true,
        })

        return () => {
          observer.disconnect()
        }
      }
    }

    document.addEventListener('visibilitychange', handleChangeTitle)

    return () => {
      document.removeEventListener('visibilitychange', handleChangeTitle)
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.__hrmCookieAuthFetchPatched) return

    const originalFetch = window.fetch.bind(window)
    window.__hrmCookieAuthFetchPatched = true

    const getCookieValue = (name) => {
      const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))
      return match ? decodeURIComponent(match[1]) : ''
    }

    const isUnsafeMethod = (method = 'GET') => {
      const normalized = String(method).toUpperCase()
      return normalized === 'POST' || normalized === 'PUT' || normalized === 'PATCH' || normalized === 'DELETE'
    }

    window.fetch = async (input, init = {}) => {
      const requestUrl = typeof input === 'string' ? input : input instanceof Request ? input.url : String(input)

      const isBackendApiRequest =
        typeof requestUrl === 'string' && (requestUrl.startsWith(BaseURL) || requestUrl.startsWith(ERP_BASE_URL) || requestUrl.startsWith('/api/'))

      if (!isBackendApiRequest) {
        return originalFetch(input, init)
      }

      const mergedInit = {
        ...init,
        credentials: 'include',
      }

      const headers = new Headers(mergedInit.headers || (input instanceof Request ? input.headers : undefined))

      const method = mergedInit.method || (input instanceof Request ? input.method : 'GET')
      if (isUnsafeMethod(method)) {
        const csrfToken = getCookieValue('csrftoken')
        if (csrfToken && !headers.has('X-CSRFToken')) {
          headers.set('X-CSRFToken', csrfToken)
        }
        if (!headers.has('X-Requested-With')) {
          headers.set('X-Requested-With', 'XMLHttpRequest')
        }
      }

      mergedInit.headers = headers

      if (input instanceof Request) {
        const request = new Request(input, mergedInit)
        return originalFetch(request)
      }

      return originalFetch(input, mergedInit)
    }

    return () => {
      window.fetch = originalFetch
      window.__hrmCookieAuthFetchPatched = false
    }
  }, [])

  return (
    <LayoutProvider>
      <NotificationProvider>
        <MenuPermissionProvider>{children}</MenuPermissionProvider>
        <ToastContainer theme="colored" style={{ zIndex: 30000 }} />
      </NotificationProvider>
    </LayoutProvider>
  )
}

export default AppProvidersWrapper
