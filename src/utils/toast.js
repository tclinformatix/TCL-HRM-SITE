import React from 'react'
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

const MAX_TOAST_LENGTH = 350

/**
 * Truncates overly verbose messages (e.g. backend stack dumps, Django ORM choice dumps)
 */
const truncateMessage = (msg, maxLen = MAX_TOAST_LENGTH) => {
  if (!msg || typeof msg !== 'string') return msg

  let cleaned = msg

  // 1. Truncate Django ORM Choices dumps: "Cannot resolve keyword 'x' into field. Choices are: ..."
  if (cleaned.includes('. Choices are:')) {
    cleaned = cleaned.split('. Choices are:')[0] + '.'
  } else if (cleaned.includes('Choices are:')) {
    cleaned = cleaned.split('Choices are:')[0].trim()
    if (cleaned && !cleaned.endsWith('.')) cleaned += '.'
  }

  // 2. Truncate multi-line tracebacks
  if (cleaned.includes('\n')) {
    const lines = cleaned.split('\n').map((l) => l.trim()).filter(Boolean)
    cleaned = lines[0] || cleaned
  }

  // 3. Bound maximum character length
  if (cleaned.length > maxLen) {
    return cleaned.substring(0, maxLen).trim() + '...'
  }

  return cleaned
}

/**
 * Parses raw toast messages, extracts human-readable text from JSON strings,
 * and converts specific entity references (like overlapping leave request IDs)
 * into interactive new-tab links.
 */
const formatToastMessage = (rawMessage) => {
  if (React.isValidElement(rawMessage)) {
    return { content: rawMessage, hasLink: false }
  }

  let text = rawMessage
  if (typeof rawMessage === 'string') {
    const trimmed = rawMessage.trim()
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const parsed = JSON.parse(trimmed)
        if (parsed && typeof parsed === 'object') {
          const extracted =
            parsed.error ||
            parsed.detail ||
            parsed.message ||
            (Array.isArray(parsed.non_field_errors) ? parsed.non_field_errors[0] : parsed.non_field_errors) ||
            Object.values(parsed)[0]
          text = Array.isArray(extracted) ? extracted[0] : (extracted || rawMessage)
        }
      } catch {
        text = rawMessage
      }
    }
  }

  const str = truncateMessage(String(text || ''))

  // Match leave overlap pattern: "overlaps with an existing leave request with id: 2202" or similar
  const overlapMatch = str.match(/overlaps with an existing leave request(?:\s*with id:\s*|\s*id:\s*|\s*#?)(\d+)/i)
  if (overlapMatch) {
    const id = overlapMatch[1]
    return {
      hasLink: true,
      content: (
        <span style={{ lineHeight: 1.45 }}>
          This leave request overlaps with an existing request.{' '}
          <a
            href={`/leave-management/my-leave-requests/${id}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            style={{
              color: '#3b82f6',
              textDecoration: 'underline',
              fontWeight: 700,
              marginLeft: '4px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '2px',
            }}
          >
            View conflicting request ↗
          </a>
        </span>
      ),
    }
  }

  return { content: str, hasLink: false }
}

/**
 * Checks whether a message is related to token/session expiration or authentication failure
 */
const isAuthExpirationMessage = (msg) => {
  if (!msg) return false
  const str = String(msg).toLowerCase()
  return (
    str.includes('token expired') ||
    str.includes('token is expired') ||
    str.includes('token is invalid or expired') ||
    str.includes('token_not_valid') ||
    str.includes('given token not valid') ||
    str.includes('session expired') ||
    str.includes('no valid authentication token') ||
    str.includes('authentication credentials were not provided') ||
    str.includes('user inactive for 24 hours') ||
    str.includes('unauthorized') ||
    str.includes('not authenticated')
  )
}

/**
 * showToast
 * Global helper for showing toast notifications using react-hot-toast.
 * @param {string|React.ReactNode} message - The message to display.
 * @param {string} type - 'success', 'error', 'info', 'warning', 'danger'.
 */
export const showToast = (message, type = 'info', options = {}) => {
  if (!message) return

  // Do not show toasts for token/session expiration - directly redirect without distracting toasts
  if (isAuthExpirationMessage(message)) {
    try {
      toast.dismiss()
    } catch (e) {}
    return
  }

  const { content, hasLink } = formatToastMessage(message)
  const toastOptions = {
    style: {
      maxWidth: '460px',
      maxHeight: '180px',
      overflowY: 'auto',
      wordBreak: 'break-word',
      lineHeight: '1.4',
      fontSize: '13px',
      ...options?.style,
    },
    ...(hasLink ? { duration: 8000 } : {}),
    ...options,
  }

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

    const msgLower = typeof message === 'string' ? message.toLowerCase().trim() : ''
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
        triggerToast(content, type, toastOptions)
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

  triggerToast(content, type, toastOptions)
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

export const dismissToast = (id) => {
  toast.dismiss(id)
}
