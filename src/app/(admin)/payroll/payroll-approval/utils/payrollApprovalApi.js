import { http } from '@/core';

const BASE = '/api/service_payroll/payroll-approval';
const RUNS_BASE = '/api/service_payroll/payroll-runs';

const asList = (data) => (Array.isArray(data) ? data : data?.results || []);

export const APPROVAL_STATUS_OPTIONS = [
  { value: 'Pending', label: 'Pending' },
  { value: 'Approved', label: 'Approved' },
  { value: 'Rejected', label: 'Rejected' },
  { value: 'Bypassed', label: 'Bypassed' },
];

export const STATUS_SORT_ORDER = {
  Pending: 0,
  Approved: 1,
  Rejected: 2,
  Bypassed: 3,
};

export function getApprovalStatusVariant(status) {
  const map = {
    pending: 'warning',
    approved: 'success',
    rejected: 'danger',
    bypassed: 'info',
  };
  return map[String(status || '').toLowerCase()] || 'secondary';
}

export function calculateCanOverride(approval) {
  if (!approval?.signatory_layer_number || !approval?.highest_layer_number) {
    return false;
  }
  return approval.signatory_layer_number === approval.highest_layer_number;
}

export function isOverrideTransition(action, approval) {
  if (!approval?.can_override) return false;
  return (
    (action === 'approve' && approval.status === 'Rejected') ||
    (action === 'reject' && approval.status === 'Approved')
  );
}

export function formatLatestComment(comments) {
  if (!comments || typeof comments !== 'object' || Object.keys(comments).length === 0) {
    return '—';
  }
  const timestamps = Object.keys(comments).sort().reverse();
  const latestTimestamp = timestamps[0];
  const latestComment = comments[latestTimestamp];
  if (timestamps.length === 1) {
    return `${latestComment} (${latestTimestamp})`;
  }
  return `${latestComment} (${latestTimestamp}) +${timestamps.length - 1} more`;
}

export function getAllCommentsFormatted(comments) {
  if (!comments || typeof comments !== 'object' || Object.keys(comments).length === 0) {
    return [];
  }
  return Object.keys(comments)
    .sort()
    .reverse()
    .map((timestamp) => ({
      timestamp,
      comment: comments[timestamp],
    }));
}

export const payrollApprovalApi = {
  getAll: async () => {
    const list = asList(await http.get(`${BASE}/fetch-all/`));
    return list.map((item) => ({
      ...item,
      can_override: calculateCanOverride(item),
    }));
  },

  getById: async (approvalId) => {
    const data = await http.get(`${BASE}/${approvalId}/fetch-approval/`);
    return data ? { ...data, can_override: calculateCanOverride(data) } : null;
  },

  getApprovalStatuses: async (payrollRunId) => {
    if (!payrollRunId) return [];
    return asList(
      await http.get(`${BASE}/fetch-all-approval-status/`, {
        params: { payroll_run_id: payrollRunId },
      })
    );
  },

  getPayrollRun: async (payrollRunId) => {
    if (!payrollRunId) return null;
    return http.get(`${RUNS_BASE}/${payrollRunId}/fetch-payroll-run/`);
  },

  approve: (approvalId, comment) =>
    http.post(`${BASE}/${approvalId}/approve/`, {
      comment: comment?.trim() || 'Approved',
    }),

  reject: (approvalId, comment) =>
    http.post(`${BASE}/${approvalId}/reject/`, {
      comment: comment?.trim() || '',
    }),
};

export default payrollApprovalApi;
