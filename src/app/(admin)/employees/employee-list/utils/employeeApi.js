import BaseURL from '@/components/utils/BaseURL';
import { createBulkApi, createCrudApi, http, normalizeParams, openPdfPreview, serializeParams } from '@/core';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import { EMPLOYEE_DIRECTORY_CONFIG } from '../config/module.config';

const ROOT = EMPLOYEE_DIRECTORY_CONFIG.apiBasePath;

export const employeeBulkApi = createBulkApi(`${ROOT}/bulk`, BaseURL);

const buildSectionHistoryFetcher = (sectionSlug) => (id = null) =>
  http.get(
    id ? `${ROOT}/${sectionSlug}/${id}/history/` : `${ROOT}/${sectionSlug}/model-history/`
  );

export const employeeApi = createCrudApi(ROOT, {
  listPath: '/fetch-employees/',
  detailPath: '/detail/',
  utilsPath: '/employee-basic-utils/',
  defaultPageSize: 20,
  custom: ({ base }) => ({
    bulk: employeeBulkApi,

    get: async (params = {}) => {
      const { location, department, designation, company, ...rest } = params;
      const query = normalizeParams({
        ...rest,
        company_id: params.company_id ?? company,
        location_id: params.location_id ?? location,
        department_id: params.department_id ?? department,
        designation_id: params.designation_id ?? designation,
        page_size: params.page_size ?? params.pageSize ?? 20,
      });

      const data = await http.get(`${base}/fetch-employees/`, { params: query });
      if (data && Array.isArray(data.results)) {
        return {
          ...data,
          results: data.results.map((item) => ({
            ...item,
            id: item.id ?? item.employee_id,
          })),
        };
      }
      return data;
    },

    exportReport: (params = {}) => {
      const query = serializeParams(normalizeParams(params));
      return authenticatedFetch(`${BaseURL}${base}/export-report/${query}`);
    },

    openReportPdf: (params = {}) =>
      openPdfPreview({
        path: `${base}/export-report/`,
        query: serializeParams(normalizeParams(params)),
      }),

    getStatusChangeHistory: (id) =>
      http.get(`${base}/${id}/status-change-history/`),

    getPersonalInfoHistory: buildSectionHistoryFetcher('personal-information'),
    getContactInfoHistory: buildSectionHistoryFetcher('contact-information'),
    getEducationalInfoHistory: buildSectionHistoryFetcher('educational-information'),
    getWorkExperienceInfoHistory: buildSectionHistoryFetcher('work-experience-information'),
    getNationalityInfoHistory: buildSectionHistoryFetcher('nationality-information'),
    getEmergencyContactInfoHistory: buildSectionHistoryFetcher('emergency-contact-information'),
  }),
});

export default employeeApi;
