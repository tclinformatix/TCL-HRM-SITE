'use client'

import { useEffect } from 'react'
import { ToastContainer } from 'react-toastify'
import { DEFAULT_PAGE_TITLE } from '@/context/constants'
import BaseURL from '@/components/BaseURL'
import { authManager } from '@/utils/secureTokenManager'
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

    window.fetch = async (input, init = {}) => {
      const requestUrl = typeof input === 'string' ? input : input instanceof Request ? input.url : String(input)

      const isBackendApiRequest = typeof requestUrl === 'string' && (requestUrl.startsWith(BaseURL) || requestUrl.startsWith('/api/'))
      const isAuthEndpoint =
        typeof requestUrl === 'string' &&
        (requestUrl.includes('/api/auth/login/') ||
          requestUrl.includes('/api/auth/logout/') ||
          requestUrl.includes('/api/auth/token/refresh/') ||
          requestUrl.includes('/api/auth/get-user-details/') ||
          requestUrl.includes('/api/auth/signup/') ||
          requestUrl.includes('/api/auth/verify-email/'))

      if (!isBackendApiRequest) {
        return originalFetch(input, init)
      }

      const mergedInit = {
        ...init,
        credentials: 'include',
      }

      const headers = new Headers(mergedInit.headers || (input instanceof Request ? input.headers : undefined))
      if (!isAuthEndpoint && !headers.has('Authorization') && !headers.has('authorization')) {
        const accessToken = authManager.getAccessToken() || localStorage.getItem('access_token')
        if (accessToken) {
          headers.set('Authorization', `Bearer ${accessToken}`)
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
        <ToastContainer theme="colored" />
      </NotificationProvider>
    </LayoutProvider>
  )
}

export default AppProvidersWrapper
