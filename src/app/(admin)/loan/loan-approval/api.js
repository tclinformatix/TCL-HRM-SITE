import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = BaseURL;
const API_TOKEN = secureTokenManager.getToken('access_token');

/**
 * Fetch all loan approval requests (signatory requests)
 * @returns {Promise<Response>} API response with all loan approvals
 */
export const fetchAllLoanApprovalsAPI = async () => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/approval/fetch-signatory-requests/`, {
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
        }
    });
    if (!response.ok) {
        throw new Error('Failed to fetch loan approvals');
    }
    return response;
};

/**
 * Fetch individual loan approval request by ID
 * @param {number} pk - Loan approval ID
 * @returns {Promise<Response>} API response with loan approval details
 */
export const fetchIndividualLoanApprovalAPI = async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/approval/${pk}/fetch/`, {
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
        }
    });
    if (!response.ok) {
        throw new Error('Failed to fetch loan approval details');
    }
    return response;
};

/**
 * Check if user can approve or reject loan
 * @param {number} pk - Loan ID (not approval ID)
 * @returns {Promise<Response>} API response
 */
export const checkCanApproveRejectAPI = async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/approval/${pk}/can-approve-reject/`, {
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
        }
    });
    if (!response.ok) {
        throw new Error('Failed to check approve/reject permission');
    }
    return response;
};

/**
 * Check if user can update loan
 * @param {number} pk - Loan ID (not approval ID)
 * @returns {Promise<Response>} API response
 */
export const checkCanUpdateAPI = async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/approval/${pk}/can-update/`, {
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
        }
    });
    if (!response.ok) {
        throw new Error('Failed to check update permission');
    }
    return response;
};

/**
 * Check if user can override loan approval
 * @returns {Promise<Response>} API response
 */
export const checkCanOverrideAPI = async () => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/approval/can-override/`, {
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
        }
    });
    if (!response.ok) {
        throw new Error('Failed to check override permission');
    }
    return response;
};

/**
 * Approve loan request
 * @param {number} pk - Approval layer ID
 * @param {Object} data - Approval data (comments)
 * @returns {Promise<Response>} API response
 */
export const approveLoanAPI = async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/approval/${pk}/approve/`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    });
    if (!response.ok) {
        throw new Error('Failed to approve loan request');
    }
    return response;
};

/**
 * Reject loan request
 * @param {number} pk - Approval layer ID
 * @param {Object} data - Rejection data (comments)
 * @returns {Promise<Response>} API response
 */
export const rejectLoanAPI = async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/approval/${pk}/reject/`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    });
    if (!response.ok) {
        throw new Error('Failed to reject loan request');
    }
    return response;
};

/**
 * Update loan request in signatory workflow
 * @param {number} pk - Loan ID (not approval ID)
 * @param {Object} data - Update data
 * @returns {Promise<Response>} API response
 */
export const updateLoanInSignatoryAPI = async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/approval/${pk}/update-in-signatory/`, {
        method: 'PUT',
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    });
    if (!response.ok) {
        throw new Error('Failed to update loan request');
    }
    return response;
};

/**
 * Override loan approval status
 * @param {number} pk - Approval layer ID
 * @param {Object} data - Override data (status, comments)
 * @returns {Promise<Response>} API response
 */
export const overrideLoanAPI = async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/approval/${pk}/override/`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    });
    if (!response.ok) {
        throw new Error('Failed to override loan request');
    }
    return response;
};