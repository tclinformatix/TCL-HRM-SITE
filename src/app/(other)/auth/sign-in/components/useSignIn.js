'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import * as yup from 'yup'
import { yupResolver } from '@hookform/resolvers/yup'
import { showToast } from '@/utils/toast'
import { apiEndpoints, authUtils } from '@/utils/api'
import { secureTokenManager, authManager } from '@/utils/secureTokenManager'
import { clearAllUserCaches } from '@/utils/sessionCache'
import { safeRedirectPath } from '@/utils/safeNavigation'

const useSignIn = () => {
  const [loading, setLoading] = useState(false)
  const { push } = useRouter()
  const [redirectTo, setRedirectTo] = useState('/dashboards/analytics')

  // Get redirectTo parameter from URL
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search)
      const redirectParam = urlParams.get('redirectTo')
      if (redirectParam) {
        setRedirectTo(safeRedirectPath(redirectParam))
      }

      // Why the previous session ended (e.g. permissions could not be loaded).
      const notice = sessionStorage.getItem('auth_notice')
      if (notice) {
        sessionStorage.removeItem('auth_notice')
        showToast(notice, 'warning')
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
      const identifier = values.identifier.trim()

      const response = await fetch(apiEndpoints.auth.login, {
        method: 'POST',
        // The refresh token comes back as an HttpOnly cookie.
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          identifier,
          password: values.password,
        }),
      })

      const result = await response.json()

      if (response.ok) {
        // Nothing from a previous user on this browser may carry over
        // (identity keys, permission caches, a leftover superuser flag).
        clearAllUserCaches()
        authManager.setAuthTokens(result.access)

        if (result.password_change_required) {
          // Default password: the token only works for changing it.
          sessionStorage.setItem('post_password_change_redirect', safeRedirectPath(redirectTo))
          showToast(result.message || 'Please set a new password to continue.', 'warning')
          window.location.href = '/auth/change-password?required=1'
          return
        }

        if (result.super_user) {
          localStorage.setItem('super_user', result.super_user)
        }

        // Store user information
        if (result.user) {
          // Store employee_id if available
          if (result.user.employee_id) {
            localStorage.setItem('employee_id', result.user.employee_id)
          }

          // Store company_id if available (check multiple possible locations)
          const companyId = result.user.company_id || result.company_id || result.user.company?.id
          if (companyId) {
            localStorage.setItem('company_id', companyId)
          }

          // Store user_id for reference
          if (result.user.id) {
            localStorage.setItem('user_id', result.user.id)
          }

          // Store username for reference
          if (result.user.username) {
            localStorage.setItem('username', result.user.username)
          }

          // Store entire user object as JSON for easy access
          localStorage.setItem('user_data', JSON.stringify(result.user))
        }

        // Clear any pending verification
        localStorage.removeItem('pending_user_id')

        // Show success notification
        showToast('Successfully logged in. Redirecting...', 'success')

        // Redirect to dashboard or intended page
        setTimeout(() => {
          window.location.href = safeRedirectPath(redirectTo)
        }, 1000)
      } else if (response.status === 401) {
        // Handle different 401 scenarios
        if (result.error === 'Email not verified') {
          // User needs email verification
          localStorage.setItem('pending_user_id', result.user_id)

          showToast(result.message || 'Please verify your email. A new verification code has been sent.', 'warning')

          // Redirect to email verification page
          setTimeout(() => {
            push('/auth/verify-email')
          }, 2000)
        } else if (result.error === 'Invalid credentials') {
          // The server does not say which part was wrong (that would reveal
          // whether the account exists).
          setError('password', {
            type: 'server',
            message: 'Invalid Employee ID/email or password',
          })

          showToast('Invalid credentials. Please check your Employee ID/email and password.', 'danger')
        } else {
          // Other 401 errors
          showToast(result.error || 'Authentication failed', 'danger')
        }
      } else if (response.status === 404) {
        // User not found
        const isEmailIdentifier = identifier.includes('@')
        const errorMessage = isEmailIdentifier ? 'No account found with this email address' : 'No account found with this Employee ID'

        setError('identifier', {
          type: 'server',
          message: errorMessage,
        })

        showToast(result.error || errorMessage, 'danger')
      } else if (response.status === 429) {
        showToast(result.error || 'Too many attempts. Please wait and try again.', 'danger')
      } else {
        // Other error responses
        showToast(result.error || 'An unexpected error occurred', 'danger')
      }
    } catch (error) {
      // console.error('Login error:', error);
      showToast('Network error. Please check your connection and try again.', 'danger')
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
