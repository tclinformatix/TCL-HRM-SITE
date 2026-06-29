import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = BaseURL;
const API_TOKEN = secureTokenManager.getToken('access_token');

/**
 * Fetch utility data (companies and employees)
 * @returns {Promise<Response>} API response with companies and employees
 */
export const fetchSignatoryUtilsAPI = async () => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/signatory-layer/fetch-utils/`, {
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
        }
    });
    if (!response.ok) {
        throw new Error('Failed to fetch signatory utils');
    }
    return response;
};

/**
 * Fetch all loan signatory layers
 * @returns {Promise<Response>} API response with all signatory layers
 */
export const fetchAllSignatoryLayersAPI = async () => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/signatory-layer/fetch-all/`, {
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
        }
    });
    if (!response.ok) {
        throw new Error('Failed to fetch signatory layers');
    }
    return response;
};

/**
 * Fetch individual signatory layer by ID
 * @param {number} pk - Signatory layer ID
 * @returns {Promise<Response>} API response with signatory layer details
 */
export const fetchSignatoryLayerAPI = async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/signatory-layer/${pk}/fetch/`, {
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
        }
    });
    if (!response.ok) {
        throw new Error('Failed to fetch signatory layer');
    }
    return response;
};

/**
 * Create new loan signatory layer
 * @param {number} company - Company ID
 * @param {number} signatory_layer - Layer number
 * @param {Array<number>} signatory - Array of employee IDs
 * @returns {Promise<Response>} API response
 */
export const createSignatoryLayerAPI = async (company, signatory_layer, signatory) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/signatory-layer/create/`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            company,
            signatory_layer,
            signatory
        })
    });
    if (!response.ok) {
        throw new Error('Failed to create signatory layer');
    }
    return response;
};

/**
 * Update existing loan signatory layer
 * @param {number} pk - Signatory layer ID
 * @param {Object} data - Update data
 * @returns {Promise<Response>} API response
 */
export const updateSignatoryLayerAPI = async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/signatory-layer/${pk}/update/`, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    });
    if (!response.ok) {
        throw new Error('Failed to update signatory layer');
    }
    return response;
};

/**
 * Delete loan signatory layer
 * @param {number} pk - Signatory layer ID
 * @returns {Promise<Response>} API response
 */
export const deleteSignatoryLayerAPI = async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/signatory-layer/${pk}/delete/`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
        }
    });
    if (!response.ok) {
        throw new Error('Failed to delete signatory layer');
    }
    return response;
};