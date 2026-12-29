import { createBulkApi } from '@/components/bulk/bulkUploadApi';
import BaseURL from '@/components/utils/BaseURL';
import { http, normalizeParams } from '@/core';
import { onboardingRequestApi } from '../../onboarding-requests/utils/onboardingRequestApi';
import { ADD_EMPLOYEE_CONFIG } from '../config/module.config';

const ROOT = ADD_EMPLOYEE_CONFIG.apiBasePath;

/**
 * Unwraps structured HTTP 400 error payloads into a concise user-facing message.
 */
export const extractOnboardingError = (err, fallback = 'Request failed') => {
  const raw = err?.message || '';
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw);
      const nonField = Array.isArray(parsed.non_field_errors)
        ? parsed.non_field_errors[0]
        : parsed.non_field_errors;
      const firstVal =
        nonField || parsed.error || parsed.detail || Object.values(parsed)[0];
      if (Array.isArray(firstVal)) return String(firstVal[0]);
      if (firstVal) return String(firstVal);
    } catch (_) {}
  }
  return raw || fallback;
};

/** Each row of an uploaded file becomes an onboarding request. */
export const employeeBulkApi = createBulkApi(`${ROOT}/bulk`, BaseURL);

/**
 * Onboarding Wizard API Service (`/api/employee/employee`)
 */
export const onboardingApi = {
  getWorkShifts: () =>
    http.get('/api/service_attendance/workshifts/get-workshifts/'),

  getEmergencyContactUtils: () =>
    http.get(`${ROOT}/emergency-contact-information/utils/`, {
      params: { static: 'true' },
    }),

  autoGenerateEmployeeId: async ({ companyId, locationId, departmentId } = {}) => {
    try {
      const data = await http.get(`${ROOT}/auto-generate-id/`, {
        params: normalizeParams({
          companyId,
          locationId,
          departmentId: departmentId || undefined,
        }),
      });
      return data?.employee_id || '';
    } catch (err) {
      throw new Error(extractOnboardingError(err, 'Failed to generate employee ID'));
    }
  },

  createEmployee: async (formData) => {
    try {
      return await http.post(`${ROOT}/create-employee/`, formData);
    } catch (err) {
      throw new Error(extractOnboardingError(err, 'Failed to submit the employee'));
    }
  },

  resubmitRequest: async (id, formData) => {
    try {
      return await onboardingRequestApi.resubmit(id, formData);
    } catch (err) {
      throw new Error(extractOnboardingError(err, 'Failed to resubmit the request'));
    }
  },
};

export default onboardingApi;
