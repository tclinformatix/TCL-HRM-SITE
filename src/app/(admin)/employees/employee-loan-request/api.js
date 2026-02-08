import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = BaseURL;
// Note: Ensure the token is valid when these functions are called. 
// If your token rotates frequently, you might want to move this inside the functions.
const API_TOKEN = secureTokenManager.getToken('access_token');

/**
 * 4.1 Fetch Employee Utils (Pay Periods)
 * @returns {Promise<Response>} API response with pay periods
 */
export const fetchEmployeeLoanUtilsAPI = async () => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/employee/utils/`, {
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
        }
    });
    if (!response.ok) {
        throw new Error('Failed to fetch employee loan utils');
    }
    return response;
};

/**
 * 4.2 Fetch All Employee Loans (With Filters)
 * @param {Object} filters - Optional filters (status, employee_id, start_date, end_date)
 * @returns {Promise<Response>} API response with list of loans
 */
export const fetchAllEmployeeLoansAPI = async (filters = {}) => {
    // Construct query parameters
    const queryParams = new URLSearchParams();
    Object.keys(filters).forEach(key => {
        if (filters[key]) {
            queryParams.append(key, filters[key]);
        }
    });

    const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';

    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/employee/fetch/${queryString}`, {
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
        }
    });
    if (!response.ok) {
        throw new Error('Failed to fetch employee loans');
    }
    return response;
};

/**
 * 4.3 Fetch Single Loan by ID
 * @param {number} pk - Loan ID
 * @returns {Promise<Response>} API response with single loan details
 */
export const fetchSingleEmployeeLoanAPI = async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/employee/${pk}/fetch/`, {
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
        }
    });
    if (!response.ok) {
        throw new Error('Failed to fetch single loan details');
    }
    return response;
};

/**
 * 4.4 Fetch Employee's Own Loans
 * @param {number} [requestId] - Optional specific loan request ID
 * @returns {Promise<Response>} API response with employee's own loans
 */
export const fetchOwnEmployeeLoansAPI = async (requestId = null) => {
    let url = `${API_BASE_URL}/api/service_payroll/loan/employee/fetch-employee-loan/`;
    
    if (requestId) {
        url += `?request_id=${requestId}`;
    }

    const response = await fetch(url, {
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
        }
    });
    if (!response.ok) {
        throw new Error('Failed to fetch your loans');
    }
    return response;
};

/**
 * 4.5 Create Employee Loan Request
 * @param {Object} data - Loan request data (loan_type, loan_amount, etc.)
 * @returns {Promise<Response>} API response
 */
export const createEmployeeLoanRequestAPI = async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/employee/create/`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    });
    if (!response.ok) {
        // You might want to handle 400 validation errors specifically in your component
        throw new Error('Failed to create loan request');
    }
    return response;
};

/**
 * 4.6 Update Employee Loan Request
 * @param {number} pk - Loan ID
 * @param {Object} data - Updated data
 * @returns {Promise<Response>} API response
 */
export const updateEmployeeLoanRequestAPI = async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/employee/${pk}/update/`, {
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
 * 4.7 Delete Employee Loan Request
 * @param {number} pk - Loan ID
 * @returns {Promise<Response>} API response (204 No Content on success)
 */
export const deleteEmployeeLoanRequestAPI = async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/employee/${pk}/delete/`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
        }
    });
    if (!response.ok) {
        throw new Error('Failed to delete loan request');
    }
    return response;
};