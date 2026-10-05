import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';

const API_BASE_URL = BaseURL;

const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: token ? `Bearer ${token}` : '',
        'Content-Type': 'application/json',
    };
};

export const salaryGradeApi = {
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey =
                    key === 'companyId' || key === 'company'
                        ? 'company_id'
                        : key;
                queryParams.append(apiKey, val);
            }
        });

        const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-grades/utils/${queryString}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    get: async ({
        companyId,
        company_id,
        min_salary,
        max_salary,
        is_active,
        search,
        page = 1,
        pageSize = 20,
        page_size,
        ...rest
    } = {}) => {
        const queryParams = new URLSearchParams();
        const resolvedCompanyId = companyId || company_id;
        if (resolvedCompanyId) queryParams.append('company_id', resolvedCompanyId);

        if (min_salary !== undefined && min_salary !== null && min_salary !== '') {
            queryParams.append('min_salary', min_salary);
        }
        if (max_salary !== undefined && max_salary !== null && max_salary !== '') {
            queryParams.append('max_salary', max_salary);
        }
        if (is_active !== undefined && is_active !== null && is_active !== '') {
            queryParams.append('is_active', is_active);
        }
        if (search) queryParams.append('search', search);
        if (page) queryParams.append('page', page);

        const resolvedPageSize = pageSize || page_size;
        if (resolvedPageSize) queryParams.append('page_size', resolvedPageSize);

        Object.entries(rest).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== '') {
                queryParams.append(k, v);
            }
        });

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-grades/fetch-all/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getById: async (id, params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey =
                    key === 'companyId' || key === 'company'
                        ? 'company_id'
                        : key;
                queryParams.append(apiKey, val);
            }
        });
        const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';

        // Try /details/ endpoint first
        let response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-grades/${id}/details/${queryString}`,
            { headers: getHeaders() }
        );

        if (response.status === 404) {
            // Try /{id}/ endpoint fallback
            response = await fetch(
                `${API_BASE_URL}/api/service_payroll/salary-grades/${id}/${queryString}`,
                { headers: getHeaders() }
            );
        }

        if (response.status === 404) {
            // Fallback to fetch-all filtered by id
            const queryWithId = new URLSearchParams(queryParams);
            queryWithId.set('id', id);
            const fallbackRes = await fetch(
                `${API_BASE_URL}/api/service_payroll/salary-grades/fetch-all/?${queryWithId.toString()}`,
                { headers: getHeaders() }
            );
            if (fallbackRes.ok) {
                const data = await fallbackRes.json();
                const item =
                    data?.results?.find((r) => String(r.id) === String(id)) ||
                    data?.results?.[0];
                if (item) return item;
            }
        }

        return handleApiError(response);
    },

    create: async (data) => {
        const payload = {
            company_id: Number(data.company_id || data.company),
            company: Number(data.company_id || data.company),
            grade_name: data.grade_name,
            min_salary: data.min_salary,
            max_salary: data.max_salary,
            description: data.description || '',
            is_active: data.is_active !== undefined ? Boolean(data.is_active) : true,
        };

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-grades/create/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    update: async (pk, data) => {
        const payload = {
            grade_name: data.grade_name,
            min_salary: data.min_salary,
            max_salary: data.max_salary,
            description: data.description !== undefined ? data.description : '',
            is_active: data.is_active !== undefined ? Boolean(data.is_active) : true,
        };

        let response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-grades/${pk}/update/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );

        if (response.status === 405) {
            response = await fetch(
                `${API_BASE_URL}/api/service_payroll/salary-grades/${pk}/update/`,
                {
                    method: 'PUT',
                    headers: getHeaders(),
                    body: JSON.stringify(payload),
                }
            );
        }

        return handleApiError(response);
    },

    delete: async (pk) => {
        let response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-grades/${pk}/delete/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );

        if (response.status === 405) {
            response = await fetch(
                `${API_BASE_URL}/api/service_payroll/salary-grades/${pk}/delete/`,
                {
                    method: 'POST',
                    headers: getHeaders(),
                }
            );
        }

        return handleApiError(response);
    },

    clone: async (pk, payload = {}) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-grades/${pk}/clone/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/service_payroll/salary-grades/${id}/history/`
            : `${API_BASE_URL}/api/service_payroll/salary-grades/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getModelHistory: async () => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-grades/model-history/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};

export default salaryGradeApi;
