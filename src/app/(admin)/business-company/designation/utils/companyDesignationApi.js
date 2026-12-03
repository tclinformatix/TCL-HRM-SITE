import { createCrudApi } from '@/core';
import BaseURL from '@/components/utils/BaseURL';
import { createBulkApi } from '@/components/bulk/bulkUploadApi';
import { COMPANY_DESIGNATION_CONFIG } from '../config/module.config';

export const designationBulkApi = createBulkApi(COMPANY_DESIGNATION_CONFIG.apiBasePath, BaseURL);

export const companyDesignationApi = createCrudApi(COMPANY_DESIGNATION_CONFIG.apiBasePath, {
  listPath: '/fetch-all/',
  detailPath: '/details/',
  defaultPageSize: 20,
  transformListParams: (params) => ({ ...params, paginated: 'true' }),
  custom: ({ base, http }) => ({
    bulk: designationBulkApi,

    bulkCreate: (designations) => {
      const payload = Array.isArray(designations) ? { designations } : designations;
      return http.post(`${base}/bulk-create/`, payload);
    },

    assignEmployee: (data) => http.post(`${base}/assign-employee/`, data),

    bulkAssignEmployees: (data) => http.post(`${base}/bulk-assign/`, data),

    removeEmployee: (data) => http.post(`${base}/remove-employee-designation/`, data),

    getEmployees: (id) => http.get(`${base}/${id}/employees/`),

    getByDepartment: (departmentId) => http.get(`${base}/by-department/${departmentId}/`),

    // Bulk upload helpers delegating to createBulkApi
    options: designationBulkApi.options,
    downloadTemplate: designationBulkApi.downloadTemplate,
    upload: designationBulkApi.upload,
    status: designationBulkApi.status,
    rows: designationBulkApi.rows,
    commit: designationBulkApi.commit,
    cancel: designationBulkApi.cancel,
    downloadErrorReport: designationBulkApi.downloadErrorReport,
    history: designationBulkApi.history,
  }),
});

export default companyDesignationApi;
