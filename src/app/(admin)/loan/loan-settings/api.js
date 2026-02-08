import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = BaseURL;
const API_TOKEN = secureTokenManager.getToken('access_token');

/**
 * Create a new loan setting for a company
*/
export const createLoanSettingAPI = async (
    company,
    allow_line_manager_first_signatory,
    allow_department_head_first_signatory
) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/settings/create/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_TOKEN}`
        },
        body: JSON.stringify({
            company,
            allow_line_manager_first_signatory,
            allow_department_head_first_signatory
        })
    });
    
    if (!response.ok) {
        throw new Error('Failed to create loan setting');
    }
    
    return response;
};

/**
 * Fetch all loan settings
 */
export const fetchLoanSettingsAPI = async () => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/settings/fetch/`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_TOKEN}`
        }
    });
    
    if (!response.ok) {
        throw new Error('Failed to fetch loan settings');
    }
    
    return response;
};

/**
 * Update an existing loan setting
 */
export const updateLoanSettingAPI = async (settingId, data) => {
    console.log(settingId, data);
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/settings/${settingId}/update/`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_TOKEN}`
        },
        body: JSON.stringify(data)
    });
    
    if (!response.ok) {
        throw new Error('Failed to update loan setting');
    }
    
    return response;
};

/**
 * Delete a loan setting
*/
export const deleteLoanSettingAPI = async (settingId) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/settings/${settingId}/delete/`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`
        }
    });
    
    if (!response.ok) {
        throw new Error('Failed to delete loan setting');
    }
    
    return response;
};

/**
 * Fetch utility data (companies list)
*/
export const fetchLoanUtilsAPI = async () => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/settings/fetch/utils/`, {
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
        }
    });
    
    if (!response.ok) {
        throw new Error('Failed to fetch utilities data');
    }
    
    return response;
};