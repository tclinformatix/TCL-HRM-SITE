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

// NOTE: Keep this module as the single RTK source for project-management endpoints.
export const projectManagementApi = erpApi.injectEndpoints({
  endpoints: (builder) => ({
    getProjectTypeUtils: builder.query({
      query: () => '/api/project-management/project-management-utils/project-type/utils',
      providesTags: ['ERP'],
    }),
    getProjectType: builder.query({
      query: (id) => `/api/project-management/project-types/${id}/get-project-type/`,
      providesTags: ['ERP'],
    }),
    getProjectTypes: builder.query({
      query: ({ companyId, page = 1 } = {}) =>
        `/api/project-management/project-types/fetch-project-types/${toQueryString({ company_id: companyId, page })}`,
      providesTags: ['ERP'],
    }),
    getProjectTypeHistory: builder.query({
      query: (id = null) =>
        id
          ? `/api/project-management/project-types/${id}/get-project-type-history/`
          : '/api/project-management/project-types/get-project-type-model-history/',
      providesTags: ['ERP'],
    }),
    createProjectType: builder.mutation({
      query: (body) => ({
        url: '/api/project-management/project-types/create-project-type/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    updateProjectType: builder.mutation({
      query: ({ id, body }) => ({
        url: `/api/project-management/project-types/${id}/update-project-type/`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    deleteProjectType: builder.mutation({
      query: (id) => ({
        url: `/api/project-management/project-types/${id}/delete-project-type/`,
        method: 'DELETE',
      }),
      invalidatesTags: ['ERP'],
    }),
    getProjects: builder.query({
      query: (params = {}) => `/api/project-management/projects/fetch-projects/${toQueryString(params)}`,
      providesTags: ['ERP'],
    }),
    getProjectById: builder.query({
      query: (projectCode) => `/api/project-management/projects/${projectCode}/get-project/`,
      providesTags: ['ERP'],
    }),
    getProjectUtils: builder.query({
      query: (params = {}) => `/api/project-management/project-management-utils/project/utils/${toQueryString(params)}`,
      providesTags: ['ERP'],
    }),
    getProjectHistory: builder.query({
      query: (projectCode = null) =>
        projectCode
          ? `/api/project-management/projects/${projectCode}/get-project-history/`
          : '/api/project-management/projects/get-project-model-history/',
      providesTags: ['ERP'],
    }),
    createProject: builder.mutation({
      query: (body) => ({
        url: '/api/project-management/projects/create-project/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    updateProject: builder.mutation({
      query: ({ projectCode, body }) => ({
        url: `/api/project-management/projects/${projectCode}/update-project/`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    deleteProject: builder.mutation({
      query: (projectCode) => ({
        url: `/api/project-management/projects/${projectCode}/delete-project/`,
        method: 'DELETE',
      }),
      invalidatesTags: ['ERP'],
    }),
    getProjectWorks: builder.query({
      query: (params = {}) => `/api/project-management/project-works/fetch-project-works/${toQueryString(params)}`,
      providesTags: ['ERP'],
    }),
    getProjectWork: builder.query({
      query: (workId) => `/api/project-management/project-works/${workId}/get-project-work/`,
      providesTags: ['ERP'],
    }),
    getProjectWorkHistory: builder.query({
      query: (workId = null) =>
        workId
          ? `/api/project-management/project-works/${workId}/get-project-works-history/`
          : '/api/project-management/project-works/get-project-works-model-history/',
      providesTags: ['ERP'],
    }),
    createProjectWork: builder.mutation({
      query: (body) => ({
        url: '/api/project-management/project-works/create-project-work/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    updateProjectWork: builder.mutation({
      query: ({ id, body }) => ({
        url: `/api/project-management/project-works/${id}/update-project-work/`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    updateProjectWorkStatus: builder.mutation({
      query: ({ id, status }) => ({
        url: `/api/project-management/project-works/${id}/change-status/`,
        method: 'POST',
        body: { status },
      }),
      invalidatesTags: ['ERP'],
    }),
    deleteProjectWork: builder.mutation({
      query: (id) => ({
        url: `/api/project-management/project-works/${id}/delete-project-work/`,
        method: 'DELETE',
      }),
      invalidatesTags: ['ERP'],
    }),
    getBoqHeaders: builder.query({
      query: (params = {}) => `/api/project-management/boq-management/boq-header/fetch-boq-header/${toQueryString(params)}`,
      providesTags: ['ERP'],
    }),
    getBoqHeaderUtils: builder.query({
      query: (params = {}) =>
        `/api/project-management/project-management-utils/boq-header/utils/${toQueryString(params)}`,
      providesTags: ['ERP'],
    }),
    getBoqHeaderById: builder.query({
      query: (id) => `/api/project-management/boq-management/boq-header/${id}/get-boq-header/`,
      providesTags: ['ERP'],
    }),
    getBoqHeaderHistory: builder.query({
      query: (id = null) =>
        id
          ? `/api/project-management/boq-management/boq-header/${id}/get-boq-header-history/`
          : '/api/project-management/boq-management/boq-header/get-boq-header-model-history/',
      providesTags: ['ERP'],
    }),
    createBoqHeader: builder.mutation({
      query: (body) => ({
        url: '/api/project-management/boq-management/boq-header/create-boq-header/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    updateBoqHeader: builder.mutation({
      query: ({ id, body }) => ({
        url: `/api/project-management/boq-management/boq-header/${id}/update-boq-header/`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    deleteBoqHeader: builder.mutation({
      query: (id) => ({
        url: `/api/project-management/boq-management/boq-header/${id}/delete-boq-header/`,
        method: 'DELETE',
      }),
      invalidatesTags: ['ERP'],
    }),
    getBudgetHeaders: builder.query({
      query: (params = {}) =>
        `/api/project-management/budgeting-and-estimation/boq-budgeting-header/fetch-boq-budgeting-header/${toQueryString(params)}`,
      providesTags: ['ERP'],
    }),
    getBoqLineItemUtils: builder.query({
      query: (params = {}) =>
        `/api/project-management/project-management-utils/boq-header-line-items/utils${toQueryString(params)}`,
      providesTags: ['ERP'],
    }),
    getBoqLineItems: builder.query({
      query: (params = {}) =>
        `/api/project-management/boq-management/boq-header-line-items/fetch-boq-header-line-items/${toQueryString(params)}`,
      providesTags: ['ERP'],
    }),
    getCompanyBoqLineItems: builder.query({
      query: (params = {}) =>
        `/api/project-management/boq-management/boq-header-line-items/fetch-company-boq-header-line-items/${toQueryString(params)}`,
      providesTags: ['ERP'],
    }),
    getBoqLineItemById: builder.query({
      query: (id) => `/api/project-management/boq-management/boq-header-line-items/${id}/get-boq-header-line-item/`,
      providesTags: ['ERP'],
    }),
    getBoqLineItemHistory: builder.query({
      query: (id = null) =>
        id
          ? `/api/project-management/boq-management/boq-header-line-items/${id}/get-boq-header-line-item-history`
          : '/api/project-management/boq-management/boq-header-line-items/get-boq-header-line-item-model-history/',
      providesTags: ['ERP'],
    }),
    createBoqLineItem: builder.mutation({
      query: (body) => ({
        url: '/api/project-management/boq-management/boq-header-line-items/create-boq-header-line-item/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    updateBoqLineItem: builder.mutation({
      query: ({ id, body }) => ({
        url: `/api/project-management/boq-management/boq-header-line-items/${id}/update-boq-header-line-item/`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    deleteBoqLineItem: builder.mutation({
      query: (id) => ({
        url: `/api/project-management/boq-management/boq-header-line-items/${id}/delete-boq-header-line-item/`,
        method: 'DELETE',
      }),
      invalidatesTags: ['ERP'],
    }),
    createBoqBudgetHeader: builder.mutation({
      query: (body) => ({
        url: '/api/project-management/budgeting-and-estimation/boq-budgeting-header/create-boq-budgeting-header/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
  }),
  overrideExisting: false,
})

export const {
  useGetProjectTypeUtilsQuery,
  useGetProjectTypeQuery,
  useGetProjectTypesQuery,
  useGetProjectTypeHistoryQuery,
  useCreateProjectTypeMutation,
  useUpdateProjectTypeMutation,
  useDeleteProjectTypeMutation,
  useGetProjectsQuery,
  useGetProjectByIdQuery,
  useGetProjectUtilsQuery,
  useGetProjectHistoryQuery,
  useCreateProjectMutation,
  useUpdateProjectMutation,
  useDeleteProjectMutation,
  useGetProjectWorksQuery,
  useGetProjectWorkQuery,
  useGetProjectWorkHistoryQuery,
  useCreateProjectWorkMutation,
  useUpdateProjectWorkMutation,
  useUpdateProjectWorkStatusMutation,
  useDeleteProjectWorkMutation,
  useGetBoqHeadersQuery,
  useGetBoqHeaderUtilsQuery,
  useGetBoqHeaderByIdQuery,
  useGetBoqHeaderHistoryQuery,
  useCreateBoqHeaderMutation,
  useUpdateBoqHeaderMutation,
  useDeleteBoqHeaderMutation,
  useGetBudgetHeadersQuery,
  useGetBoqLineItemUtilsQuery,
  useGetBoqLineItemsQuery,
  useGetCompanyBoqLineItemsQuery,
  useGetBoqLineItemByIdQuery,
  useGetBoqLineItemHistoryQuery,
  useCreateBoqLineItemMutation,
  useUpdateBoqLineItemMutation,
  useDeleteBoqLineItemMutation,
  useCreateBoqBudgetHeaderMutation,
} = projectManagementApi
