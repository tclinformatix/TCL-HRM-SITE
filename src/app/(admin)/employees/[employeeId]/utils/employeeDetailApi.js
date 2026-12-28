import BaseURL from '@/components/utils/BaseURL';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import { downloadBlobResponse } from '@/utils/downloadBlob';
import { openPdfPreview } from '@/utils/openPdfPreview';
import { handleApiError } from '@/utils/api';
import { http, normalizeParams, serializeParams } from '@/core';

const ROOT = '/api/employee/employee';

const MISSING_QUERY_PATTERN = /no\s+[\w\s]+matches the given query/i;

const isMissingRecordPayload = (status, message = '') => {
  if (status === 404) return true;
  if (status === 400 && MISSING_QUERY_PATTERN.test(String(message))) return true;
  return false;
};

/**
 * Factory for standard employee profile section endpoints
 * (`/api/employee/employee/<sectionSlug>/...`).
 */
const createSectionApi = (slug) => {
  const base = `${ROOT}/${slug}`;
  return {
    getUtils: (params = { static: 'true' }) =>
      http.get(`${base}/utils/`, { params: normalizeParams(params) }),
    get: async (id) => {
      const response = await authenticatedFetch(`${BaseURL}${base}/${id}/detail/`, {
        method: 'GET',
      });
      if (response.status === 404) {
        return null;
      }
      try {
        return await handleApiError(response);
      } catch (err) {
        if (isMissingRecordPayload(response.status, err?.message)) {
          return null;
        }
        if (err && typeof err === 'object') {
          err.status = response.status;
        }
        throw err;
      }
    },
    create: (body) => http.post(`${base}/create/`, body),
    update: (id, body) => http.patch(`${base}/${id}/update/`, body),
    delete: async (id) => {
      const res = await http.delete(`${base}/${id}/delete/`);
      return res ?? true;
    },
    getHistory: (id) => http.get(`${base}/${id}/history/`),
    getModelHistory: () => http.get(`${base}/model-history/`),
  };
};

const downloadReportFile = async (path, params, fallbackFilename) => {
  const query = serializeParams(normalizeParams(params));
  const response = await authenticatedFetch(`${BaseURL}${path}${query}`);
  return downloadBlobResponse(response, fallbackFilename);
};

const openReportPdf = (path, params) =>
  openPdfPreview({ path, query: serializeParams(normalizeParams(params)) });

const personalSection = createSectionApi('personal-information');
const contactSection = createSectionApi('contact-information');
const educationSection = createSectionApi('educational-information');
const experienceSection = createSectionApi('work-experience-information');
const nationalitySection = createSectionApi('nationality-information');
const medicalSection = createSectionApi('medical-history-information');
const policeCaseSection = createSectionApi('police-case-information');
const bankSection = createSectionApi('bank-information');
const workScheduleSection = createSectionApi('work-schedule');
const salaryStructureSection = createSectionApi('salary-structure');
const emergencyContactSection = createSectionApi('emergency-contact-information');

