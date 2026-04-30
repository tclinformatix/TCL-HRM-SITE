import { toast } from 'react-hot-toast'

/**
 * showToast
 * Global helper for showing toast notifications using react-hot-toast.
 * @param {string} message - The message to display.
 * @param {string} type - 'success', 'error', 'info', 'warning', 'danger'.
 */
export const showToast = (message, type = 'info') => {
  switch (type) {
    case 'success':
      toast.success(message)
      break
    case 'error':
    case 'danger':
      toast.error(message)
      break
    case 'warning':
      toast.error(message, {
        icon: '⚠️',
      })
      break
    default:
      toast(message)
  }
}
