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

export const bonusTypesApi = {
    /**
     * Fetch utility datasets for companies and calculation types.
     * GET /api/service_payroll/bonus-types/utils/?static=true
     */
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
            `${API_BASE_URL}/api/service_payroll/bonus-types/utils/${queryString}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch paginated bonus types list.
     * GET /api/service_payroll/bonus-types/fetch-all/?company_id=...
     * Supported filters: is_taxable, is_recurring, calculation_type, search, is_active
     */
    get: async ({
        companyId,
        company_id,
        filters = {},
        page = 1,
        pageSize = 20,
        page_size,
        search,
        calculation_type,
        is_taxable,
        is_recurring,
        is_active,
        ...rest
    } = {}) => {
        const queryParams = new URLSearchParams();
        const resolvedCompanyId = companyId || company_id || filters?.company_id || filters?.company;
        if (resolvedCompanyId) queryParams.append('company_id', resolvedCompanyId);

        const resolvedSearch = search !== undefined ? search : filters?.search;
        if (resolvedSearch && String(resolvedSearch).trim()) {
            queryParams.append('search', String(resolvedSearch).trim());
        }

        const resolvedCalcType = calculation_type || filters?.calculation_type;
        if (resolvedCalcType) queryParams.append('calculation_type', resolvedCalcType);

        const resolvedTaxable = is_taxable !== undefined ? is_taxable : filters?.is_taxable;
        if (resolvedTaxable !== undefined && resolvedTaxable !== null && resolvedTaxable !== '') {
            queryParams.append('is_taxable', resolvedTaxable);
        }

        const resolvedRecurring = is_recurring !== undefined ? is_recurring : filters?.is_recurring;
        if (resolvedRecurring !== undefined && resolvedRecurring !== null && resolvedRecurring !== '') {
            queryParams.append('is_recurring', resolvedRecurring);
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
        delete extra.calculation_type;
        delete extra.is_taxable;
        delete extra.is_recurring;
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
            `${API_BASE_URL}/api/service_payroll/bonus-types/fetch-all/${queryString ? '?' + queryString : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch single bonus type details by PK.
     * GET /api/service_payroll/bonus-types/{pk}/details/
     */
    getById: async (id) => {
        let response = await fetch(
            `${API_BASE_URL}/api/service_payroll/bonus-types/${id}/details/`,
            { headers: getHeaders() }
        );

        if (response.status === 404) {
            response = await fetch(
                `${API_BASE_URL}/api/service_payroll/bonus-types/${id}/`,
                { headers: getHeaders() }
            );
        }

        return handleApiError(response);
    },

    /**
     * Create a new bonus type.
     * POST /api/service_payroll/bonus-types/create/
     */
    create: async (data) => {
        const calcType = data.calculation_type || 'FIXED';
        const payload = {
            company: Number(data.company || data.company_id),
            bonus_name: data.bonus_name?.trim(),
            calculation_type: calcType,
            default_amount:
                calcType === 'FIXED'
                    ? data.default_amount ? String(data.default_amount).trim() : '0.00'
                    : calcType === 'PERFORMANCE' && data.default_amount
                    ? String(data.default_amount).trim()
                    : null,
            percentage:
                calcType === 'PERCENTAGE'
                    ? data.percentage !== null && data.percentage !== undefined && data.percentage !== ''
                        ? String(data.percentage).trim()
                        : null
                    : calcType === 'PERFORMANCE' && data.percentage
                    ? String(data.percentage).trim()
                    : null,
            is_taxable: Boolean(data.is_taxable ?? true),
            is_recurring: Boolean(data.is_recurring ?? false),
            is_active: Boolean(data.is_active ?? true),
            description: data.description ? data.description.trim() : '',
        };

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/bonus-types/create/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Update an existing bonus type.
     * PUT /api/service_payroll/bonus-types/{pk}/update/
     */
    update: async (pk, data) => {
        const calcType = data.calculation_type || 'FIXED';
        const payload = {
            bonus_name: data.bonus_name?.trim(),
            calculation_type: calcType,
            default_amount:
                calcType === 'FIXED'
                    ? data.default_amount ? String(data.default_amount).trim() : '0.00'
                    : calcType === 'PERFORMANCE' && data.default_amount
                    ? String(data.default_amount).trim()
                    : null,
            percentage:
                calcType === 'PERCENTAGE'
                    ? data.percentage !== null && data.percentage !== undefined && data.percentage !== ''
                        ? String(data.percentage).trim()
                        : null
                    : calcType === 'PERFORMANCE' && data.percentage
                    ? String(data.percentage).trim()
                    : null,
            is_taxable: Boolean(data.is_taxable ?? true),
            is_recurring: Boolean(data.is_recurring ?? false),
            is_active: Boolean(data.is_active ?? true),
            description: data.description !== undefined ? data.description.trim() : '',
        };

        let response = await fetch(
            `${API_BASE_URL}/api/service_payroll/bonus-types/${pk}/update/`,
            {
                method: 'PUT',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );

        if (response.status === 405) {
            response = await fetch(
                `${API_BASE_URL}/api/service_payroll/bonus-types/${pk}/update/`,
                {
                    method: 'PATCH',
                    headers: getHeaders(),
                    body: JSON.stringify(payload),
                }
            );
        }

        return handleApiError(response);
    },

    /**
     * Delete a bonus type.
     * DELETE /api/service_payroll/bonus-types/{pk}/delete/
     */
    delete: async (pk) => {
        let response = await fetch(
            `${API_BASE_URL}/api/service_payroll/bonus-types/${pk}/delete/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );

        if (response.status === 405) {
            response = await fetch(
                `${API_BASE_URL}/api/service_payroll/bonus-types/${pk}/delete/`,
                {
                    method: 'POST',
                    headers: getHeaders(),
                }
            );
        }

        return handleApiError(response);
    },

    /**
     * Fetch audit log history for a single bonus type record or entire model.
     * GET /api/service_payroll/bonus-types/{pk}/history/
     * GET /api/service_payroll/bonus-types/model-history/
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/service_payroll/bonus-types/${id}/history/`
            : `${API_BASE_URL}/api/service_payroll/bonus-types/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Fetch model-level audit history.
     * GET /api/service_payroll/bonus-types/model-history/
     */
    getModelHistory: async () => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/bonus-types/model-history/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};

export default bonusTypesApi;
