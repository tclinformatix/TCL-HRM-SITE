'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import * as yup from 'yup'
import { yupResolver } from '@hookform/resolvers/yup'
import { useNotificationContext } from '@/context/useNotificationContext'
import { apiEndpoints, authUtils } from '@/utils/api'
import { authManager } from '@/utils/secureTokenManager'
import unifiedUserAPI from '@/utils/unifiedUserApi'

const useSignIn = () => {
  const [loading, setLoading] = useState(false)
  const { push } = useRouter()
  const { showNotification } = useNotificationContext()
  const [redirectTo, setRedirectTo] = useState('/dashboards/analytics')

  // Get redirectTo parameter from URL
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search)
      const redirectParam = urlParams.get('redirectTo')
      if (redirectParam) {
        setRedirectTo(decodeURIComponent(redirectParam))
      }
    }
  }, [])

  const loginFormSchema = yup.object({
    identifier: yup.string().required('Please enter your Employee ID or Email').min(1, 'Employee ID or Email is required'),
    password: yup.string().required('Please enter your password').min(1, 'Password is required'),
  })

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(loginFormSchema),
    defaultValues: {
      identifier: '',
      password: '',
    },
  })

  const login = handleSubmit(async (values) => {
    setLoading(true)

    try {
      const response = await fetch(apiEndpoints.auth.login, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          identifier: values.identifier,
          password: values.password,
        }),
      })

      const result = await response.json()
      const responseData = result?.data ?? result ?? {}

      if (response.ok) {
        const responseData = result?.data ?? result ?? {}
        authManager.setAuthTokens(responseData?.access_token ?? responseData?.access, responseData?.refresh_token ?? responseData?.refresh)

        // Always set super_user explicitly to avoid stale admin state from previous login.
        localStorage.setItem('super_user', responseData.super_user === true ? 'true' : 'false')

        // Store user information
        if (responseData.user) {
          // Store employee_id if available
          if (responseData.user.employee_id) {
            localStorage.setItem('employee_id', responseData.user.employee_id)
          } else {
            localStorage.removeItem('employee_id')
          }

          // Store company_id if available (check multiple possible locations)
          const companyId = responseData.user.company_id || responseData.company_id || responseData.user.company?.id
          if (companyId) {
            localStorage.setItem('company_id', companyId)
          } else {
            localStorage.removeItem('company_id')
          }

          // Store user_id for reference
          if (responseData.user.id) {
            localStorage.setItem('user_id', responseData.user.id)
          } else {
            localStorage.removeItem('user_id')
          }

          // Store username for reference
          if (responseData.user.username) {
            localStorage.setItem('username', responseData.user.username)
          } else {
            localStorage.removeItem('username')
          }

          // Store entire user object as JSON for easy access
          localStorage.setItem('user_data', JSON.stringify(responseData.user))
        } else {
          localStorage.removeItem('employee_id')
          localStorage.removeItem('company_id')
          localStorage.removeItem('user_id')
          localStorage.removeItem('username')
          localStorage.removeItem('user_data')
        }

        // Clear any pending verification
        localStorage.removeItem('pending_user_id')

        const sessionValid = await authUtils.ensureValidSession()
        if (!sessionValid) {
          showNotification({
            message: 'Login succeeded, but authenticated session is not active. Please check backend cookie/CORS settings.',
            variant: 'danger',
          })
          return
        }

        // Force profile/company cache refresh for new identity (prevents stale admin view in SPA login).
        unifiedUserAPI.clearCache()
        localStorage.setItem('auth_login_signal', Date.now().toString())
        setTimeout(() => localStorage.removeItem('auth_login_signal'), 1000)

        // Show success notification
        showNotification({
          message: 'Successfully logged in. Redirecting....',
          variant: 'success',
        })

        // Redirect to dashboard or intended page without full page reload.
        setTimeout(() => {
          push(redirectTo)
        }, 300)
      } else if (response.status === 401) {
        // Handle different 401 scenarios
        if (responseData.error === 'Email not verified') {
          // User needs email verification
          localStorage.setItem('pending_user_id', responseData.user_id)

          showNotification({
            message: responseData.message || 'Please verify your email. A new verification code has been sent.',
            variant: 'warning',
          })

          // Redirect to email verification page
          setTimeout(() => {
            push('/auth/verify-email')
          }, 2000)
        } else if (responseData.error === 'Invalid credentials') {
          // Invalid password
          setError('password', {
            type: 'server',
            message: 'Invalid password',
          })

          showNotification({
            message: 'Invalid credentials. Please check your password.',
            variant: 'danger',
          })
        } else {
          // Other 401 errors
          showNotification({
            message: responseData.error || 'Authentication failed',
            variant: 'danger',
          })
        }
      } else if (response.status === 404) {
        // User not found
        const isEmailIdentifier = values.identifier.includes('@')
        const errorMessage = isEmailIdentifier ? 'No account found with this email address' : 'No account found with this Employee ID'

        setError('identifier', {
          type: 'server',
          message: errorMessage,
        })

        showNotification({
          message: responseData.error || errorMessage,
          variant: 'danger',
        })
      } else {
        // Other error responses
        showNotification({
          message: responseData.error || 'An unexpected error occurred',
          variant: 'danger',
        })
      }
    } catch (error) {
      // console.error('Login error:', error);
      showNotification({
        message: 'Network error. Please check your connection and try again.',
        variant: 'danger',
      })
    } finally {
      setLoading(false)
    }
  })

  return {
    loading,
    login,
    control,
    errors,
  }
}

export default useSignIn
