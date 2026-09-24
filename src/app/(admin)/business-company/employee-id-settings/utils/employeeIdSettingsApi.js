import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = BaseURL;

const getJsonHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

const handleApiError = async (response) => {
    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
        const message = error.error || error.detail || 'API request failed';
        const nonFieldMatch = String(message).match(/non_field_errors.*?string='([^']+)'/);
        const err = new Error(
            nonFieldMatch
                ? nonFieldMatch[1]
                : typeof message === 'object'
                ? JSON.stringify(message)
                : message
        );
        err.status = response.status;
        err.body = error;
        throw err;
    }

    if (response.status === 204 || response.headers.get('content-length') === '0') {
        return null;
    }

    return response.json();
};

export const ID_FORMAT_CHOICES = [
    { value: '{company_prefix}{location_prefix}{department_prefix}{id_number}', label: 'All Prefixes + Number' },
    { value: '{company_prefix}{location_prefix}{id_number}', label: 'Company + Location + Number' },
    { value: '{company_prefix}{department_prefix}{id_number}', label: 'Company + Department + Number' },
    { value: '{company_prefix}{id_number}', label: 'Company + Number' },
    { value: '{location_prefix}{department_prefix}{id_number}', label: 'Location + Department + Number' },
    { value: '{location_prefix}{id_number}', label: 'Location + Number' },
    { value: '{department_prefix}{id_number}', label: 'Department + Number' },
    { value: '{id_number}', label: 'Number Only' },
    { value: '{company_prefix}-{location_prefix}-{department_prefix}-{id_number}', label: 'All Prefixes with Hyphens' },
    { value: '{company_prefix}-{location_prefix}-{id_number}', label: 'Company-Location-Number' },
    { value: '{company_prefix}-{department_prefix}-{id_number}', label: 'Company-Department-Number' },
    { value: '{company_prefix}-{id_number}', label: 'Company-Number' },
];

export const PADDING_CHOICES = [
    { value: '0', label: 'Zero Padding (001, 002, 003)' },
    { value: 'none', label: 'No Padding (1, 2, 3)' },
];

export const CASE_FORMAT_CHOICES = [
    { value: 'upper', label: 'UPPERCASE' },
    { value: 'lower', label: 'lowercase' },
    { value: 'title', label: 'Title Case' },
    { value: 'original', label: 'Original Case' },
];

/**
 * Extracts and standardizes Location & Department options from utils response
 */
export const extractUtilsDropdownOptions = (res = {}) => {
    const rawLocations = Array.isArray(res?.locations)
        ? res.locations
        : (res?.locations?.results || res?.data?.locations?.results || res?.data?.locations || []);

    const rawDepartments = Array.isArray(res?.departments)
        ? res.departments
        : (res?.departments?.results || res?.data?.departments?.results || res?.data?.departments || []);

    const locations = rawLocations.map((l) => ({
        value: String(l.id),
        label: `${l.name || l.location_name || ''} ${l.location_id_prefix || l.location_code ? `[${l.location_id_prefix || l.location_code}]` : ''}`.trim(),
        name: l.name || l.location_name || '',
        prefix: l.location_id_prefix || l.location_code || '',
    }));

    const departments = rawDepartments.map((d) => ({
        value: String(d.id),
        label: `${d.name || d.department_name || ''} ${d.department_id_prefix || d.department_code ? `[${d.department_id_prefix || d.department_code}]` : ''}`.trim(),
        name: d.name || d.department_name || '',
        prefix: d.department_id_prefix || d.department_code || '',
    }));

    return { locations, departments };
};

/**
 * Client-side Live Preview Generator Helper
 */
export const simulateEmployeeIdPreview = (formData = {}, sampleData = {}) => {
    const {
        use_company_prefix = true,
        use_location_prefix = true,
        use_department_prefix = false,
        id_format = '{company_prefix}{location_prefix}{id_number}',
        id_length = 4,
        padding_type = '0',
        starting_number = 1,
        case_format = 'upper',
    } = formData;

    const companyPrefix = use_company_prefix ? (sampleData.companyPrefix || 'CMP') : '';
    const locationPrefix = use_location_prefix ? (sampleData.locationPrefix || 'LOC') : '';
    const departmentPrefix = use_department_prefix ? (sampleData.departmentPrefix || 'DEP') : '';

    const formatCase = (str) => {
        if (!str) return '';
        if (case_format === 'lower') return str.toLowerCase();
        if (case_format === 'title') return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
        if (case_format === 'original') return str;
        return str.toUpperCase();
    };

    const cP = formatCase(companyPrefix);
    const lP = formatCase(locationPrefix);
    const dP = formatCase(departmentPrefix);

    const num = Number(starting_number) || 1;
    const len = Math.max(1, Math.min(10, Number(id_length) || 4));
    const numStr = padding_type === '0' ? String(num).padStart(len, '0') : String(num);

    let template = id_format || '{company_prefix}{location_prefix}{id_number}';
    return template
        .replace(/{company_prefix}/g, cP)
        .replace(/{location_prefix}/g, lP)
        .replace(/{department_prefix}/g, dP)
        .replace(/{id_number}/g, numStr);
};

