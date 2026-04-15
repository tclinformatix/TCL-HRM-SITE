import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { ERP_BASE_URL } from '@/components/BaseURL'

const getCookieValue = (name) => {
  if (typeof document === 'undefined') return null

  const escaped = name.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&')
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`))
  return match ? decodeURIComponent(match[1]) : null
}

// Base ERP API instance for all ERP modules.
// Feature modules should extend this via erpApi.injectEndpoints(...).
export const erpApi = createApi({
  reducerPath: 'erpApi',
  baseQuery: fetchBaseQuery({
    baseUrl: ERP_BASE_URL,
    credentials: 'include',
    prepareHeaders: (headers, { type }) => {
      const csrfToken = getCookieValue('csrftoken')

      // Django expects X-CSRFToken for unsafe methods.
      if (type === 'mutation' && csrfToken && !headers.has('X-CSRFToken')) {
        headers.set('X-CSRFToken', csrfToken)
      }

      if (!headers.has('X-Requested-With')) {
        headers.set('X-Requested-With', 'XMLHttpRequest')
      }

      return headers
    },
  }),
  tagTypes: ['ERP'],
  endpoints: (builder) => ({
    erpRequest: builder.mutation({
      query: ({ url, method = 'GET', body, params, headers }) => ({
        url,
        method,
        body,
        params,
        headers,
      }),
    }),
  }),
})
