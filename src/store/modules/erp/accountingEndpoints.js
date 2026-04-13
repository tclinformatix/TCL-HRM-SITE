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
    getJournalEntryUtils: builder.query({
      query: (companyId = null) => `/api/accounting/accounting-utils/journal-entries/utils/${toQueryString({ company_id: companyId })}`,
      providesTags: ['ERP'],
    }),
    getCoaEntityUtils: builder.query({
      query: ({ coaEntityType } = {}) => `/api/accounting/accounting-utils/coa-entity/utils/${toQueryString({ coa_entity_type: coaEntityType })}`,
      providesTags: ['ERP'],
    }),
    getJournalEntries: builder.query({
      query: (params = {}) =>
        `/api/accounting/journal-entry/fetch-journal-entries/${toQueryString({
          company_id: params.companyId,
          search: params.search,
          journal_id: params.journal_id,
          status: params.status,
          page: params.pageNo,
          start_date: params.start_date,
          end_date: params.end_date,
        })}`,
      providesTags: ['ERP'],
    }),
    getJournalEntry: builder.query({
      query: (id) => `/api/accounting/journal-entry/${id}/fetch-journal-entry/`,
      providesTags: ['ERP'],
    }),
    canResubmitJournalEntry: builder.query({
      query: (id) => `/api/accounting/journal-entry/${id}/can-resubmit-journal-entry/`,
      providesTags: ['ERP'],
    }),
    reverseJournalEntry: builder.mutation({
      query: ({ id, body }) => ({
        url: `/api/accounting/journal-entry/${id}/reverse-journal-entry/`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    getJournalEntryHistory: builder.query({
      query: (id = null) =>
        id ? `/api/accounting/journal-entry/${id}/fetch-journal-entry-history/` : '/api/accounting/journal-entry/fetch-journal-entry-model-history/',
      providesTags: ['ERP'],
    }),
    createJournalEntry: builder.mutation({
      query: (body) => ({
        url: '/api/accounting/journal-entry/create-journal-entry/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    updateJournalEntry: builder.mutation({
      query: ({ id, body }) => ({
        url: `/api/accounting/journal-entry/${id}/update-journal-entry/`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    submitJournalEntry: builder.mutation({
      query: (id) => ({
        url: `/api/accounting/journal-entry/${id}/submit-journal-entry/`,
        method: 'POST',
      }),
      invalidatesTags: ['ERP'],
    }),
    resubmitJournalEntry: builder.mutation({
      query: (id) => ({
        url: `/api/accounting/journal-entry/${id}/resubmit-journal-entry/`,
        method: 'POST',
      }),
      invalidatesTags: ['ERP'],
    }),
    archiveJournalEntry: builder.mutation({
      query: ({ id, body = {} }) => ({
        url: `/api/accounting/journal-entry/${id}/archive-journal-entry/`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    getJournalEntryExport: builder.query({
      query: (entryId) => ({
        url: `/api/accounting/journal-entry/${entryId}/export-journal-entry/`,
        responseHandler: async (response) => response.blob(),
      }),
      providesTags: ['ERP'],
    }),
    getJournalLines: builder.query({
      query: (entryId) => `/api/accounting/journal-entry/${entryId}/fetch-journal-lines/`,
      providesTags: ['ERP'],
    }),
    getJournalLineUtils: builder.query({
      query: (companyId) => `/api/accounting/accounting-utils/journal-lines/utils${toQueryString({ company_id: companyId })}`,
      providesTags: ['ERP'],
    }),
    createJournalLine: builder.mutation({
      query: (body) => ({
        url: '/api/accounting/journal-entry/add-journal-line/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    updateJournalLine: builder.mutation({
      query: ({ id, body }) => ({
        url: `/api/accounting/journal-entry/${id}/update-journal-line/`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    deleteJournalLine: builder.mutation({
      query: (id) => ({
        url: `/api/accounting/journal-entry/${id}/delete-journal-line/`,
        method: 'DELETE',
      }),
      invalidatesTags: ['ERP'],
    }),
    getNextJournalDocNo: builder.query({
      query: ({ journalPk, txDate }) =>
        `/api/accounting/journal-entry/get-next-journal-doc-no/${toQueryString({ journal_pk: journalPk, tx_date: txDate })}`,
      providesTags: ['ERP'],
    }),
    getJournalTypeUtils: builder.query({
      query: (companyId = null) => `/api/accounting/accounting-utils/journal/utils/${toQueryString({ company_id: companyId })}`,
      providesTags: ['ERP'],
    }),
    getJournals: builder.query({
      query: (companyId) => `/api/accounting/journal/fetch-journals/${toQueryString({ company_id: companyId })}`,
      providesTags: ['ERP'],
    }),
    getJournalHistory: builder.query({
      query: (id = null) => (id ? `/api/accounting/journal/${id}/get-journal-history/` : '/api/accounting/journal/get-journal-model-history/'),
      providesTags: ['ERP'],
    }),
    createJournal: builder.mutation({
      query: (body) => ({
        url: '/api/accounting/journal/create-journal/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    updateJournal: builder.mutation({
      query: ({ id, body }) => ({
        url: `/api/accounting/journal/${id}/update-journal/`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    deleteJournal: builder.mutation({
      query: (id) => ({
        url: `/api/accounting/journal/${id}/delete-journal/`,
        method: 'DELETE',
      }),
      invalidatesTags: ['ERP'],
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
  useGetJournalEntryUtilsQuery,
  useGetCoaEntityUtilsQuery,
  useGetJournalEntriesQuery,
  useGetJournalEntryQuery,
  useCanResubmitJournalEntryQuery,
  useReverseJournalEntryMutation,
  useGetJournalEntryHistoryQuery,
  useCreateJournalEntryMutation,
  useUpdateJournalEntryMutation,
  useSubmitJournalEntryMutation,
  useResubmitJournalEntryMutation,
  useArchiveJournalEntryMutation,
  useGetJournalEntryExportQuery,
  useGetJournalLinesQuery,
  useGetJournalLineUtilsQuery,
  useCreateJournalLineMutation,
  useUpdateJournalLineMutation,
  useDeleteJournalLineMutation,
  useGetNextJournalDocNoQuery,
  useGetJournalTypeUtilsQuery,
  useGetJournalsQuery,
  useGetJournalHistoryQuery,
  useCreateJournalMutation,
  useUpdateJournalMutation,
  useDeleteJournalMutation,
  useCreateAccountMutation,
  useUpdateAccountMutation,
  useDeleteAccountMutation,
  useCreateAccountingConfigMutation,
  useUpdateAccountingConfigMutation,
  useDeleteAccountingConfigMutation,
} = accountingApi
