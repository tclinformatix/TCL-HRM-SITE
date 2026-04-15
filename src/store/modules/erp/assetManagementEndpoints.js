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

export const assetManagementApi = erpApi.injectEndpoints({
  endpoints: (builder) => ({
    getAssetCategoryUtils: builder.query({
      query: (companyId) => `/api/asset-management/utils/category/utils${toQueryString({ company_id: companyId })}`,
      providesTags: ['ERP'],
    }),
    getAssetCategories: builder.query({
      query: ({ companyId, page = 1, pageSize = 10, search } = {}) =>
        `/api/asset-management/category/list/${toQueryString({ company_id: companyId, page, page_size: pageSize, search })}`,
      providesTags: ['ERP'],
    }),
    getAssetCategoryById: builder.query({
      query: (id) => `/api/asset-management/category/${id}/detail/`,
      providesTags: ['ERP'],
    }),
    getAssetCategoryHistory: builder.query({
      query: (id = null) =>
        id ? `/api/asset-management/category/${id}/get-asset-category-history/` : '/api/asset-management/category/get-asset-category-model-history/',
      providesTags: ['ERP'],
    }),
    createAssetCategory: builder.mutation({
      query: (body) => ({
        url: '/api/asset-management/category/create/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    updateAssetCategory: builder.mutation({
      query: ({ id, body }) => ({
        url: `/api/asset-management/category/${id}/update/`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    deleteAssetCategory: builder.mutation({
      query: (id) => ({
        url: `/api/asset-management/category/${id}/delete/`,
        method: 'DELETE',
      }),
      invalidatesTags: ['ERP'],
    }),
    setFieldRequirement: builder.mutation({
      query: ({ categoryId, body }) => ({
        url: `/api/asset-management/category/${categoryId}/field-requirement/set/`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    updateFieldRequirement: builder.mutation({
      query: ({ categoryId, fieldRequirementId, body }) => ({
        url: `/api/asset-management/category/${categoryId}/field-requirement/${fieldRequirementId}/update/`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['ERP'],
    }),
    deleteFieldRequirement: builder.mutation({
      query: ({ categoryId, fieldRequirementId }) => ({
        url: `/api/asset-management/category/${categoryId}/field-requirement/${fieldRequirementId}/delete/`,
        method: 'DELETE',
      }),
      invalidatesTags: ['ERP'],
    }),
  }),
  overrideExisting: false,
})

export const {
  useGetAssetCategoryUtilsQuery,
  useGetAssetCategoriesQuery,
  useGetAssetCategoryByIdQuery,
  useLazyGetAssetCategoryHistoryQuery,
  useCreateAssetCategoryMutation,
  useUpdateAssetCategoryMutation,
  useDeleteAssetCategoryMutation,
  useSetFieldRequirementMutation,
  useUpdateFieldRequirementMutation,
  useDeleteFieldRequirementMutation,
} = assetManagementApi
