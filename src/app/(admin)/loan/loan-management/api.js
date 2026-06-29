import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = BaseURL;
const API_TOKEN = secureTokenManager.getToken('access_token');

/**
 * Fetch all loans with optional filters
 * @param {Object} filters - Filter parameters
 * @returns {Promise<Response>}
 */
export const fetchAllLoansAPI = async (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.company_id) params.append('company_id', filters.company_id); 
    if (filters.status && filters.status !== 'null') params.append('status', filters.status);
    if (filters.employee_id) params.append('employee_id', filters.employee_id);
    if (filters.start_date) params.append('start_date', filters.start_date);
    if (filters.end_date) params.append('end_date', filters.end_date);
    if (filters.page) params.append('page', filters.page);
    if (filters.search) params.append('search', filters.search);

    const url = `${API_BASE_URL}/api/service_payroll/loan/fetch/${params.toString() ? `?${params.toString()}` : ''}`;
    
    const response = await fetch(url, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_TOKEN}`,
        },
    });
    
    if (!response.ok) {
        throw new Error('Failed to fetch loans');
    }
    return response;
};

/**
 * Fetch single loan by ID
 * @param {number} pk - Loan ID
 * @returns {Promise<Response>}
 */
export const fetchSingleLoanAPI = async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/${pk}/fetch/`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_TOKEN}`,
        },
    });
    
    if (!response.ok) {
        throw new Error('Failed to fetch loan details');
    }
    return response;
};

/**
 * Create new loan
 * @param {Object} data - Loan data
 * @returns {Promise<Response>}
 */
export const createLoanAPI = async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/create/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_TOKEN}`,
        },
        body: JSON.stringify(data)
    });
    
    if (!response.ok) {
        throw new Error('Failed to create loan');
    }
    return response;
};

/**
 * Update loan
 * @param {number} pk - Loan ID
 * @param {Object} data - Updated loan data
 * @returns {Promise<Response>}
 */
export const updateLoanAPI = async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/${pk}/update/`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_TOKEN}`,
        },
        body: JSON.stringify(data)
    });
    
    if (!response.ok) {
        throw new Error('Failed to update loan');
    }
    return response;
};

/**
 * Delete loan
 * @param {number} pk - Loan ID
 * @returns {Promise<Response>}
 */
export const deleteLoanAPI = async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/${pk}/delete/`, {
        method: 'DELETE',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_TOKEN}`,
        },
    });
    
    if (!response.ok) {
        throw new Error('Failed to delete loan');
    }
    return response;
};

/**
 * Download bulk loan upload template
 * @returns {Promise<Response>}
 */
export const downloadBulkTemplateAPI = async () => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/download-template/`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
        },
    });
    
    if (!response.ok) {
        throw new Error('Failed to download template');
    }
    return response;
};

/**
 * Upload bulk loans from Excel
 * @param {File} file - Excel file
 * @returns {Promise<Response>}
 */
export const uploadBulkLoansAPI = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/upload-bulk-loans/`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
        },
        body: formData
    });
    
    if (!response.ok) {
        throw new Error('Failed to upload bulk loans');
    }
    return response;
};

/**
 * Export loans to PDF
 * @param {Object} filters - Export filters
 * @returns {Promise<Response>}
 */
export const exportLoansPDFAPI = async (filters) => {
    const params = new URLSearchParams();
    params.append('company_id', filters.company_id);
    if (filters.employee_id) params.append('employee_id', filters.employee_id);
    if (filters.status) params.append('status', filters.status);
    if (filters.start_date) params.append('start_date', filters.start_date);
    if (filters.end_date) params.append('end_date', filters.end_date);
    if (filters.loan_type_id) params.append('loan_type_id', filters.loan_type_id); 
    if (filters.location_id) params.append('location_id', filters.location_id);
    if (filters.loan_type_id) params.append('loan_type_id', filters.loan_type_id);

    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/export-pdf/?${params.toString()}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
        },
    });
    
    if (!response.ok) {
        throw new Error('Failed to export PDF');
    }
    return response;
};

/**
 * Export loans to Excel
 * @param {Object} filters - Export filters
 * @returns {Promise<Response>}
 */
export const exportLoansExcelAPI = async (filters) => {
    const params = new URLSearchParams();
    params.append('company_id', filters.company_id);
    if (filters.employee_id) params.append('employee_id', filters.employee_id);
    if (filters.status) params.append('status', filters.status);
    if (filters.start_date) params.append('start_date', filters.start_date);
    if (filters.end_date) params.append('end_date', filters.end_date);
    if (filters.location_id) params.append('location_id', filters.location_id);
    if (filters.loan_type_id) params.append('loan_type_id', filters.loan_type_id);

    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/export-excel/?${params.toString()}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
        },
    });
    
    if (!response.ok) {
        throw new Error('Failed to export Excel');
    }
    return response;
};

/**
 * Export employee loan period details
 * @param {Object} filters - Export filters
 * @returns {Promise<Response>}
 */
export const exportLoanPeriodsAPI = async (filters) => {
    const params = new URLSearchParams();
    params.append('company_id', filters.company_id);
    params.append('export_type', filters.export_type || 'PDF');
    if (filters.employee_id) params.append('employee_id', filters.employee_id);
    if (filters.status) params.append('status', filters.status);
    if (filters.location_id) params.append('location_id', filters.location_id);
    if (filters.pay_period_id) params.append('pay_period_id', filters.pay_period_id);

    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/export-employee-loan-periods/?${params.toString()}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
        },
    });
    
    if (!response.ok) {
        throw new Error('Failed to export loan periods');
    }
    return response;
};

/**
 * Fetch loan utilities (pay periods)
 * @returns {Promise<Response>}
 */
export const fetchLoanUtilsAPI = async () => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/employee/utils/`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_TOKEN}`,
        },
    });
    
    if (!response.ok) {
        throw new Error('Failed to fetch loan utils');
    }
    return response;
};

/**
 * Fetch loan types (from loan settings or separate endpoint)
 * @returns {Promise<Response>}
 */

export const fetchUtilsAPI = async () => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/utils/`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_TOKEN}`,
        },
    });
    
    if (!response.ok) {
        throw new Error('Failed to fetch utils');
    }
    return response;
}

export const fetchSingleLoanExportApi = async (loanId) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/${loanId}/export-signatory-details/`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_TOKEN}`,
        },
    });
    
    if (!response.ok) {
        throw new Error('Failed to fetch utils');
    }
    return response;
}

/**
 * Fetch loan periodic breakdown by loan ID
 * @param {number} loanId - Loan ID
 * @param {number|null} payPeriodId - Optional pay period ID
 * @returns {Promise<Response>}
 */
export const fetchLoanPeriodicBreakdownAPI = async (loanId, payPeriodId = null) => {
    const params = new URLSearchParams();
    if (payPeriodId) params.append('pay_period_id', payPeriodId);

    const response = await fetch(
        `${API_BASE_URL}/api/service_payroll/loan/${loanId}/get_loan_periodic_breakdown/${params.toString() ? `?${params.toString()}` : ''}`,
        {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        }
    );

    if (!response.ok) {
        throw new Error('Failed to fetch loan periodic breakdown');
    }
    return response;
};