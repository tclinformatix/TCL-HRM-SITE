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

export const salaryDeductionApi = {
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
            `${API_BASE_URL}/api/service_payroll/deduction-types/utils/${queryString}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    get: async ({
        companyId,
        company_id,
        filters = {},
        page = 1,
        pageSize = 20,
        page_size,
        search,
        category,
        calculation_type,
        is_mandatory,
        is_active,
        ...rest
    } = {}) => {
        const queryParams = new URLSearchParams();
        const resolvedCompanyId = companyId || company_id || filters?.company_id || filters?.company;
        if (resolvedCompanyId) queryParams.append('company_id', resolvedCompanyId);

        const resolvedSearch = search || filters?.search;
        if (resolvedSearch) queryParams.append('search', resolvedSearch);

        const resolvedCategory = category || filters?.category;
        if (resolvedCategory) queryParams.append('category', resolvedCategory);

        const resolvedCalcType = calculation_type || filters?.calculation_type;
        if (resolvedCalcType) queryParams.append('calculation_type', resolvedCalcType);

        const resolvedMandatory = is_mandatory !== undefined ? is_mandatory : filters?.is_mandatory;
        if (resolvedMandatory !== undefined && resolvedMandatory !== null && resolvedMandatory !== '') {
            queryParams.append('is_mandatory', resolvedMandatory);
        }

        const resolvedActive = is_active !== undefined ? is_active : filters?.is_active;
        if (resolvedActive !== undefined && resolvedActive !== null && resolvedActive !== '') {
            queryParams.append('is_active', resolvedActive);
        }

        if (page) queryParams.append('page', page);
        const resolvedPageSize = pageSize || page_size || filters?.page_size;
        if (resolvedPageSize) queryParams.append('page_size', resolvedPageSize);

        // Merge extra filter criteria safely
        const extra = { ...rest, ...filters };
        delete extra.company_id;
        delete extra.companyId;
        delete extra.company;
        delete extra.search;
        delete extra.category;
        delete extra.calculation_type;
        delete extra.is_mandatory;
        delete extra.is_active;
        delete extra.page;
        delete extra.page_size;
        delete extra.pageSize;

        Object.entries(extra).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== '') {
                queryParams.append(k, v);
            }
        });

        const queryString = queryParams.toString();
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/deduction-types/fetch-all/${queryString ? '?' + queryString : ''}`,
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
            `${API_BASE_URL}/api/service_payroll/deduction-types/${id}/details/${queryString}`,
            { headers: getHeaders() }
        );

        if (response.status === 404) {
            response = await fetch(
                `${API_BASE_URL}/api/service_payroll/deduction-types/${id}/${queryString}`,
                { headers: getHeaders() }
            );
        }

        if (response.status === 404) {
            const queryWithId = new URLSearchParams(queryParams);
            queryWithId.set('id', id);
            const fallbackRes = await fetch(
                `${API_BASE_URL}/api/service_payroll/deduction-types/fetch-all/?${queryWithId.toString()}`,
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
            company: Number(data.company || data.company_id),
            company_id: Number(data.company || data.company_id),
            deduction_name: data.deduction_name.trim(),
            category: data.category,
            calculation_type: data.calculation_type,
            default_amount: String(data.default_amount).trim(),
            max_deduction_amount:
                data.max_deduction_amount !== null &&
                data.max_deduction_amount !== undefined &&
                data.max_deduction_amount !== ''
                    ? String(data.max_deduction_amount).trim()
                    : null,
            is_mandatory: Boolean(data.is_mandatory),
            is_active: data.is_active !== undefined ? Boolean(data.is_active) : true,
            description: data.description ? data.description.trim() : '',
        };

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/deduction-types/create/`,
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
            deduction_name: data.deduction_name.trim(),
            category: data.category,
            calculation_type: data.calculation_type,
            default_amount: String(data.default_amount).trim(),
            max_deduction_amount:
                data.max_deduction_amount !== null &&
                data.max_deduction_amount !== undefined &&
                data.max_deduction_amount !== ''
                    ? String(data.max_deduction_amount).trim()
                    : null,
            is_mandatory: Boolean(data.is_mandatory),
            is_active: data.is_active !== undefined ? Boolean(data.is_active) : true,
            description: data.description !== undefined ? data.description.trim() : '',
        };

        let response = await fetch(
            `${API_BASE_URL}/api/service_payroll/deduction-types/${pk}/update/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );

        if (response.status === 405) {
            response = await fetch(
                `${API_BASE_URL}/api/service_payroll/deduction-types/${pk}/update/`,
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
            `${API_BASE_URL}/api/service_payroll/deduction-types/${pk}/delete/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );

        if (response.status === 405) {
            response = await fetch(
                `${API_BASE_URL}/api/service_payroll/deduction-types/${pk}/delete/`,
                {
                    method: 'POST',
                    headers: getHeaders(),
                }
            );
        }

        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/service_payroll/deduction-types/${id}/history/`
            : `${API_BASE_URL}/api/service_payroll/deduction-types/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getModelHistory: async () => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/deduction-types/model-history/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};

export default salaryDeductionApi;
