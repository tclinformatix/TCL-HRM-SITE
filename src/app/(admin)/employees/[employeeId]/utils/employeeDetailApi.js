// utils/employeeDetailApi.js
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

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

export const employeeDetailAPI = {
    // PERSONAL INFORMATION APIS
    async getPersonalDetailsUtils() {
        const response = await fetch(`${BaseURL}/api/employee/employee/personal-information/utils/?static=true`, {
            headers: getAuthHeaders()
        });
        if (!response.ok) throw new Error('Failed to fetch personal utils');
        return await response.json();
    },

    async createPersonalDetails(body) {
        const response = await fetch(`${BaseURL}/api/employee/employee/personal-information/create/`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(body)
        });
        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || errData.message || errData.detail || 'Failed to create personal details');
        }
        return await response.json();
    },

    async updatePersonalDetails(employeeId, body) {
        const response = await fetch(`${BaseURL}/api/employee/employee/personal-information/${employeeId}/update/`, {
            method: 'PATCH',
            headers: getAuthHeaders(),
            body: JSON.stringify(body)
        });
        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || errData.message || errData.detail || 'Failed to update personal details');
        }
        return await response.json();
    },

    // CONTACT INFORMATION APIS
    async createContactDetails(body) {
        const response = await fetch(`${BaseURL}/api/employee/employee/contact-information/create/`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(body)
        });
        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || errData.message || errData.detail || 'Failed to create contact details');
        }
        return await response.json();
    },

    async updateContactDetails(employeeId, body) {
        const response = await fetch(`${BaseURL}/api/employee/employee/contact-information/${employeeId}/update/`, {
            method: 'PATCH',
            headers: getAuthHeaders(),
            body: JSON.stringify(body)
        });
        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || errData.message || errData.detail || 'Failed to update contact details');
        }
        return await response.json();
    },

    // EDUCATIONAL INFORMATION APIS
    async createEducationalDetails(formData) {
        const response = await fetch(`${BaseURL}/api/employee/employee/educational-information/create/`, {
            method: 'POST',
            headers: getAuthHeaders(false),
            body: formData
        });
        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || errData.message || errData.detail || 'Failed to create educational details');
        }
        return await response.json();
    },

    async updateEducationalDetails(employeeId, formData) {
        const response = await fetch(`${BaseURL}/api/employee/employee/educational-information/${employeeId}/update/`, {
            method: 'PATCH',
            headers: getAuthHeaders(false),
            body: formData
        });
        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || errData.message || errData.detail || 'Failed to update educational details');
        }
        return await response.json();
    },

    // WORK EXPERIENCE APIS
    async createWorkExperience(formData) {
        const response = await fetch(`${BaseURL}/api/employee/employee/work-experience-information/create/`, {
            method: 'POST',
            headers: getAuthHeaders(false),
            body: formData
        });
        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || errData.message || errData.detail || 'Failed to create work experience');
        }
        return await response.json();
    },

    async updateWorkExperience(employeeId, formData) {
        const response = await fetch(`${BaseURL}/api/employee/employee/work-experience-information/${employeeId}/update/`, {
            method: 'PATCH',
            headers: getAuthHeaders(false),
            body: formData
        });
        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || errData.message || errData.detail || 'Failed to update work experience');
        }
        return await response.json();
    },

    // NATIONALITY INFORMATION APIS
    async createNationalityDetails(formData) {
        const response = await fetch(`${BaseURL}/api/employee/employee/nationality-information/create/`, {
            method: 'POST',
            headers: getAuthHeaders(false),
            body: formData
        });
        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || errData.message || errData.detail || 'Failed to create nationality details');
        }
        return await response.json();
    },

    async updateNationalityDetails(employeeId, formData) {
        const response = await fetch(`${BaseURL}/api/employee/employee/nationality-information/${employeeId}/update/`, {
            method: 'PATCH',
            headers: getAuthHeaders(false),
            body: formData
        });
        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || errData.message || errData.detail || 'Failed to update nationality details');
        }
        return await response.json();
    },

    // MEDICAL HISTORY INFORMATION APIS
    async createMedicalHistory(body) {
        const response = await fetch(`${BaseURL}/api/employee/employee/medical-history-information/create/`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(body)
        });
        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || errData.message || errData.detail || 'Failed to create medical history');
        }
        return await response.json();
    },

    async updateMedicalHistory(employeeId, body) {
        const response = await fetch(`${BaseURL}/api/employee/employee/medical-history-information/${employeeId}/update/`, {
            method: 'PATCH',
            headers: getAuthHeaders(),
            body: JSON.stringify(body)
        });
        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || errData.message || errData.detail || 'Failed to update medical history');
        }
        return await response.json();
    }
};
