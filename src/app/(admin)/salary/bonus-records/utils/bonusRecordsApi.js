import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';
import { createBulkApi } from '@/components/bulk/bulkUploadApi';

const API_BASE_URL = BaseURL;

export const bonusRecordsBulkApi = createBulkApi('/api/service_payroll/bonus-records/bulk', BaseURL);

const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: token ? `Bearer ${token}` : '',
        'Content-Type': 'application/json',
    };
};

export const bonusRecordsApi = {
    /**
     * Fetch utility datasets for company, status choices, and cascading dropdowns
     * (employees, bonus types, pay periods).
     * GET /api/service_payroll/bonus-records/utils/
     */
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey =
                    key === 'companyId' || key === 'company'
                        ? 'company_id'
                        : key;
                queryParams.append(apiKey, String(val));
            }
        });

        const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/bonus-records/utils/${queryString}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch paginated bonus records list.
     * GET /api/service_payroll/bonus-records/fetch-all/?company_id=...
     * Supported filters: status, employee_id, bonus_type_id, pay_period_id, bonus_date_from, bonus_date_to, search
     */
    get: async ({
        companyId,
        company_id,
        filters = {},
        page = 1,
        pageSize = 20,
        page_size,
        search,
        status,
        employee_id,
        bonus_type_id,
        pay_period_id,
        bonus_date_from,
        bonus_date_to,
        ...rest
    } = {}) => {
        const queryParams = new URLSearchParams();
        const resolvedCompanyId = companyId || company_id || filters?.company_id || filters?.company;
        if (resolvedCompanyId) queryParams.append('company_id', resolvedCompanyId);

        const resolvedSearch = search !== undefined ? search : filters?.search;
        if (resolvedSearch && String(resolvedSearch).trim()) {
            queryParams.append('search', String(resolvedSearch).trim());
        }

        const resolvedStatus = status || filters?.status;
        if (resolvedStatus && resolvedStatus !== 'ALL') {
            queryParams.append('status', resolvedStatus);
        }

        const resolvedEmployeeId = employee_id || filters?.employee_id;
        if (resolvedEmployeeId) {
            queryParams.append('employee_id', resolvedEmployeeId);
        }

        const resolvedBonusTypeId = bonus_type_id || filters?.bonus_type_id;
        if (resolvedBonusTypeId) {
            queryParams.append('bonus_type_id', resolvedBonusTypeId);
        }

        const resolvedPayPeriodId = pay_period_id || filters?.pay_period_id;
        if (resolvedPayPeriodId) {
            queryParams.append('pay_period_id', resolvedPayPeriodId);
        }

        const resolvedDateFrom = bonus_date_from || filters?.bonus_date_from;
        if (resolvedDateFrom) {
            queryParams.append('bonus_date_from', resolvedDateFrom);
        }

        const resolvedDateTo = bonus_date_to || filters?.bonus_date_to;
        if (resolvedDateTo) {
            queryParams.append('bonus_date_to', resolvedDateTo);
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
        delete extra.status;
        delete extra.employee_id;
        delete extra.bonus_type_id;
        delete extra.pay_period_id;
        delete extra.bonus_date_from;
        delete extra.bonus_date_to;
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
            `${API_BASE_URL}/api/service_payroll/bonus-records/fetch-all/${queryString ? '?' + queryString : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch single bonus record details by PK.
     * GET /api/service_payroll/bonus-records/{pk}/details/
     */
    getById: async (id) => {
        let response = await fetch(
            `${API_BASE_URL}/api/service_payroll/bonus-records/${id}/details/`,
            { headers: getHeaders() }
        );

        if (response.status === 404) {
            response = await fetch(
                `${API_BASE_URL}/api/service_payroll/bonus-records/${id}/`,
                { headers: getHeaders() }
            );
        }

        return handleApiError(response);
    },

    /**
     * Create a new bonus record.
     * POST /api/service_payroll/bonus-records/create/
     */
    create: async (data) => {
        const payload = {
            employee: String(data.employee || '').trim(),
            bonus_type: Number(data.bonus_type),
            pay_period: Number(data.pay_period),
            bonus_amount: String(data.bonus_amount).trim(),
            bonus_date: data.bonus_date,
            remarks: data.remarks ? String(data.remarks).trim() : '',
        };

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/bonus-records/create/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Update an existing bonus record.
     * PUT /api/service_payroll/bonus-records/{pk}/update/
     */
    update: async (pk, data) => {
        const payload = {
            bonus_type: Number(data.bonus_type),
            pay_period: Number(data.pay_period),
            bonus_amount: String(data.bonus_amount).trim(),
            bonus_date: data.bonus_date,
            remarks: data.remarks !== undefined ? String(data.remarks).trim() : '',
        };

        let response = await fetch(
            `${API_BASE_URL}/api/service_payroll/bonus-records/${pk}/update/`,
            {
                method: 'PUT',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );

        if (response.status === 405) {
            response = await fetch(
                `${API_BASE_URL}/api/service_payroll/bonus-records/${pk}/update/`,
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
     * Delete a bonus record.
     * DELETE /api/service_payroll/bonus-records/{pk}/delete/
     */
    delete: async (pk) => {
        let response = await fetch(
            `${API_BASE_URL}/api/service_payroll/bonus-records/${pk}/delete/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );

        if (response.status === 405) {
            response = await fetch(
                `${API_BASE_URL}/api/service_payroll/bonus-records/${pk}/delete/`,
                {
                    method: 'POST',
                    headers: getHeaders(),
                }
            );
        }

        return handleApiError(response);
    },

    /**
     * Approve a bonus record.
     * POST /api/service_payroll/bonus-records/{pk}/approve/
     */
    approve: async (pk, remarks = '') => {
        const body = remarks ? JSON.stringify({ remarks }) : JSON.stringify({});
        let response = await fetch(
            `${API_BASE_URL}/api/service_payroll/bonus-records/${pk}/approve/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body,
            }
        );

        if (response.status === 405) {
            response = await fetch(
                `${API_BASE_URL}/api/service_payroll/bonus-records/${pk}/approve/`,
                {
                    method: 'PATCH',
                    headers: getHeaders(),
                    body,
                }
            );
        }

        return handleApiError(response);
    },

    /**
     * Reject a bonus record.
     * POST /api/service_payroll/bonus-records/{pk}/reject/
     */
    reject: async (pk, remarks = '') => {
        const body = JSON.stringify({ remarks: remarks ? String(remarks).trim() : '' });
        let response = await fetch(
            `${API_BASE_URL}/api/service_payroll/bonus-records/${pk}/reject/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body,
            }
        );

        if (response.status === 405) {
            response = await fetch(
                `${API_BASE_URL}/api/service_payroll/bonus-records/${pk}/reject/`,
                {
                    method: 'PATCH',
                    headers: getHeaders(),
                    body,
                }
            );
        }

        return handleApiError(response);
    },

    /**
     * Approve or reject many pending bonus records at once.
     * POST /api/service_payroll/bonus-records/bulk-action/
     * Returns { action, total, succeeded, failed, results: [{ bonus_record_id, success, message, ... }] }
     */
    bulkAction: async ({ action, bonus_record_ids, remarks = '' }) => {
        const payload = {
            action,
            bonus_record_ids: bonus_record_ids.map(Number),
            ...(remarks && remarks.trim() ? { remarks: remarks.trim() } : {}),
        };
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/bonus-records/bulk-action/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Mark a bonus record as paid.
     * POST /api/service_payroll/bonus-records/{pk}/mark-as-paid/
     */
    markAsPaid: async (pk) => {
        let response = await fetch(
            `${API_BASE_URL}/api/service_payroll/bonus-records/${pk}/mark-as-paid/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify({}),
            }
        );

        if (response.status === 405) {
            response = await fetch(
                `${API_BASE_URL}/api/service_payroll/bonus-records/${pk}/mark-as-paid/`,
                {
                    method: 'PATCH',
                    headers: getHeaders(),
                }
            );
        }

        return handleApiError(response);
    },

    /**
     * Fetch the calculated bonus amount and its breakdown (salary, bonus type rule)
     * for an employee and bonus type.
     * GET /api/service_payroll/bonus-records/calculate-amount/?employee_id=...&bonus_type_id=...
     */
    fetchBonusAmount: async (employeeId, bonusTypeId) => {
        if (!employeeId || !bonusTypeId) return null;
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/bonus-records/calculate-amount/?employee_id=${encodeURIComponent(employeeId)}&bonus_type_id=${encodeURIComponent(bonusTypeId)}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch audit log history for a single bonus record or entire model.
     * GET /api/service_payroll/bonus-records/{pk}/history/
     * GET /api/service_payroll/bonus-records/model-history/
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/service_payroll/bonus-records/${id}/history/`
            : `${API_BASE_URL}/api/service_payroll/bonus-records/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Fetch model-level audit history.
     * GET /api/service_payroll/bonus-records/model-history/
     */
    getModelHistory: async () => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/bonus-records/model-history/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};

export default bonusRecordsApi;
