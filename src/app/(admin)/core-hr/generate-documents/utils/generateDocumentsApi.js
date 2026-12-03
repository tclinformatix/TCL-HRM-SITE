import BaseURL from '@/components/utils/BaseURL';
import { http } from '@/utils/httpClient';
import { authenticatedFetch } from '@/utils/secureTokenManager';

const extractArray = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

const parseDownloadFilename = (contentDisposition, fallbackFilename) => {
  if (!contentDisposition) return fallbackFilename;
  const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;\n]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].replace(/['"]/g, ''));
    } catch {
      return utf8Match[1].replace(/['"]/g, '');
    }
  }
  const match = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/i);
  if (match?.[1]) {
    return match[1].replace(/['"]/g, '');
  }
  return fallbackFilename;
};

const parseOptionalInt = (raw) => {
  if (raw === null || raw === undefined || raw === '') return null;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : null;
};

const triggerBlobDownload = (blob, filename) => {
  const url = window.URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    window.URL.revokeObjectURL(url);
  }
};

export const generateDocumentsApi = {
  getTemplates: async () => {
    const data = await http.get('/api/core_hr/document-templates/');
    return extractArray(data);
  },

  getEmployees: async () => {
    const data = await http.get('/api/employee/employees/fetch-all/');
    return extractArray(data);
  },

  getSalaryStructures: async () => {
    const data = await http.get('/api/service_payroll/employee-salary-structures/related-data/');
    return Array.isArray(data?.salary_structures) ? data.salary_structures : [];
  },

  getDropdownData: async () => {
    const [companiesData, departmentsData, locationsData, designationsData] = await Promise.all([
      http.get('/api/business_company/company/fetch-all/'),
      http.get('/api/business_company/company-department/fetch-all/'),
      http.get('/api/business_company/company-location/fetch-all/'),
      http.get('/api/business_company/company-designation/fetch-all/'),
    ]);

    return {
      companies: extractArray(companiesData),
      departments: extractArray(departmentsData),
      locations: extractArray(locationsData),
      designations: extractArray(designationsData),
    };
  },

  createForNewEmployee: (payload) =>
    http.post('/api/core_hr/document-generations/create_for_new_employee/', payload),

  createForExistingEmployee: (payload) =>
    http.post('/api/core_hr/document-generations/create_for_existing_employee/', payload),

  downloadAppointmentDocx: async (payload, fallbackFilename = 'document.docx') => {
    const response = await authenticatedFetch(
      `${BaseURL}/api/core_hr/document-generations/download-appointment-docx/`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const message =
        errorData?.error ||
        errorData?.detail ||
        errorData?.message ||
        `Failed to download document (${response.status})`;
      throw new Error(message);
    }

    const contentDisposition = response.headers.get('content-disposition');
    const filename = parseDownloadFilename(contentDisposition, fallbackFilename);
    const blob = await response.blob();
    triggerBlobDownload(blob, filename);

    return {
      filename,
      totalRequested: parseOptionalInt(response.headers.get('X-Total-Requested')),
      successful: parseOptionalInt(response.headers.get('X-Successful')),
      newlyGenerated: parseOptionalInt(response.headers.get('X-Newly-Generated')),
      failed: parseOptionalInt(response.headers.get('X-Failed')),
    };
  },
};

export default generateDocumentsApi;
