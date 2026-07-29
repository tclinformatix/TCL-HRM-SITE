import { toast } from 'react-hot-toast'

// Keep track of shown success toasts to prevent duplicates and handle generic overrides
let lastSuccessToastMessage = ''
let lastSuccessToastTime = 0
let pendingGenericTimeout = null

const GENERIC_SUCCESS_MESSAGES = new Set([
  'action completed successfully',
  'success',
  'saved successfully',
  'updated successfully',
  'deleted successfully',
  'created successfully',
  'request processed successfully',
])

/**
 * showToast
 * Global helper for showing toast notifications using react-hot-toast.
 * @param {string} message - The message to display.
 * @param {string} type - 'success', 'error', 'info', 'warning', 'danger'.
 */
export const showToast = (message, type = 'info', options = {}) => {
  if (!message) return

  const now = Date.now()

  if (type === 'success') {
    // If this is a component-triggered success toast (not from the global fetch interceptor),
    // cancel all pending success toasts scheduled by the global fetch interceptor.
    if (!options?.__isFromInterceptor) {
      if (typeof window !== 'undefined' && window.__pendingInterceptorToasts) {
        window.__pendingInterceptorToasts.forEach((t) => t.cancel())
        window.__pendingInterceptorToasts = []
      }
    }

    const msgLower = String(message).toLowerCase().trim()
    const isGeneric = GENERIC_SUCCESS_MESSAGES.has(msgLower)

    // 1. Prevent duplicate identical success toasts within 1 second
    if (message === lastSuccessToastMessage && now - lastSuccessToastTime < 1000) {
      return
    }

    if (isGeneric) {
      // 2. If a specific toast was shown in the last 100ms, ignore this generic one
      const wasRecentSpecific = lastSuccessToastMessage && 
        !GENERIC_SUCCESS_MESSAGES.has(lastSuccessToastMessage.toLowerCase().trim()) &&
        (now - lastSuccessToastTime < 150)

      if (wasRecentSpecific) {
        return
      }

      // 3. Delay generic toasts slightly to allow a specific toast to override them
      if (pendingGenericTimeout) {
        clearTimeout(pendingGenericTimeout)
      }

      pendingGenericTimeout = setTimeout(() => {
        lastSuccessToastMessage = message
        lastSuccessToastTime = Date.now()
        triggerToast(message, type, options)
        pendingGenericTimeout = null
      }, 100)
      
      return
    } else {
      // 4. This is a specific toast - cancel any pending generic toast immediately
      if (pendingGenericTimeout) {
        clearTimeout(pendingGenericTimeout)
        pendingGenericTimeout = null
      }
      lastSuccessToastMessage = message
      lastSuccessToastTime = now
    }
  }

  triggerToast(message, type, options)
}

const triggerToast = (message, type, options) => {
  switch (type) {
    case 'success':
      toast.success(message, options)
      break
    case 'error':
    case 'danger':
      toast.error(message, options)
      break
    case 'warning':
      toast.error(message, {
        icon: '⚠️',
        ...options,
      })
      break
    default:
      toast(message, options)
  }
}
