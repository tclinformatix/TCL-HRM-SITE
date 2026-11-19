import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';

const BASE = `${BaseURL}/api/service_payroll/calculator`;

const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: token ? `Bearer ${token}` : '',
        'Content-Type': 'application/json',
    };
};

const KEY_ALIASES = {
    companyId: 'company_id',
    company: 'company_id',
};

const toQueryString = (params = {}) => {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
        if (val === undefined || val === null || val === '') return;
        const apiKey = KEY_ALIASES[key] || key;
        if (!queryParams.has(apiKey)) queryParams.append(apiKey, val);
    });
    const qs = queryParams.toString();
    return qs ? `?${qs}` : '';
};

const post = async (path, body) => {
    const response = await fetch(`${BASE}/${path}`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(body),
    });
    return handleApiError(response);
};

export const loanCalculatorApi = {
    getUtils: async (params = {}) => {
        const response = await fetch(`${BASE}/utils/${toQueryString(params)}`, { headers: getHeaders() });
        return handleApiError(response);
    },

    calculateInstallment: (data) => post('calculate-installment/', data),

    generateSchedule: (data) => post('generate-schedule/', data),

    checkEligibility: (data) => post('check-eligibility/', data),

    earlySettlement: (loanId, data) => post(`${loanId}/early-settlement/`, data),
};

export default loanCalculatorApi;
