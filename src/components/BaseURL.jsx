const getRuntimeDefaultBaseUrl = (port) => {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname
    const protocol = window.location.protocol
    if (host) {
      return `${protocol}//${host}:${port}`
    }
  }
  return `http://127.0.0.1:${port}`
}

export const HRM_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_API_URL || process.env.BACKEND_API_URL || getRuntimeDefaultBaseUrl(8000)
export const ERP_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_ERP_API_URL || process.env.BACKEND_ERP_API_URL || getRuntimeDefaultBaseUrl(4000)

export const BaseURL = HRM_BASE_URL

export default BaseURL
