import { erpApi } from '@/store/erpApi'

const toQueryString = (params = {}) => {
  const queryParams = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      queryParams.append(key, value)
    }
  })
  const queryString = queryParams.toString()
  return queryString ? `?${queryString}` : ''
}

export const erpSignatoryApi = erpApi.injectEndpoints({
  endpoints: (builder) => ({
    getSignatoryEngines: builder.query({
      query: ({ companyId }) => `/api/system-manager/signatory-engine/fetch-erp-signatory-engine/${toQueryString({ company_id: companyId })}`,
      providesTags: ['ERP'],
    }),
    getSignatoryEngine: builder.query({
      query: ({ id, companyId = null }) =>
        `/api/system-manager/signatory-engine/${id}/get-erp-signatory-engine/${toQueryString({ company_id: companyId })}`,
      providesTags: ['ERP'],
    }),
    getSignatoryLayers: builder.query({
      query: (engineId) => `/api/system-manager/signatory-layer/fetch-erp-signatory-layers/${toQueryString({ engine_pk: engineId })}`,
      providesTags: ['ERP'],
    }),
    getSignatoryLayer: builder.query({
      query: (id) => `/api/system-manager/signatory-layer/${id}/get-erp-signatory-layer/`,
      providesTags: ['ERP'],
    }),
    getSignatoryLayerUtils: builder.query({
      query: (companyId = null) => `/api/system-manager/signatory-utils/signatory-layer/${toQueryString({ company_id: companyId })}`,
      providesTags: ['ERP'],
    }),
    getSignatoryLayerHistory: builder.query({
      query: (id = null) =>
        id
          ? `/api/system-manager/signatory-layer/${id}/get-erp-signatory-layer-history/`
          : '/api/system-manager/signatory-layer/get-erp-signatory-layer-model-history/',
      providesTags: ['ERP'],
    }),
    createSignatoryLayer: builder.mutation({
      query: (body) => ({
        url: '/api/system-manager/signatory-layer/create-erp-signatory-layer/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    updateSignatoryLayer: builder.mutation({
      query: ({ id, body }) => ({
        url: `/api/system-manager/signatory-layer/${id}/update-erp-signatory-layer/`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    deleteSignatoryLayer: builder.mutation({
      query: (id) => ({
        url: `/api/system-manager/signatory-layer/${id}/delete-erp-signatory-layer/`,
        method: 'DELETE',
      }),
      invalidatesTags: ['ERP'],
    }),
    getSignatoryEngineUtils: builder.query({
      query: () => '/api/system-manager/signatory-utils/engine',
      providesTags: ['ERP'],
    }),
    getSignatoryEngineHistory: builder.query({
      query: (id = null) =>
        id
          ? `/api/system-manager/signatory-engine/${id}/get-erp-signatory-engine-history`
          : '/api/system-manager/signatory-engine/get-erp-signatory-engine-model-history/',
      providesTags: ['ERP'],
    }),
    createSignatoryEngine: builder.mutation({
      query: (body) => ({
        url: '/api/system-manager/signatory-engine/create-erp-signatory-engine/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    updateSignatoryEngine: builder.mutation({
      query: ({ id, body }) => ({
        url: `/api/system-manager/signatory-engine/${id}/update-erp-signatory-engine/`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    deleteSignatoryEngine: builder.mutation({
      query: (id) => ({
        url: `/api/system-manager/signatory-engine/${id}/delete-erp-signatory-engine/`,
        method: 'DELETE',
      }),
      invalidatesTags: ['ERP'],
    }),
    getApprovals: builder.query({
      query: ({ taskContentTypeId, ...restParams } = {}) =>
        `/api/system-manager/signatory-layer-approval/fetch-employee-approvals/${toQueryString({ task_content_type_id: taskContentTypeId, ...restParams })}`,
      providesTags: ['ERP'],
    }),
  }),
  overrideExisting: false,
})

export const {
  useGetSignatoryEnginesQuery,
  useGetSignatoryEngineQuery,
  useGetSignatoryLayersQuery,
  useGetSignatoryLayerQuery,
  useGetSignatoryLayerUtilsQuery,
  useGetSignatoryLayerHistoryQuery,
  useGetSignatoryEngineUtilsQuery,
  useGetSignatoryEngineHistoryQuery,
  useCreateSignatoryEngineMutation,
  useUpdateSignatoryEngineMutation,
  useDeleteSignatoryEngineMutation,
  useCreateSignatoryLayerMutation,
  useUpdateSignatoryLayerMutation,
  useDeleteSignatoryLayerMutation,
  useGetApprovalsQuery,
} = erpSignatoryApi
