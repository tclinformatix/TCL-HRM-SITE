import { http } from '@/utils/httpClient';
import { ATTENDANCE_SETTINGS_CONFIG } from '../config/module.config';

const BASE = ATTENDANCE_SETTINGS_CONFIG.apiBasePath;


export const attendanceSettingsApi = {
  getUtils: (params = {}) => {
    return http.get(`${BASE}/utils/`, { params });
  },

  getCompanySettings: async (companyId) => {
    if (!companyId) return null;
    try {
      const res = await http.get(`${BASE}/get-attendance-settings/`, {
        params: { company_id: companyId },
      });
      return Array.isArray(res) ? res[0] || null : res;
    } catch (err) {
      if (err?.response?.status === 404 || err?.status === 404) {
        return null;
      }
      throw err;
    }
  },

  create: (payload) => http.post(`${BASE}/create/`, payload),

  update: (id, payload) => http.patch(`${BASE}/${id}/update/`, payload),

  delete: (id) => http.delete(`${BASE}/${id}/delete/`),

  getHistory: (id = null) => {
    const url = id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`;
    return http.get(url);
  },

  getModelHistory: () => http.get(`${BASE}/model-history/`),
};

const LOCATION_BASE = '/api/service_attendance/attendance-location-settings';

// A location's own punch window, replacing the company's when present.
export const locationAttendanceSettingsApi = {
  // Every location of the company, each with its override or null.
  list: async (companyId) => {
    if (!companyId) return [];
    return http.get(`${LOCATION_BASE}/list/`, {
      params: { company_id: companyId },
    });
  },

  create: (data) => http.post(`${LOCATION_BASE}/create/`, data),

  update: (id, data) => http.patch(`${LOCATION_BASE}/${id}/update/`, data),

  delete: (id) => http.delete(`${LOCATION_BASE}/${id}/delete/`),
};

export default attendanceSettingsApi;
