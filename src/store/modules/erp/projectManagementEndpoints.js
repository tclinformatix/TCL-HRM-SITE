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
    getBoqHeaders: builder.query({
      query: (params = {}) => `/api/project-management/boq-management/boq-header/fetch-boq-header/${toQueryString(params)}`,
      providesTags: ['ERP'],
    }),
    getBudgetHeaders: builder.query({
      query: (params = {}) =>
        `/api/project-management/budgeting-and-estimation/boq-budgeting-header/fetch-boq-budgeting-header/${toQueryString(params)}`,
      providesTags: ['ERP'],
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
  useGetProjectUtilsQuery,
  useGetProjectHistoryQuery,
  useCreateProjectMutation,
  useUpdateProjectMutation,
  useDeleteProjectMutation,
  useGetProjectWorksQuery,
  useGetBoqHeadersQuery,
  useGetBudgetHeadersQuery,
} = projectManagementApi
