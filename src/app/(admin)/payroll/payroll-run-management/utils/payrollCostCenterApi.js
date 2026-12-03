import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { http } from '@/utils/httpClient';

const BASE = `${ERP_BASE_URL}/api/accounting`;

/**
 * Employee cost centre assignment (ERP `payroll_accounting`).
 *
 * NOTE: read endpoints take `company_reference_id` (the HRM company id).
 */
export const payrollCostCenterApi = {
  /** Employees needing a cost centre, plus the cost centres available to assign. */
  getUnassigned: (companyReferenceId) =>
    http.get(`${BASE}/payroll-employee-cost-center/unassigned-employees/`, {
      params: { company_reference_id: companyReferenceId },
    }),

  /** Existing assignments, for the management screen. */
  getAssignments: (companyReferenceId) =>
    http.get(`${BASE}/payroll-employee-cost-center/fetch-assignments/`, {
      params: { company_reference_id: companyReferenceId },
    }),

  /** Assign many employees at once (all-or-nothing). */
  bulkAssign: (companyId, assignments) =>
    http.post(`${BASE}/payroll-employee-cost-center/bulk-assign/`, {
      company: companyId,
      assignments,
    }),

  /** Assign a single employee. */
  assign: (payload) => http.post(`${BASE}/payroll-employee-cost-center/assign/`, payload),

  /** Change where an employee is charged. */
  updateAssignment: (id, payload) =>
    http.put(`${BASE}/payroll-employee-cost-center/${id}/update-assignment/`, payload),

  /** Drop the assignment; the employee falls back to location resolution. */
  deactivateAssignment: (id) =>
    http.post(`${BASE}/payroll-employee-cost-center/${id}/deactivate-assignment/`),

  /** Payroll accounting readiness for a company. */
  getConfigStatus: (companyId) =>
    http.get(`${BASE}/payroll-accounting-config/config-status/`, {
      params: { company_id: companyId },
    }),
};

/** Fallback wording only — prefer backend-owned `reason_label` / `reason_display`. */
export const ASSIGNMENT_REASON_LABELS = {
  NO_COST_CENTER: 'Location has no cost centre',
  LOCATION_NOT_SYNCED: 'Location not synced to ERP',
  NO_LOCATION: 'No payroll location set',
  MANUAL_OVERRIDE: 'Manually overridden',
};

export default payrollCostCenterApi;
