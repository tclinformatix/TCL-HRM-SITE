import BaseURL, { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

const handleApiError = async (response) => {
    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
        throw new Error(error.error || error.detail || error.message || 'API request failed');
    }
    if (response.status === 204 || response.headers.get('content-length') === '0') return null;
    return response.json();
};

const COMPONENT_BASE = `${ERP_BASE_URL}/api/accounting/payroll-component-map`;

/**
 * Payroll component → GL account overrides.
 *
 * ERP-side, so `company` throughout is the ERP company uuid. `component_ref_id`
 * is the HRM type id, which is why the table survives someone renaming an
 * allowance in HRM.
 */
export const payrollComponentMapApi = {
    /** Existing mappings for a company, optionally narrowed to one kind. */
    getMappings: async (companyId, componentKind) => {
        const query = new URLSearchParams({ company_id: companyId });
        if (componentKind) query.append('component_kind', componentKind);
        const response = await fetch(`${COMPONENT_BASE}/fetch-mappings/?${query.toString()}`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Create or update many mappings at once.
     *
     * Preferred over one-at-a-time writes: the endpoint upserts on
     * (company, component_kind, component_ref_id) and rolls the whole call back
     * if any row fails, so a half-applied catalogue — some components on the
     * right account and the rest silently on the fallback — cannot happen.
     */
    bulkSet: async (companyId, mappings) => {
        const response = await fetch(`${COMPONENT_BASE}/bulk-set-mappings/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ company: companyId, mappings }),
        });
        return handleApiError(response);
    },

    /** Soft delete — the row stays for audit, but stops overriding. */
    deactivate: async (id) => {
        const response = await fetch(`${COMPONENT_BASE}/${id}/deactivate-mapping/`, {
            method: 'POST',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    getModelHistory: async () => {
        const response = await fetch(`${COMPONENT_BASE}/get-mapping-model-history/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },
};

/**
 * The HRM catalogue a component mapping points at.
 *
 * HRM-side, so this goes to BaseURL and takes the *HRM* company id — the
 * `reference_id` on the ERP company snapshot, not its uuid. Getting that wrong
 * returns an empty catalogue rather than an error, which is why the caller
 * resolves it from the selected company rather than reusing the ERP id.
 */
export const hrmComponentCatalogueApi = {
    getAllowanceTypes: async (hrmCompanyId) => {
        const response = await fetch(
            `${BaseURL}/api/service_payroll/allowance-types/fetch-by-company/?company_id=${hrmCompanyId}`,
            { headers: getHeaders() },
        );
        return handleApiError(response);
    },

    getDeductionTypes: async (hrmCompanyId) => {
        const response = await fetch(
            `${BaseURL}/api/service_payroll/deduction-types/fetch-by-company/?company_id=${hrmCompanyId}`,
            { headers: getHeaders() },
        );
        return handleApiError(response);
    },
};
