import { createCrudApi } from '@/core';
import { saveBlob } from '@/utils/downloadBlob';
import { HR_SALARY_APPRAISAL_CONFIG } from '../config/module.config';

const baseApi = createCrudApi(HR_SALARY_APPRAISAL_CONFIG.apiBasePath, {
  listPath: '/fetch/',
  detailPath: '/details/',
  custom: ({ base, http }) => ({
    /**
     * Fetch current salary & structure of an employee.
     * GET /api/salary_appraisal/hr-salary-appraisal/current-salary/
     */
    getCurrentSalary: (params = {}) => {
      const query =
        typeof params === 'object' && params !== null
          ? params
          : { employee_id: params };
      return http.get(`${base}/current-salary/`, {
        params: query,
      });
    },

    /**
     * Submit a draft appraisal to the signatories.
     * POST /api/salary_appraisal/hr-salary-appraisal/{pk}/submit/
     */
    submit: (id) => {
      if (!id) throw new Error('Record ID is required');
      return http.post(`${base}/${id}/submit/`);
    },

    /**
     * Export PDF report (List Page).
     * GET /api/salary_appraisal/generate-report/export-pdf/
     */
    exportPdf: async (params = {}) => {
      const blob = await http.blob('/api/salary_appraisal/generate-report/export-pdf/', { params });
      saveBlob(blob, 'employee_salary_appraisal_report.pdf');
      return 'employee_salary_appraisal_report.pdf';
    },

    /**
     * Export Excel report (List Page).
     * GET /api/salary_appraisal/generate-report/export-excel/
     */
    exportExcel: async (params = {}) => {
      const blob = await http.blob('/api/salary_appraisal/generate-report/export-excel/', { params });
      saveBlob(blob, 'employee_salary_appraisal_report.xlsx');
      return 'employee_salary_appraisal_report.xlsx';
    },
  }),
});

export const hrSalaryAppraisalApi = {
  ...baseApi,
  getDetails: baseApi.getById,
};

export default hrSalaryAppraisalApi;
