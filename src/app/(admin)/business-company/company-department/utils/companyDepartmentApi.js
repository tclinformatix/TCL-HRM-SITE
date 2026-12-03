import { createCrudApi } from '@/core';
import BaseURL from '@/components/utils/BaseURL';
import { createBulkApi } from '@/components/bulk/bulkUploadApi';
import { COMPANY_DEPARTMENT_CONFIG } from '../config/module.config';

export const departmentBulkApi = createBulkApi(COMPANY_DEPARTMENT_CONFIG.apiBasePath, BaseURL);

export const companyDepartmentApi = createCrudApi(COMPANY_DEPARTMENT_CONFIG.apiBasePath, {
  listPath: '/fetch-all/',
  detailPath: '/details/',
  defaultPageSize: 20,
  custom: ({ base, http }) => ({
    bulk: departmentBulkApi,

    bulkCreate: (departments) => {
      const payload = Array.isArray(departments) ? { departments } : departments;
      return http.post(`${base}/bulk-create/`, payload);
    },

    assignEmployee: (data) => http.post(`${base}/assign-employee/`, data),

    bulkAssignEmployees: (data) => http.post(`${base}/bulk-assign/`, data),

    removeEmployees: (data) => http.post(`${base}/remove-employees/`, data),

    // Bulk upload helpers delegating to createBulkApi
    options: departmentBulkApi.options,
    downloadTemplate: departmentBulkApi.downloadTemplate,
    upload: departmentBulkApi.upload,
    status: departmentBulkApi.status,
    rows: departmentBulkApi.rows,
    commit: departmentBulkApi.commit,
    cancel: departmentBulkApi.cancel,
    downloadErrorReport: departmentBulkApi.downloadErrorReport,
    history: departmentBulkApi.history,
  }),
});

export default companyDepartmentApi;
