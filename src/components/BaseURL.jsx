const getRuntimeDefaultBaseUrl = () => {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname
    const protocol = window.location.protocol
    if (host) {
      return `${protocol}//${host}:4000`
    }
  }
  return 'http://127.0.0.1:4000'
}

const BaseURL = process.env.NEXT_PUBLIC_BACKEND_API_URL || process.env.BACKEND_API_URL || getRuntimeDefaultBaseUrl()

export default BaseURL
