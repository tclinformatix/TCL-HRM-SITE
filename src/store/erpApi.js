import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { ERP_BASE_URL } from '@/components/BaseURL'

// Base ERP API instance for all ERP modules.
// Feature modules should extend this via erpApi.injectEndpoints(...).
export const erpApi = createApi({
  reducerPath: 'erpApi',
  baseQuery: fetchBaseQuery({
    baseUrl: ERP_BASE_URL,
    credentials: 'include',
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
