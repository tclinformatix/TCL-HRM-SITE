import { toast } from 'react-hot-toast'

/**
 * showToast
 * Global helper for showing toast notifications using react-hot-toast.
 * @param {string} message - The message to display.
 * @param {string} type - 'success', 'error', 'info', 'warning', 'danger'.
 */
export const showToast = (message, type = 'info', options = {}) => {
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
