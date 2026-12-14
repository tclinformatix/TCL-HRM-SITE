import { http } from '@/core';

const BASE = '/api/service_payroll/payroll-signatory-layers';

const asList = (data) => (Array.isArray(data) ? data : data?.results || []);

export const payrollSignatoryApi = {
  getAll: async () => asList(await http.get(`${BASE}/fetch-all/`)),

  create: (payload) => http.post(`${BASE}/create/`, payload),

  update: (id, payload) => http.put(`${BASE}/${id}/update/`, payload),

  delete: (id) => http.delete(`${BASE}/${id}/delete/`),

  getCompanies: async () => asList(await http.get('/api/business_company/company/fetch-all/')),

  getCompanyEmployees: async (companyId) => {
    if (!companyId) return [];
    return asList(
      await http.get('/api/employee/employees/fetch-all/', {
        params: { company_id: companyId },
      })
    );
  },
};

export default payrollSignatoryApi;