export const employeeIdSettingsApi = {
    /**
     * Loads static choices and dynamic metadata dropdowns
     */
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        if (typeof params === 'object' && params !== null) {
            Object.entries(params).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== '') {
                    queryParams.append(key, val);
                }
            });
        }
        const queryString = queryParams.toString();
        const url = `${API_BASE_URL}/api/business_company/company-employee-id-settings/utils/${queryString ? `?${queryString}` : ''}`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Fetch paginated list of employee ID settings
     */
    get: async (compIdOrParams, page = 1, pageSize = 20, search = '', filters = {}) => {
        const queryParams = new URLSearchParams();

        if (typeof compIdOrParams === 'object' && compIdOrParams !== null) {
            const {
                companyId,
                company_id,
                company,
                page: p,
                pageSize: ps,
                page_size,
                search: s,
                filters: f = {},
                ...rest
            } = compIdOrParams;

            const cid = companyId || company_id || company;
            if (cid && cid !== 'global') {
                queryParams.append('company_id', cid);
            }
            if (p || page) queryParams.append('page', p || page);
            if (ps || page_size || pageSize) queryParams.append('page_size', ps || page_size || pageSize);
            if (s || search) queryParams.append('search', s || search);

            const allFilters = { ...rest, ...(typeof f === 'object' ? f : {}) };
            Object.entries(allFilters).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== '' && key !== 'companyId' && key !== 'company_id' && key !== 'company') {
                    queryParams.append(key, val);
                }
            });
        } else {
            if (compIdOrParams && compIdOrParams !== 'global') {
                queryParams.append('company_id', compIdOrParams);
            }
            if (page) queryParams.append('page', page);
            if (pageSize) queryParams.append('page_size', pageSize);
            if (search) queryParams.append('search', search);
            Object.entries(filters || {}).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== '' && key !== 'companyId' && key !== 'company_id' && key !== 'company') {
                    queryParams.append(key, val);
                }
            });
        }

        const queryString = queryParams.toString();
        const url = `${API_BASE_URL}/api/business_company/company-employee-id-settings/fetch-all/${queryString ? `?${queryString}` : ''}`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Retrieve single Employee ID Setting by ID
     */
    getById: async (id) => {
        const url = `${API_BASE_URL}/api/business_company/company-employee-id-settings/${id}/details/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Create Employee ID Setting
     */
    create: async (data) => {
        const url = `${API_BASE_URL}/api/business_company/company-employee-id-settings/create/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getJsonHeaders(),
            body: JSON.stringify(data),
        });
        return await handleApiError(response);
    },

    /**
     * Update Employee ID Setting
     */
    update: async (id, data) => {
        const url = `${API_BASE_URL}/api/business_company/company-employee-id-settings/${id}/update/`;
        const response = await fetch(url, {
            method: 'PATCH',
            headers: getJsonHeaders(),
            body: JSON.stringify(data),
        });
        return await handleApiError(response);
    },

    /**
     * Delete Employee ID Setting
     */
    delete: async (id) => {
        const url = `${API_BASE_URL}/api/business_company/company-employee-id-settings/${id}/delete/`;
        const response = await fetch(url, {
            method: 'DELETE',
            headers: getJsonHeaders(),
        });
        return await handleApiError(response);
    },

    /**
     * Preview Employee ID without saving
     */
    preview: async (payload) => {
        const url = `${API_BASE_URL}/api/business_company/company-employee-id-settings/preview/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getJsonHeaders(),
            body: JSON.stringify(payload),
        });
        return await handleApiError(response);
    },

    /**
     * Generate sequential Employee ID
     */
    generate: async (payload) => {
        const url = `${API_BASE_URL}/api/business_company/company-employee-id-settings/generate-employee-id/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getJsonHeaders(),
            body: JSON.stringify(payload),
        });
        return await handleApiError(response);
    },

    /**
     * Analyze existing Employee IDs for a setting
     */
    analyze: async (id) => {
        const url = `${API_BASE_URL}/api/business_company/company-employee-id-settings/${id}/analyze-existing-ids/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Analyze specific location/department combination
     */
    analyzeSpecific: async (payload) => {
        const url = `${API_BASE_URL}/api/business_company/company-employee-id-settings/analyze-specific-combination/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getJsonHeaders(),
            body: JSON.stringify(payload),
        });
        return await handleApiError(response);
    },

    /**
     * Validate settings configuration against active branches
     */
    validate: async (id) => {
        const url = `${API_BASE_URL}/api/business_company/company-employee-id-settings/${id}/validate-settings/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getJsonHeaders(),
        });
        return await handleApiError(response);
    },

    /**
     * Synchronize sequence numbers with existing database profiles
     */
    syncWithData: async (id) => {
        const url = `${API_BASE_URL}/api/business_company/company-employee-id-settings/${id}/sync-with-existing-data/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getJsonHeaders(),
        });
        return await handleApiError(response);
    },

    /**
     * Overall system and company usage statistics
     */
    getUsageStatistics: async () => {
        const url = `${API_BASE_URL}/api/business_company/company-employee-id-settings/usage-statistics/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Validate if an Employee ID string matches company format rules
     */
    validateEmployeeId: async (payload) => {
        const url = `${API_BASE_URL}/api/business_company/company-employee-id-settings/validate-employee-id/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getJsonHeaders(),
            body: JSON.stringify(payload),
        });
        return await handleApiError(response);
    },

    /**
     * Record audit history
     */
    getHistory: async (id) => {
        const url = `${API_BASE_URL}/api/business_company/company-employee-id-settings/${id}/history/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Model-wide audit history
     */
    getModelHistory: async () => {
        const url = `${API_BASE_URL}/api/business_company/company-employee-id-settings/model-history/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },
};

export default employeeIdSettingsApi;