export const employeeDetailAPI = {
  // ==========================================
  // BASIC DETAILS APIS
  // ==========================================
  updateBasicDetails: (employeeId, body, photoFile = null) => {
    if (photoFile) {
      const formData = new FormData();
      Object.entries(body || {}).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          formData.append(key, value);
        }
      });
      formData.append('employee_photo', photoFile);
      return http.patch(`${ROOT}/${employeeId}/update/`, formData);
    }
    return http.patch(`${ROOT}/${employeeId}/update/`, body);
  },

  getBasicDetailsHistory: (employeeId) =>
    http.get(`${ROOT}/${employeeId}/history/`),

  getStatusChangeHistory: (employeeId) =>
    http.get(`${ROOT}/${employeeId}/status-change-history/`),

  getBasicDetailsModelHistory: () => http.get(`${ROOT}/model-history/`),

  // ==========================================
  // PERSONAL INFORMATION APIS
  // ==========================================
  getPersonalDetailsUtils: personalSection.getUtils,
  getPersonalDetails: personalSection.get,
  createPersonalDetails: personalSection.create,
  updatePersonalDetails: personalSection.update,
  deletePersonalDetails: personalSection.delete,
  getPersonalDetailsHistory: personalSection.getHistory,
  getPersonalDetailsModelHistory: personalSection.getModelHistory,

  // ==========================================
  // CONTACT INFORMATION & EMERGENCY CONTACTS APIS
  // ==========================================
  getContactDetailsUtils: contactSection.getUtils,
  getEmergencyContactDetailsUtils: emergencyContactSection.getUtils,
  getContactDetails: contactSection.get,
  createContactDetails: contactSection.create,
  updateContactDetails: contactSection.update,
  deleteContactDetails: contactSection.delete,
  getContactDetailsHistory: contactSection.getHistory,
  getContactDetailsModelHistory: contactSection.getModelHistory,

  getEmergencyContactUtils: () => emergencyContactSection.getUtils({ static: 'true' }),
  getEmergencyContactsList: emergencyContactSection.get,
  createEmergencyContact: emergencyContactSection.create,
  updateEmergencyContact: emergencyContactSection.update,
  deleteEmergencyContact: emergencyContactSection.delete,
  getEmergencyContactHistory: emergencyContactSection.getHistory,
  getEmergencyContactModelHistory: emergencyContactSection.getModelHistory,

  // ==========================================
  // EDUCATIONAL INFORMATION APIS
  // ==========================================
  getEducationalDetailsUtils: educationSection.getUtils,
  getEducationalDetails: educationSection.get,
  createEducationalDetails: educationSection.create,
  updateEducationalDetails: educationSection.update,
  deleteEducationalDetails: educationSection.delete,
  getEducationalDetailsHistory: educationSection.getHistory,
  getEducationalDetailsModelHistory: educationSection.getModelHistory,

  // ==========================================
  // WORK EXPERIENCE APIS
  // ==========================================
  getWorkExperienceUtils: () => experienceSection.getUtils({ static: 'true' }),
  getWorkExperience: experienceSection.get,
  createWorkExperience: experienceSection.create,
  updateWorkExperience: experienceSection.update,
  deleteWorkExperience: experienceSection.delete,
  getWorkExperienceHistory: experienceSection.getHistory,
  getWorkExperienceModelHistory: experienceSection.getModelHistory,

  // ==========================================
  // NATIONALITY APIS
  // ==========================================
  getNationalityDetailsUtils: nationalitySection.getUtils,
  getNationalityDetails: nationalitySection.get,
  createNationalityDetails: nationalitySection.create,
  updateNationalityDetails: nationalitySection.update,
  deleteNationalityDetails: nationalitySection.delete,
  getNationalityDetailsHistory: nationalitySection.getHistory,
  getNationalityDetailsModelHistory: nationalitySection.getModelHistory,

  // ==========================================
  // MEDICAL HISTORY APIS
  // ==========================================
  getMedicalHistoryUtils: () => medicalSection.getUtils({ static: 'true' }),
  getMedicalHistory: medicalSection.get,
  createMedicalHistory: medicalSection.create,
  updateMedicalHistory: medicalSection.update,
  deleteMedicalHistory: medicalSection.delete,
  getMedicalHistoryHistory: medicalSection.getHistory,
  getMedicalHistoryModelHistory: medicalSection.getModelHistory,

  // ==========================================
  // POLICE CASE APIS
  // ==========================================
  getPoliceCaseUtils: () => policeCaseSection.getUtils({ static: 'true' }),
  getPoliceCase: policeCaseSection.get,
  createPoliceCase: policeCaseSection.create,
  updatePoliceCase: policeCaseSection.update,
  deletePoliceCase: policeCaseSection.delete,
  getPoliceCaseHistory: policeCaseSection.getHistory,
  getPoliceCaseModelHistory: policeCaseSection.getModelHistory,

  // ==========================================
  // BANK INFORMATION APIS
  // ==========================================
  getBankInfoUtils: bankSection.getUtils,
  getBankInfo: bankSection.get,
  createBankInfo: bankSection.create,
  updateBankInfo: bankSection.update,
  deleteBankInfo: bankSection.delete,
  getBankInfoHistory: bankSection.getHistory,
  getBankInfoModelHistory: bankSection.getModelHistory,

  // ==========================================
  // WORK SCHEDULE APIS
  // ==========================================
  getWorkShifts: () =>
    http.get('/api/service_attendance/workshifts/get-workshifts/'),
  getWorkSchedule: workScheduleSection.get,
  createWorkSchedule: workScheduleSection.create,
  updateWorkSchedule: workScheduleSection.update,
  deleteWorkSchedule: workScheduleSection.delete,
  getWorkScheduleHistory: workScheduleSection.getHistory,
  getWorkScheduleModelHistory: workScheduleSection.getModelHistory,

  // ==========================================
  // SALARY STRUCTURE APIS
  // ==========================================
  getSalaryStructureUtils: (params = { static: true }) => {
    const normalized = { ...params };
    if (normalized.salary_structure === true) {
      normalized.salary_structure = 'true';
    }
    return salaryStructureSection.getUtils(normalized);
  },
  getSalaryStructureAssignment: salaryStructureSection.get,
  createSalaryStructureAssignment: salaryStructureSection.create,
  updateSalaryStructureAssignment: salaryStructureSection.update,
  deleteSalaryStructureAssignment: salaryStructureSection.delete,
  getSalaryStructureAssignmentHistory: salaryStructureSection.getHistory,
  getSalaryStructureAssignmentModelHistory: salaryStructureSection.getModelHistory,

  // ==========================================
  // EMPLOYEE REPORTS & EXPORT APIS
  // ==========================================
  getEmployeeMonthlyReport: ({ employeeId, month, companyId }) =>
    http.get(`${ROOT}/employee-monthly-report/`, {
      params: { employee_id: employeeId, month, company_id: companyId },
    }),

  getEmployeeDailyReport: ({ employeeId, date, companyId }) =>
    http.get(`${ROOT}/employee-daily-report/`, {
      params: { employee_id: employeeId, date, company_id: companyId },
    }),

  getEmployeeWeeklyReport: ({ employeeId, date, companyId }) =>
    http.get(`${ROOT}/employee-weekly-report/`, {
      params: { employee_id: employeeId, date, company_id: companyId },
    }),

  exportEmployeePdf: ({ reportType, employeeId, date, companyId }) =>
    openReportPdf(`${ROOT}/employee-${reportType}-pdf/`, {
      employee_id: employeeId,
      date,
      company_id: companyId,
    }),

  exportEmployeeExcel: ({ reportType, employeeId, date, companyId }) =>
    downloadReportFile(
      `${ROOT}/employee-${reportType}-excel/`,
      { employee_id: employeeId, date, company_id: companyId },
      `${reportType}_report_${employeeId}_${date}.xlsx`
    ),

  exportEmployeeCustomRange: ({
    employeeId,
    format = 'pdf',
    startDate,
    endDate,
    companyId,
  }) => {
    const path = `${ROOT}/employee-custom-range-${format}/`;
    const params = {
      employee_id: employeeId,
      start_date: startDate,
      end_date: endDate,
      company_id: companyId,
    };
    if (format === 'pdf') return openReportPdf(path, params);
    return downloadReportFile(
      path,
      params,
      `attendance_${employeeId}_${startDate}_to_${endDate}.xlsx`
    );
  },

  exportPayrollDoc: ({
    month,
    year,
    company,
    fileFormat = 'pdf',
    employeeId,
  }) => {
    const path = `${ROOT}/export-payroll-doc/`;
    const params = {
      month,
      year,
      company,
      file_format: fileFormat,
      employee_id: employeeId,
    };
    if (fileFormat !== 'excel') return openReportPdf(path, params);
    return downloadReportFile(
      path,
      params,
      `payroll_statement_${employeeId}_${month}_${year}.xlsx`
    );
  },
};

export default employeeDetailAPI;
