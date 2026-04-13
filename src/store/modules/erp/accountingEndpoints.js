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

// NOTE: Backend is still evolving; extend/adjust these endpoints as APIs finalize.
export const accountingApi = erpApi.injectEndpoints({
  endpoints: (builder) => ({
    getAccountingUtils: builder.query({
      query: (companyUuid) => `/api/accounting/accounting-utils/accounting-configuration/utils/${toQueryString({ company_uuid: companyUuid })}`,
      providesTags: ['ERP'],
    }),
    getAccountingConfigs: builder.query({
      query: (companyUuid) => `/api/accounting/configuration/get-configs/${toQueryString({ company_uuid: companyUuid })}`,
      providesTags: ['ERP'],
    }),
    getAccountingConfigHistory: builder.query({
      query: (id = null) =>
        id
          ? `/api/accounting/configuration/${id}/get-company-accounting-configuration-history/`
          : '/api/accounting/configuration/get-company-accounting-configuration-model-history/',
      providesTags: ['ERP'],
    }),
    getAccountUtils: builder.query({
      query: (companyUuid = null) => `/api/accounting/accounting-utils/account/utils/${toQueryString({ company_uuid: companyUuid })}`,
      providesTags: ['ERP'],
    }),
    getAccounts: builder.query({
      query: (companyUuid = null) => `/api/accounting/account/get-accounts/${toQueryString({ company_uuid: companyUuid })}`,
      providesTags: ['ERP'],
    }),
    getAccountEntityIds: builder.query({
      query: ({ companyUuid, entityType }) =>
        `/api/accounting/account/get-entity/${toQueryString({ company_uuid: companyUuid, entity_type: entityType })}`,
      providesTags: ['ERP'],
    }),
    getAccountHistory: builder.query({
      query: (id = null) => (id ? `/api/accounting/account/${id}/get-account-history/` : '/api/accounting/account/get-account-model-history/'),
      providesTags: ['ERP'],
    }),
    createAccount: builder.mutation({
      query: (body) => ({
        url: '/api/accounting/account/create-account/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    updateAccount: builder.mutation({
      query: ({ id, body }) => ({
        url: `/api/accounting/account/${id}/update-account/`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    deleteAccount: builder.mutation({
      query: (id) => ({
        url: `/api/accounting/account/${id}/delete-account/`,
        method: 'DELETE',
      }),
      invalidatesTags: ['ERP'],
    }),
    createAccountingConfig: builder.mutation({
      query: (body) => ({
        url: '/api/accounting/configuration/create-config/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    updateAccountingConfig: builder.mutation({
      query: ({ id, body }) => ({
        url: `/api/accounting/configuration/update-config/${id}/`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    deleteAccountingConfig: builder.mutation({
      query: (id) => ({
        url: `/api/accounting/configuration/${id}/delete-config/`,
        method: 'DELETE',
      }),
      invalidatesTags: ['ERP'],
    }),
  }),
  overrideExisting: false,
})

export const {
  useGetAccountingUtilsQuery,
  useGetAccountingConfigsQuery,
  useGetAccountingConfigHistoryQuery,
  useGetAccountUtilsQuery,
  useGetAccountsQuery,
  useGetAccountEntityIdsQuery,
  useGetAccountHistoryQuery,
  useCreateAccountMutation,
  useUpdateAccountMutation,
  useDeleteAccountMutation,
  useCreateAccountingConfigMutation,
  useUpdateAccountingConfigMutation,
  useDeleteAccountingConfigMutation,
} = accountingApi
