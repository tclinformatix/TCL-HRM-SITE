import BaseURL from '@/components/utils/BaseURL';
import { createCrudApi } from '@/core';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';
import { http } from '@/utils/httpClient';
import { PAYROLL_GROUP_CONFIG } from '../config/module.config';
import { toPayload } from '../schemas/payrollGroupSchema';

export { toPayload };

const ROOT = PAYROLL_GROUP_CONFIG.apiBasePath;

/**
 * Error thrown when an employee picked for a group is already in another group (HTTP 409).
 * `conflicts` is `[{ id, employee_id, name, group_id, group }]` — the modal lists them and
 * asks before resending with `move_existing`.
 */
export class GroupConflictError extends Error {
  constructor(message, conflicts) {
    super(message);
    this.name = 'GroupConflictError';
    this.conflicts = conflicts || [];
  }
}

const writeWithConflictHandling = async (path, method, body) => {
  const response = await authenticatedFetch(`${BaseURL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (response.status === 409) {
    const data = await response.json().catch(() => ({}));
    throw new GroupConflictError(
      data.error || 'Some employees are in another group.',
      data.conflicts
    );
  }
  return handleApiError(response);
};

export const payrollGroupApi = createCrudApi(ROOT, {
  listPath: '/fetch-all/',
  detailPath: '/',
  defaultPageSize: 20,
  custom: ({ base }) => ({
    /** Active groups with their member pks, for the payroll screens' group filter. */
    options: (companyId) =>
      http.get(`${base}/options/`, { params: { company_id: companyId } }),

    employees: (companyId) =>
      http.get(`${base}/employees/`, { params: { company_id: companyId } }),

    create: (form) => writeWithConflictHandling(`${base}/create/`, 'POST', toPayload(form)),

    update: (id, form) => {
      const { company: _company, ...payload } = toPayload(form);
      return writeWithConflictHandling(`${base}/${id}/update/`, 'PATCH', payload);
    },
  }),
});

export default payrollGroupApi;
