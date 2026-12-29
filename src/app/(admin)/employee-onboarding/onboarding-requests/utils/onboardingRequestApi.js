import { createCrudApi } from '@/core';
import { ONBOARDING_REQUESTS_CONFIG } from '../config/module.config';

/** Shown after every save that now waits for the signatories. */
export const SENT_FOR_APPROVAL =
  'Sent for approval. The current information stays until it is approved.';

/** One approval creates or updates an employee, so a large selection goes in small calls. */
export const DECISION_BATCH_SIZE = 10;

export const onboardingRequestApi = createCrudApi(ONBOARDING_REQUESTS_CONFIG.apiBasePath, {
  listPath: '/fetch/',
  detailPath: '/details/',
  defaultPageSize: 20,
  paramKeyMap: { company: 'company_id' },
  custom: ({ base, http }) => ({
    pendingForEmployee: (employeeId) =>
      http.get(`${base}/pending-for-employee/`, { params: { employee_id: employeeId } }),
    resubmit: (id, formData) => http.patch(`${base}/${id}/resubmit/`, formData),
    resend: (id) => http.post(`${base}/${id}/resend/`),
    bulkDecide: (body) => http.post(`${base}/bulk-approve-reject/`, body),
  }),
});

const NO_ANSWER =
  'No answer from the server. Reload the list to see whether it was decided.';

/**
 * Decides the selected requests batch by batch. A batch that fails as a whole is
 * reported against its own rows and does not stop the next one.
 */
export async function decideInBatches({
  action,
  rows,
  comment,
  onProgress,
  batchSize = DECISION_BATCH_SIZE,
}) {
  const items = [];
  for (let start = 0; start < rows.length; start += batchSize) {
    const batch = rows.slice(start, start + batchSize);
    onProgress?.(start, rows.length);
    try {
      const response = await onboardingRequestApi.bulkDecide({
        action,
        request_ids: batch.map((row) => row.id),
        comments: comment,
      });
      items.push(...(response?.results || []));
    } catch (error) {
      items.push(
        ...batch.map((row) => ({
          request_id: row.id,
          employee_id: row.employee_code,
          employee_name: row.employee_name,
          request_type: row.request_type,
          success: false,
          message: error?.message || NO_ANSWER,
        }))
      );
    }
  }
  const succeededCount = items.filter((item) => item.success).length;
  return { items, succeededCount, failedCount: items.length - succeededCount };
}

export default onboardingRequestApi;
