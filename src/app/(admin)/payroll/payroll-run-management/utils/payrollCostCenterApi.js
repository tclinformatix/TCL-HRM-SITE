import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = ERP_BASE_URL;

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
        const err = new Error(error.error || error.detail || 'API request failed');
        err.status = response.status;
        throw err;
    }
    return response.json();
};

const BASE = `${API_BASE_URL}/api/accounting`;

/**
 * Employee cost centre assignment (ERP `payroll_accounting`).
 *
 * Every payroll journal line needs a cost centre, and ERP derives one from the employee's
 * payroll location — salary location, falling back to working location, the same rule HRM
 * uses to decide which run an employee belongs to. Where that yields nothing — no cost
 * centre at the location, the location not synced, or no location at all — the employee is
 * flagged here instead of being swept into a company-wide default, so somebody actually
 * decides where their salary is charged. An assignment made here is a fallback, used only
 * while that location has no active cost centre, and it stays editable afterwards.
 *
 * NOTE these endpoints take `company_reference_id` (the HRM company id this screen already
 * holds), not the ERP company uuid. The backend resolves and access-checks either spelling.
 */
export const payrollCostCenterApi = {
    /** Employees needing a cost centre, plus the cost centres available to assign. */
    getUnassigned: async (companyReferenceId) => {
        const res = await fetch(
            `${BASE}/payroll-employee-cost-center/unassigned-employees/?company_reference_id=${companyReferenceId}`,
            { headers: getHeaders() },
        );
        return handleApiError(res);
    },

    /** Existing assignments, for the management screen. */
    getAssignments: async (companyReferenceId) => {
        const res = await fetch(
            `${BASE}/payroll-employee-cost-center/fetch-assignments/?company_reference_id=${companyReferenceId}`,
            { headers: getHeaders() },
        );
        return handleApiError(res);
    },

    /**
     * Assign many employees at once — the normal path from the payroll-run prompt.
     * All-or-nothing: a partial save would leave some employees still blocking the run.
     *
     * @param {string} companyId ERP company uuid (writes are keyed on the real FK)
     * @param {Array<{employee: string, cost_center: string, assignment_reason?: string}>} assignments
     */
    bulkAssign: async (companyId, assignments) => {
        const res = await fetch(`${BASE}/payroll-employee-cost-center/bulk-assign/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ company: companyId, assignments }),
        });
        return handleApiError(res);
    },

    /** Assign a single employee. */
    assign: async (payload) => {
        const res = await fetch(`${BASE}/payroll-employee-cost-center/assign/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });
        return handleApiError(res);
    },

    /** Change where an employee is charged — after a transfer, for instance. */
    updateAssignment: async (id, payload) => {
        const res = await fetch(
            `${BASE}/payroll-employee-cost-center/${id}/update-assignment/`,
            { method: 'PUT', headers: getHeaders(), body: JSON.stringify(payload) },
        );
        return handleApiError(res);
    },

    /** Drop the assignment; the employee falls back to location resolution. */
    deactivateAssignment: async (id) => {
        const res = await fetch(
            `${BASE}/payroll-employee-cost-center/${id}/deactivate-assignment/`,
            { method: 'POST', headers: getHeaders() },
        );
        return handleApiError(res);
    },

    /**
     * Payroll accounting readiness for a company: missing GL accounts and outstanding
     * cost centre assignments. Used to warn before a run rather than at payment time.
     */
    getConfigStatus: async (companyId) => {
        const res = await fetch(
            `${BASE}/payroll-accounting-config/config-status/?company_id=${companyId}`,
            { headers: getHeaders() },
        );
        return handleApiError(res);
    },
};

/**
 * Fallback wording only.
 *
 * Each unassigned row carries its own `reason_label` (short) and `reason_display` (the full
 * sentence) from ERP, which owns these strings — render those. This map is a second copy and
 * it drifted once already, still reading "No working location set" long after the rule became
 * salary-then-working; it is kept only to cover a payload from an older backend.
 */
export const ASSIGNMENT_REASON_LABELS = {
    NO_COST_CENTER: 'Location has no cost centre',
    LOCATION_NOT_SYNCED: 'Location not synced to ERP',
    NO_LOCATION: 'No payroll location set',
    MANUAL_OVERRIDE: 'Manually overridden',
};
