// utils/employeeDetailApi.js
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { downloadBlobResponse } from '@/utils/downloadBlob';

const getAuthHeaders = (isJson = true) => {
    const token = secureTokenManager.getToken('access_token');
    const headers = {
        'Authorization': `Bearer ${token}`
    };
    if (isJson) {
        headers['Content-Type'] = 'application/json';
    }
    return headers;
};

// Generic response handler to avoid repeating status checks
const handleResponse = async (response, defaultErrorMsg) => {
    if (response.ok) {
        return await response.json();
    }
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || errData.message || errData.detail || defaultErrorMsg);
};

const formatQueryParams = (params = { static: 'true' }) => {
    if (typeof params === 'string') return params ? `?${params}` : '';
    if (params && typeof params === 'object') {
        const sp = new URLSearchParams();
        Object.entries(params).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== '') {
                sp.append(k, v);
            }
        });
        const str = sp.toString();
        return str ? `?${str}` : '';
    }
    return '';
};

export const employeeDetailAPI = {
    // ==========================================
    // BASIC / EMPLOYMENT INFORMATION APIS
    // ==========================================
    async updateBasicDetails(employeeId, body, photoFile = null) {
        const token = secureTokenManager.getToken('access_token');
        let response;
        if (photoFile) {
            const formData = new FormData();
            Object.keys(body).forEach((key) => {
                if (body[key] !== null && body[key] !== undefined) {
                    formData.append(key, body[key]);
                }
            });
            formData.append('employee_photo', photoFile);
            response = await fetch(`${BaseURL}/api/employee/employee/${employeeId}/update/`, {
                method: 'PATCH',
                headers: {
                    Authorization: `Bearer ${token}`
                },
                body: formData
            });
        } else {
            response = await fetch(`${BaseURL}/api/employee/employee/${employeeId}/update/`, {
                method: 'PATCH',
                headers: getAuthHeaders(),
                body: JSON.stringify(body)
            });
        }
        return handleResponse(response, 'Failed to update basic details');
    },

    async getBasicDetailsHistory(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/${employeeId}/history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch basic details history');
    },

    async getStatusChangeHistory(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/${employeeId}/status-change-history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch status change history');
    },

    async getBasicDetailsModelHistory() {
        const response = await fetch(`${BaseURL}/api/employee/employee/model-history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch basic details model history');
    },

    // ==========================================
    // PERSONAL INFORMATION APIS
    // ==========================================
    async getPersonalDetailsUtils(params = { static: 'true' }) {
        const response = await fetch(`${BaseURL}/api/employee/employee/personal-information/utils/${formatQueryParams(params)}`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch personal utils');
    },

    async getPersonalDetails(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/personal-information/${employeeId}/detail/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch personal details');
    },

    async createPersonalDetails(body) {
        const response = await fetch(`${BaseURL}/api/employee/employee/personal-information/create/`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(body)
        });
        return handleResponse(response, 'Failed to create personal details');
    },

    async updatePersonalDetails(employeeId, body) {
        const response = await fetch(`${BaseURL}/api/employee/employee/personal-information/${employeeId}/update/`, {
            method: 'PATCH',
            headers: getAuthHeaders(),
            body: JSON.stringify(body)
        });
        return handleResponse(response, 'Failed to update personal details');
    },

    async deletePersonalDetails(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/personal-information/${employeeId}/delete/`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        if (response.status === 204) return true;
        return handleResponse(response, 'Failed to delete personal details');
    },

    async getPersonalDetailsHistory(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/personal-information/${employeeId}/history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch personal details history');
    },

    async getPersonalDetailsModelHistory() {
        const response = await fetch(`${BaseURL}/api/employee/employee/personal-information/model-history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch personal details model history');
    },

    // ==========================================
    // CONTACT INFORMATION APIS
    // ==========================================
    async getContactDetailsUtils(params = { static: 'true' }) {
        const response = await fetch(`${BaseURL}/api/employee/employee/contact-information/utils/${formatQueryParams(params)}`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch contact utils');
    },

    async getEmergencyContactDetailsUtils(params = { static: 'true' }) {
        const response = await fetch(`${BaseURL}/api/employee/employee/emergency-contact-information/utils/${formatQueryParams(params)}`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch emergency contact utils');
    },

    async getContactDetails(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/contact-information/${employeeId}/detail/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch contact details');
    },

    async createContactDetails(body) {
        const response = await fetch(`${BaseURL}/api/employee/employee/contact-information/create/`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(body)
        });
        return handleResponse(response, 'Failed to create contact details');
    },

    async updateContactDetails(employeeId, body) {
        const response = await fetch(`${BaseURL}/api/employee/employee/contact-information/${employeeId}/update/`, {
            method: 'PATCH',
            headers: getAuthHeaders(),
            body: JSON.stringify(body)
        });
        return handleResponse(response, 'Failed to update contact details');
    },

    async deleteContactDetails(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/contact-information/${employeeId}/delete/`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        if (response.status === 204) return true;
        return handleResponse(response, 'Failed to delete contact details');
    },

    async getContactDetailsHistory(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/contact-information/${employeeId}/history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch contact details history');
    },

    async getContactDetailsModelHistory() {
        const response = await fetch(`${BaseURL}/api/employee/employee/contact-information/model-history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch contact details model history');
    },

    // ==========================================
    // EDUCATIONAL INFORMATION APIS
    // ==========================================
    async getEducationalDetailsUtils(params = { static: 'true' }) {
        const response = await fetch(`${BaseURL}/api/employee/employee/educational-information/utils/${formatQueryParams(params)}`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch educational utils');
    },

    async getEducationalDetails(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/educational-information/${employeeId}/detail/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch educational details');
    },

    async createEducationalDetails(formData) {
        const response = await fetch(`${BaseURL}/api/employee/employee/educational-information/create/`, {
            method: 'POST',
            headers: getAuthHeaders(false),
            body: formData
        });
        return handleResponse(response, 'Failed to create educational details');
    },

    async updateEducationalDetails(employeeId, formData) {
        const response = await fetch(`${BaseURL}/api/employee/employee/educational-information/${employeeId}/update/`, {
            method: 'PATCH',
            headers: getAuthHeaders(false),
            body: formData
        });
        return handleResponse(response, 'Failed to update educational details');
    },

    async deleteEducationalDetails(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/educational-information/${employeeId}/delete/`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        if (response.status === 204) return true;
        return handleResponse(response, 'Failed to delete educational details');
    },

    async getEducationalDetailsHistory(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/educational-information/${employeeId}/history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch educational details history');
    },

    async getEducationalDetailsModelHistory() {
        const response = await fetch(`${BaseURL}/api/employee/employee/educational-information/model-history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch educational details model history');
    },

    // ==========================================
    // WORK EXPERIENCE APIS
    // ==========================================
    async getWorkExperienceUtils() {
        const response = await fetch(`${BaseURL}/api/employee/employee/work-experience-information/utils/?static=true`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch work experience utils');
    },

    async getWorkExperience(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/work-experience-information/${employeeId}/detail/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch work experience details');
    },

    async createWorkExperience(formData) {
        const response = await fetch(`${BaseURL}/api/employee/employee/work-experience-information/create/`, {
            method: 'POST',
            headers: getAuthHeaders(false),
            body: formData
        });
        return handleResponse(response, 'Failed to create work experience');
    },

    async updateWorkExperience(employeeId, formData) {
        const response = await fetch(`${BaseURL}/api/employee/employee/work-experience-information/${employeeId}/update/`, {
            method: 'PATCH',
            headers: getAuthHeaders(false),
            body: formData
        });
        return handleResponse(response, 'Failed to update work experience');
    },

    async deleteWorkExperience(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/work-experience-information/${employeeId}/delete/`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        if (response.status === 204) return true;
        return handleResponse(response, 'Failed to delete work experience');
    },

    async getWorkExperienceHistory(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/work-experience-information/${employeeId}/history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch work experience history');
    },

    async getWorkExperienceModelHistory() {
        const response = await fetch(`${BaseURL}/api/employee/employee/work-experience-information/model-history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch work experience model history');
    },

    // ==========================================
    // NATIONALITY INFORMATION APIS
    // ==========================================
    async getNationalityDetailsUtils(params = { static: 'true' }) {
        const response = await fetch(`${BaseURL}/api/employee/employee/nationality-information/utils/${formatQueryParams(params)}`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch nationality utils');
    },

    async getNationalityDetails(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/nationality-information/${employeeId}/detail/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch nationality details');
    },

    async createNationalityDetails(formData) {
        const response = await fetch(`${BaseURL}/api/employee/employee/nationality-information/create/`, {
            method: 'POST',
            headers: getAuthHeaders(false),
            body: formData
        });
        return handleResponse(response, 'Failed to create nationality details');
    },

    async updateNationalityDetails(employeeId, formData) {
        const response = await fetch(`${BaseURL}/api/employee/employee/nationality-information/${employeeId}/update/`, {
            method: 'PATCH',
            headers: getAuthHeaders(false),
            body: formData
        });
        return handleResponse(response, 'Failed to update nationality details');
    },

    async deleteNationalityDetails(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/nationality-information/${employeeId}/delete/`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        if (response.status === 204) return true;
        return handleResponse(response, 'Failed to delete nationality details');
    },

    async getNationalityDetailsHistory(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/nationality-information/${employeeId}/history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch nationality details history');
    },

    async getNationalityDetailsModelHistory() {
        const response = await fetch(`${BaseURL}/api/employee/employee/nationality-information/model-history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch nationality details model history');
    },

    // ==========================================
    // MEDICAL HISTORY INFORMATION APIS
    // ==========================================
    async getMedicalHistoryUtils() {
        const response = await fetch(`${BaseURL}/api/employee/employee/medical-history-information/utils/?static=true`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch medical history utils');
    },

    async getMedicalHistory(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/medical-history-information/${employeeId}/detail/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch medical history');
    },

    async createMedicalHistory(body) {
        const response = await fetch(`${BaseURL}/api/employee/employee/medical-history-information/create/`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(body)
        });
        return handleResponse(response, 'Failed to create medical history');
    },

    async updateMedicalHistory(employeeId, body) {
        const response = await fetch(`${BaseURL}/api/employee/employee/medical-history-information/${employeeId}/update/`, {
            method: 'PATCH',
            headers: getAuthHeaders(),
            body: JSON.stringify(body)
        });
        return handleResponse(response, 'Failed to update medical history');
    },

    async deleteMedicalHistory(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/medical-history-information/${employeeId}/delete/`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        if (response.status === 204) return true;
        return handleResponse(response, 'Failed to delete medical history');
    },

    async getMedicalHistoryHistory(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/medical-history-information/${employeeId}/history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch medical history history');
    },

    async getMedicalHistoryModelHistory() {
        const response = await fetch(`${BaseURL}/api/employee/employee/medical-history-information/model-history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch medical history model history');
    },

    // ==========================================
    // POLICE CASE INFORMATION APIS
    // ==========================================
    async getPoliceCaseUtils() {
        const response = await fetch(`${BaseURL}/api/employee/employee/police-case-information/utils/?static=true`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch police case utils');
    },

    async getPoliceCase(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/police-case-information/${employeeId}/detail/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch police case information');
    },

    async createPoliceCase(body) {
        const response = await fetch(`${BaseURL}/api/employee/employee/police-case-information/create/`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(body)
        });
        return handleResponse(response, 'Failed to create police case information');
    },

    async updatePoliceCase(employeeId, body) {
        const response = await fetch(`${BaseURL}/api/employee/employee/police-case-information/${employeeId}/update/`, {
            method: 'PATCH',
            headers: getAuthHeaders(),
            body: JSON.stringify(body)
        });
        return handleResponse(response, 'Failed to update police case information');
    },

    async deletePoliceCase(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/police-case-information/${employeeId}/delete/`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        if (response.status === 204) return true;
        return handleResponse(response, 'Failed to delete police case information');
    },

    async getPoliceCaseHistory(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/police-case-information/${employeeId}/history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch police case history');
    },

    async getPoliceCaseModelHistory() {
        const response = await fetch(`${BaseURL}/api/employee/employee/police-case-information/model-history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch police case model history');
    },

    // ==========================================
    // BANK INFORMATION APIS
    // ==========================================
    async getBankInfoUtils() {
        const response = await fetch(`${BaseURL}/api/employee/employee/bank-information/utils/?static=true`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch bank info utils');
    },

    async getBankInfo(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/bank-information/${employeeId}/detail/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch bank info');
    },

    async getBankInfoUtils(params = { static: 'true' }) {
        const response = await fetch(`${BaseURL}/api/employee/employee/bank-information/utils/${formatQueryParams(params)}`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch bank info utils');
    },

    async createBankInfo(body) {
        const response = await fetch(`${BaseURL}/api/employee/employee/bank-information/create/`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(body)
        });
        return handleResponse(response, 'Failed to create bank info');
    },

    async updateBankInfo(employeeId, body) {
        const response = await fetch(`${BaseURL}/api/employee/employee/bank-information/${employeeId}/update/`, {
            method: 'PATCH',
            headers: getAuthHeaders(),
            body: JSON.stringify(body)
        });
        return handleResponse(response, 'Failed to update bank info');
    },

    async deleteBankInfo(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/bank-information/${employeeId}/delete/`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        if (response.status === 204) return true;
        return handleResponse(response, 'Failed to delete bank info');
    },

    async getBankInfoHistory(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/bank-information/${employeeId}/history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch bank info history');
    },

    async getBankInfoModelHistory() {
        const response = await fetch(`${BaseURL}/api/employee/employee/bank-information/model-history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch bank info model history');
    },

    // ==========================================
    // SALARY STRUCTURE APIS
    // ==========================================
    async getSalaryStructureUtils(params = { static: 'true' }) {
        const response = await fetch(`${BaseURL}/api/employee/employee/salary-structure/utils/${formatQueryParams(params)}`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch salary structure utils');
    },

    // ==========================================
    // WORK SHIFT / WORK SCHEDULE APIS
    // ==========================================
    async getWorkShifts() {
        const response = await fetch(`${BaseURL}/api/service_attendance/workshifts/get-workshifts/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch workshifts');
    },

    async getWorkSchedule(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/work-schedule/${employeeId}/detail/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch work schedule details');
    },

    async createWorkSchedule(body) {
        const response = await fetch(`${BaseURL}/api/employee/employee/work-schedule/create/`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(body)
        });
        return handleResponse(response, 'Failed to create work schedule');
    },

    async updateWorkSchedule(scheduleId, body) {
        const response = await fetch(`${BaseURL}/api/employee/employee/work-schedule/${scheduleId}/update/`, {
            method: 'PATCH',
            headers: getAuthHeaders(),
            body: JSON.stringify(body)
        });
        return handleResponse(response, 'Failed to update work schedule');
    },

    async deleteWorkSchedule(scheduleId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/work-schedule/${scheduleId}/delete/`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        if (response.status === 204) return true;
        return handleResponse(response, 'Failed to delete work schedule');
    },

    async getWorkScheduleHistory(scheduleId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/work-schedule/${scheduleId}/history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch work schedule history');
    },

    async getWorkScheduleModelHistory() {
        const response = await fetch(`${BaseURL}/api/employee/employee/work-schedule/model-history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch work schedule model history');
    },

    // ==========================================
    // SALARY STRUCTURE APIS
    // ==========================================
    async getSalaryStructureUtils(params = { static: true }) {
        let queryStr = '';
        if (typeof params === 'string') {
            queryStr = params;
        } else if (params && typeof params === 'object') {
            const searchParams = new URLSearchParams();
            Object.entries(params).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== '') {
                    searchParams.append(key, val);
                }
            });
            queryStr = searchParams.toString();
        }
        const response = await fetch(`${BaseURL}/api/employee/employee/salary-structure/utils/${queryStr ? `?${queryStr}` : ''}`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch salary structure utils');
    },

    async getSalaryStructureAssignment(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/salary-structure/${employeeId}/detail/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch salary structure assignment details');
    },

    async createSalaryStructureAssignment(body) {
        const response = await fetch(`${BaseURL}/api/employee/employee/salary-structure/create/`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(body)
        });
        return handleResponse(response, 'Failed to assign salary structure');
    },

    async updateSalaryStructureAssignment(employeeId, body) {
        const response = await fetch(`${BaseURL}/api/employee/employee/salary-structure/${employeeId}/update/`, {
            method: 'PATCH',
            headers: getAuthHeaders(),
            body: JSON.stringify(body)
        });
        return handleResponse(response, 'Failed to update salary structure assignment');
    },

    async deleteSalaryStructureAssignment(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/salary-structure/${employeeId}/delete/`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        if (response.status === 204) return true;
        return handleResponse(response, 'Failed to delete salary structure assignment');
    },

    async getSalaryStructureAssignmentHistory(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/salary-structure/${employeeId}/history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch salary structure assignment history');
    },

    async getSalaryStructureAssignmentModelHistory() {
        const response = await fetch(`${BaseURL}/api/employee/employee/salary-structure/model-history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch salary structure assignment model history');
    },

    // ==========================================
    // EMERGENCY CONTACT INFORMATION APIS
    // ==========================================
    async getEmergencyContactUtils() {
        const response = await fetch(`${BaseURL}/api/employee/employee/emergency-contact-information/utils/?static=true`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch emergency contact utils');
    },

    async getEmergencyContactsList(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/emergency-contact-information/${employeeId}/list/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch emergency contacts list');
    },

    async createEmergencyContact(body) {
        const response = await fetch(`${BaseURL}/api/employee/employee/emergency-contact-information/create/`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(body)
        });
        return handleResponse(response, 'Failed to create emergency contact');
    },

    async updateEmergencyContact(contactId, body) {
        const response = await fetch(`${BaseURL}/api/employee/employee/emergency-contact-information/${contactId}/update/`, {
            method: 'PATCH',
            headers: getAuthHeaders(),
            body: JSON.stringify(body)
        });
        return handleResponse(response, 'Failed to update emergency contact');
    },

    async deleteEmergencyContact(contactId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/emergency-contact-information/${contactId}/delete/`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        if (response.status === 204) return true;
        return handleResponse(response, 'Failed to delete emergency contact');
    },

    async getEmergencyContactHistory(employeeId) {
        const response = await fetch(`${BaseURL}/api/employee/employee/emergency-contact-information/${employeeId}/history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch emergency contact history');
    },

    async getEmergencyContactModelHistory() {
        const response = await fetch(`${BaseURL}/api/employee/employee/emergency-contact-information/model-history/`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch emergency contact model history');
    },

    // ==========================================
    // ATTENDANCE REPORT & EXPORT APIS
    // ==========================================
    async getEmployeeMonthlyReport({ employeeId, month, companyId }) {
        const params = new URLSearchParams({
            employee_id: employeeId,
            month: month,
            company_id: companyId
        });
        const response = await fetch(`${BaseURL}/api/employee/employee/employee-monthly-report/?${params.toString()}`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch employee monthly report');
    },

    async getEmployeeDailyReport({ employeeId, date, companyId }) {
        const params = new URLSearchParams({
            employee_id: employeeId,
            date: date,
            company_id: companyId
        });
        const response = await fetch(`${BaseURL}/api/employee/employee/employee-daily-report/?${params.toString()}`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch employee daily report');
    },

    async getEmployeeWeeklyReport({ employeeId, date, companyId }) {
        const params = new URLSearchParams({
            employee_id: employeeId,
            date: date,
            company_id: companyId
        });
        const response = await fetch(`${BaseURL}/api/employee/employee/employee-weekly-report/?${params.toString()}`, {
            headers: getAuthHeaders()
        });
        return handleResponse(response, 'Failed to fetch employee weekly report');
    },

    async exportEmployeePdf({ reportType, employeeId, date, companyId }) {
        const params = new URLSearchParams({
            employee_id: employeeId,
            company_id: companyId
        });
        if (reportType === 'monthly') {
            const month = date && date.includes('-') && date.split('-').length >= 2 ? date.slice(0, 7) : date;
            params.append('month', month);
        } else {
            params.append('date', date);
        }
        const endpoint = `employee-${reportType}-pdf`;
        const response = await fetch(`${BaseURL}/api/employee/employee/${endpoint}/?${params.toString()}`, {
            headers: getAuthHeaders(false)
        });
        return downloadBlobResponse(response, `${reportType}_report_${employeeId}_${date}.pdf`);
    },

    async exportEmployeeExcel({ reportType, employeeId, date, companyId }) {
        const params = new URLSearchParams({
            employee_id: employeeId,
            company_id: companyId
        });
        if (reportType === 'monthly') {
            const month = date && date.includes('-') && date.split('-').length >= 2 ? date.slice(0, 7) : date;
            params.append('month', month);
        } else {
            params.append('date', date);
        }
        const endpoint = `employee-${reportType}-excel`;
        const response = await fetch(`${BaseURL}/api/employee/employee/${endpoint}/?${params.toString()}`, {
            headers: getAuthHeaders(false)
        });
        return downloadBlobResponse(response, `${reportType}_report_${employeeId}_${date}.xlsx`);
    },

    async exportEmployeeCustomRange({ employeeId, format = 'pdf', startDate, endDate, companyId }) {
        const params = new URLSearchParams({
            employee_id: employeeId,
            start_date: startDate,
            end_date: endDate,
            company_id: companyId
        });
        const endpoint = `employee-custom-range-${format}`;
        const response = await fetch(`${BaseURL}/api/employee/employee/${endpoint}/?${params.toString()}`, {
            headers: getAuthHeaders(false)
        });
        const ext = format === 'pdf' ? 'pdf' : 'xlsx';
        return downloadBlobResponse(response, `attendance_${employeeId}_${startDate}_to_${endDate}.${ext}`);
    },

    async exportPayrollDoc({ month, year, company, fileFormat = 'pdf', employeeId }) {
        const params = new URLSearchParams({
            month: month,
            year: year,
            company: company,
            file_format: fileFormat,
            employee_id: employeeId
        });
        const response = await fetch(`${BaseURL}/api/employee/employee/export-payroll-doc/?${params.toString()}`, {
            headers: getAuthHeaders(false)
        });
        const ext = fileFormat === 'excel' ? 'xlsx' : 'pdf';
        return downloadBlobResponse(response, `payroll_statement_${employeeId}_${month}_${year}.${ext}`);
    }
};
