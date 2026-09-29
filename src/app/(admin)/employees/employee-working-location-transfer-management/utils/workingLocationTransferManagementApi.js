import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';

const API_BASE_URL = BaseURL;

const getHeaders = (isFormData = false) => {
    const token = secureTokenManager.getToken('access_token');
    const headers = {
        Authorization: `Bearer ${token}`,
    };
    if (!isFormData) {
        headers['Content-Type'] = 'application/json';
    }
    return headers;
};

export const workingLocationTransferManagementApi = {
    /**
     * Fetch utility metadata such as companies, statuses, employees, and locations.
     * Examples:
     * - getUtils({ static: 'true' }) -> { companies: [...], status: {...} }
     * - getUtils({ employee: 'true', company_id: 1, employees_page: 1 }) -> { employees: { count, next, results } }
     * - getUtils({ location: 'true', company_id: 1, locations_page: 1 }) -> { locations: { count, next, results } }
     */
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey =
                    key === 'companyId' || key === 'company'
                        ? 'company_id'
                        : key === 'employeesPage'
                        ? 'employees_page'
                        : key === 'locationsPage'
                        ? 'locations_page'
                        : key;
                queryParams.append(apiKey, String(val));
            }
        });

        const queryString = queryParams.toString();
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-management/utils/${queryString ? '?' + queryString : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch paginated list of employee working location transfer management records.
     */
    get: async ({
        companyId,
        company_id,
        status,
        employee_id,
        current_location,
        transferred_location,
        search,
        page = 1,
        pageSize = 20,
        page_size,
        ...rest
    } = {}) => {
        const queryParams = new URLSearchParams();
        const resolvedCompanyId = companyId || company_id;
        if (resolvedCompanyId) queryParams.append('company_id', String(resolvedCompanyId));
        if (status) queryParams.append('status', status);
        if (employee_id) queryParams.append('employee_id', String(employee_id));
        if (current_location) queryParams.append('current_location', String(current_location));
        if (transferred_location) queryParams.append('transferred_location', String(transferred_location));
        if (search) queryParams.append('search', search);
        if (page) queryParams.append('page', String(page));
        const resolvedPageSize = pageSize || page_size;
        if (resolvedPageSize) queryParams.append('page_size', String(resolvedPageSize));

        Object.entries(rest).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== '') {
                queryParams.append(k, String(v));
            }
        });

        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-management/fetch/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch single request details by ID.
     */
    getById: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-management/${id}/details/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Create a new working location transfer request on behalf of an employee.
     * Payload: { employee: "AL001", transferred_location: 12, reason: "...", transfer_date: "2026-10-15" }
     */
    create: async (payload) => {
        const isFormData = payload instanceof FormData;
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-management/create/`,
            {
                method: 'POST',
                headers: getHeaders(isFormData),
                body: isFormData ? payload : JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Update an existing working location transfer record.
     * Payload: { transferred_location: 12, reason: "...", transfer_date: "2026-10-15" }
     */
    update: async (id, payload) => {
        const isFormData = payload instanceof FormData;
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-management/${id}/update/`,
            {
                method: 'PATCH',
                headers: getHeaders(isFormData),
                body: isFormData ? payload : JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Cancel a working location transfer record.
     */
    cancel: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-management/${id}/cancel/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Submit a working location transfer record for signatory workflow approval.
     */
    submit: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-management/${id}/submit/`,
            {
                method: 'POST',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Delete a working location transfer record.
     */
    delete: async (id) => {
        let response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-management/${id}/delete/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        if (response.status === 404 || response.status === 405) {
            response = await fetch(
                `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-management/${id}/`,
                {
                    method: 'DELETE',
                    headers: getHeaders(),
                }
            );
        }
        return handleApiError(response);
    },

    /**
     * Helper to fetch single page of employees for a specific company.
     */
    getEmployees: async (companyId, page = 1) => {
        const queryParams = new URLSearchParams();
        queryParams.append('employee', 'true');
        if (companyId) queryParams.append('company_id', String(companyId));
        if (page) queryParams.append('employees_page', String(page));

        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-management/utils/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Helper to fetch paginated employees list.
     */
    getAllEmployees: async (companyId, maxPages = 20) => {
        try {
            let allEmployees = [];
            let currentPage = 1;
            let hasMore = true;

            while (hasMore && currentPage <= maxPages) {
                const res = await workingLocationTransferManagementApi.getEmployees(companyId, currentPage);
                const empData = res?.employees;
                const items = empData?.results || (Array.isArray(empData) ? empData : []);
                allEmployees = [...allEmployees, ...items];
                if (empData?.next && items.length > 0) {
                    currentPage += 1;
                } else {
                    hasMore = false;
                }
            }
            return allEmployees;
        } catch (err) {
            console.error('[workingLocationTransferManagementApi] Failed to fetch employees:', err);
            return [];
        }
    },

    /**
     * Helper to fetch single page of locations for a specific company.
     */
    getLocations: async (companyId, page = 1) => {
        const queryParams = new URLSearchParams();
        queryParams.append('location', 'true');
        if (companyId) queryParams.append('company_id', String(companyId));
        if (page) queryParams.append('locations_page', String(page));

        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-management/utils/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Helper to fetch all paginated locations for a specific company.
     */
    getAllLocations: async (companyId) => {
        try {
            let allLocations = [];
            let currentPage = 1;
            let hasMore = true;

            while (hasMore && currentPage <= 10) {
                const res = await workingLocationTransferManagementApi.getLocations(companyId, currentPage);
                const locData = res?.locations;
                const items = locData?.results || (Array.isArray(locData) ? locData : []);
                allLocations = [...allLocations, ...items];
                if (locData?.next && items.length > 0) {
                    currentPage += 1;
                } else {
                    hasMore = false;
                }
            }
            return allLocations;
        } catch (err) {
            console.error('[workingLocationTransferManagementApi] Failed to fetch all locations:', err);
            return [];
        }
    },

    /**
     * Record audit history.
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-management/${id}/history/`
            : `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-management/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Model audit history.
     */
    getModelHistory: async () => {
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-management/model-history/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};

export default workingLocationTransferManagementApi;
