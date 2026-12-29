import React from 'react';
import { StatusBadge } from '@/core';
import { RequestTypeBadge } from '../hooks/useOnboardingRequestTableConfig';
import { decideInBatches } from '../utils/onboardingRequestApi';

const employeeCell = (name, code) => (
  <>
    <div className="fw-semibold text-body fs-13">{name || '—'}</div>
    {code && <small className="text-muted fs-11 font-monospace">{code}</small>}
  </>
);

const PREVIEW_COLUMNS = [
  {
    key: 'employee',
    label: 'Employee',
    render: (row) => employeeCell(row.employee_name, row.employee_code),
  },
  { key: 'type', label: 'Type', render: (row) => <RequestTypeBadge type={row.request_type} /> },
  {
    key: 'sections',
    label: 'Sections',
    cellClassName: 'fs-12',
    render: (row) =>
      row.request_type === 'New' ? 'Full employee record' : (row.sections || []).join(', '),
  },
];

const RESULT_COLUMNS = [
  {
    key: 'employee',
    label: 'Employee',
    render: (item) => employeeCell(item.employee_name, item.employee_id),
  },
  { key: 'type', label: 'Type', render: (item) => <RequestTypeBadge type={item.request_type} /> },
  {
    key: 'result',
    label: 'Result',
    headerStyle: { width: 110 },
    render: (item) => <StatusBadge value={item.success ? 'Success' : 'Failed'} />,
  },
  {
    key: 'message',
    label: 'Message',
    cellClassName: 'fs-12 text-muted',
    render: (item) => item.message,
  },
];

/** "3 requests (2 New, 1 Update)" */
export const describeSelection = (rows = []) => {
  const newCount = rows.filter((row) => row.request_type === 'New').length;
  return `${rows.length} request${rows.length === 1 ? '' : 's'} (${newCount} New, ${
    rows.length - newCount
  } Update)`;
};

export const buildOnboardingBulkActionConfig = ({
  action = 'approve',
  rows = [],
  progress = null,
  onProgress,
} = {}) => {
  const isApprove = action === 'approve';
  const idleLabel = isApprove ? 'Approve Selected' : 'Reject Selected';
  return {
    title: `Bulk ${isApprove ? 'Approve' : 'Reject'} Onboarding Requests`,
    resultTitle: `Bulk ${isApprove ? 'Approval' : 'Rejection'} Results`,
    icon: isApprove ? 'solar:check-circle-broken' : 'solar:close-circle-broken',
    variant: isApprove ? 'success' : 'danger',
    submitLabel: progress ? `${progress.done} of ${progress.total} done...` : idleLabel,
    previewTitle: 'Selected Requests',
    previewColumns: PREVIEW_COLUMNS,
    notice: {
      variant: isApprove ? 'info' : 'warning',
      message: (
        <>
          You are about to <strong>{action}</strong> {describeSelection(rows)}.{' '}
          {isApprove
            ? 'If yours is the last approval, the employee is created or updated.'
            : 'The same comment is recorded on each one.'}
        </>
      ),
    },
    resultColumns: RESULT_COLUMNS,
    resultRowKey: (item) => item.request_id,
    successSubtext: isApprove ? 'Approved' : 'Rejected',
    failedSubtext: 'See the message on each row',
    commentField: {
      label: isApprove ? 'Comment' : 'Rejection Reason',
      required: !isApprove,
      requiredError: 'A rejection reason is required.',
      placeholder: isApprove
        ? 'Add an optional comment...'
        : 'Tell HR what needs to be corrected...',
      anchor: 'onboarding-requests.bulk.field.comments',
    },
    emptySelectionMessage: 'No onboarding requests selected.',
    errorFallback: `Failed to bulk ${action} the requests.`,
    onConfirm: async ({ rows: selected, comment }) => {
      const outcome = await decideInBatches({ action, rows: selected, comment, onProgress });
      return { showResults: true, ...outcome };
    },
  };
};
