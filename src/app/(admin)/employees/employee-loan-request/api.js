import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = BaseURL;

/**
 * Get fresh token for each request to handle token rotation
 */
const getAuthToken = () => secureTokenManager.getToken('access_token');

// ==================== EMPLOYEE LOAN REQUEST API ====================

/**
 * 4.1 Fetch Employee Utils (Pay Periods and Loan Types)
 * Endpoint: GET /loan/employee/utils/
 * @returns {Promise<Response>} API response with pay periods and loan types
 */
export const fetchEmployeeLoanUtilsAPI = async () => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/employee/utils/`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${getAuthToken()}`,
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
 * Endpoint: GET /loan/employee/fetch/
 * @param {Object} filters - Optional filters (status, employee_id, start_date, end_date)
 * @returns {Promise<Response>} API response with list of loans
 */
export const fetchAllEmployeeLoansAPI = async (filters = {}) => {
    const queryParams = new URLSearchParams();
    
    // Only append non-empty filter values
    Object.keys(filters).forEach(key => {
        if (filters[key] !== null && filters[key] !== undefined && filters[key] !== '') {
            queryParams.append(key, filters[key]);
        }
    });

    const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';

    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/employee/fetch/${queryString}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${getAuthToken()}`,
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
 * Endpoint: GET /loan/employee/<pk>/fetch/
 * @param {number} pk - Loan ID
 * @returns {Promise<Response>} API response with single loan details including approval workflow
 */
export const fetchSingleEmployeeLoanAPI = async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/employee/${pk}/fetch/`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${getAuthToken()}`,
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
 * Endpoint: GET /loan/employee/fetch-employee-loan/
 * @param {number} [requestId] - Optional specific loan request ID
 * @returns {Promise<Response>} API response with employee's own loans
 */
export const fetchOwnEmployeeLoansAPI = async (requestId = null) => {
    let url = `${API_BASE_URL}/api/service_payroll/loan/employee/fetch-employee-loan/`;
    
    if (requestId) {
        url += `?request_id=${requestId}`;
    }

    const response = await fetch(url, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${getAuthToken()}`,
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
 * Endpoint: POST /loan/employee/create/
 * Employee ID is automatically set from the logged-in user
 * @param {Object} data - Loan request data
 * @param {number} data.loan_type - Loan type ID (required)
 * @param {string} data.loan_amount - Loan amount (required)
 * @param {string} data.loan_date - Loan date in YYYY-MM-DD format (required)
 * @param {number} data.total_installments - Total installments (required)
 * @param {string} [data.repayment_start_date] - Repayment start date in YYYY-MM-DD format (optional)
 * @param {string} [data.remarks] - Remarks/reason for loan (optional)
 * @returns {Promise<Response>} API response with created loan
 */
export const createEmployeeLoanRequestAPI = async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/employee/create/`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${getAuthToken()}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    });
    
    if (!response.ok) {
        const errorData = await response.json();
        const error = new Error(errorData.error || 'Failed to create loan request');
        error.response = { status: response.status, data: errorData };
        throw error;
    }
    return response;
};

/**
 * 4.6 Update Employee Loan Request
 * Endpoint: PUT /loan/employee/<pk>/update/
 * Can only update if status is PENDING and no approvals have been made
 * @param {number} pk - Loan ID
 * @param {Object} data - Updated loan data (partial update supported)
 * @returns {Promise<Response>} API response with updated loan
 */
export const updateEmployeeLoanRequestAPI = async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/employee/${pk}/update/`, {
        method: 'PUT',
        headers: {
            'Authorization': `Bearer ${getAuthToken()}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    });
    
    if (!response.ok) {
        const errorData = await response.json();
        const error = new Error(errorData.error || 'Failed to update loan request');
        error.response = { status: response.status, data: errorData };
        throw error;
    }
    return response;
};

/**
 * 4.7 Delete Employee Loan Request
 * Endpoint: DELETE /loan/employee/<pk>/delete/
 * Can only delete if status is PENDING and no approvals have been made
 * @param {number} pk - Loan ID
 * @returns {Promise<Response>} API response (204 No Content on success)
 */
export const deleteEmployeeLoanRequestAPI = async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/employee/${pk}/delete/`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Bearer ${getAuthToken()}`,
            'Content-Type': 'application/json',
        }
    });
    
    if (!response.ok) {
        const errorData = await response.json();
        const error = new Error(errorData.error || 'Failed to delete loan request');
        error.response = { status: response.status, data: errorData };
        throw error;
    }
    return response;
};

// ==================== ADDITIONAL UTILITY FUNCTIONS ====================

/**
 * Fetch Loan Types
 * This might be included in utils endpoint or separate endpoint
 * @returns {Promise<Response>} API response with loan types
 */
export const fetchLoanTypesAPI = async () => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan-type/fetch-all/`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${getAuthToken()}`,
            'Content-Type': 'application/json',
        }
    });
    
    if (!response.ok) {
        throw new Error('Failed to fetch loan types');
    }
    return response;
};

/**
 * Check Employee Loan Eligibility
 * This endpoint might exist to check if employee can apply for specific loan types
 * @param {number} loanTypeId - Loan type ID to check eligibility
 * @returns {Promise<Response>} API response with eligibility data
 */
export const checkLoanEligibilityAPI = async (loanTypeId) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/employee/check-eligibility/?loan_type=${loanTypeId}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${getAuthToken()}`,
            'Content-Type': 'application/json',
        }
    });
    
    if (!response.ok) {
        throw new Error('Failed to check loan eligibility');
    }
    return response;
};

/**
 * Fetch Employee Loan Details Table
 * Custom endpoint for detailed loan breakdown by employee
 * Note: This endpoint is not in the official API doc, verify if it exists
 * @returns {Promise<Response>} API response with loan details table
 */
export const fetchEmployeeLoanDetailsTableAPI = async () => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/employee/loan-details-table/`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${getAuthToken()}`,
            'Content-Type': 'application/json',
        }
    });
    
    if (!response.ok) {
        throw new Error('Failed to fetch loan details table');
    }
    return response;
};