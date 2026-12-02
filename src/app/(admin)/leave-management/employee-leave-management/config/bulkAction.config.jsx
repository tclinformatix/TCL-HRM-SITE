import React from 'react';
import { Badge } from 'react-bootstrap';
import { StatusBadge } from '@/core';
import formatDate from '@/utils/formatDate';
import { truncateText } from '@/utils/text';
import { leaveManagementApi } from '../utils/leaveManagementApi';

const parseBulkLeaveResult = (res, isApprove) => {
  const rawItems = Array.isArray(res) ? res : res?.results || res?.data || [];
  let successCount = 0;
  let failCount = 0;

  const items = rawItems.map((item, idx) => {
    if (Array.isArray(item)) {
      const [resp, code] = item;
      const ok = (code === 200 || code === 201) && !resp?.error;
      if (ok) successCount++;
      else failCount++;
      return {
        id: resp?.id || resp?.leave_request_id || idx + 1,
        name: resp?.employee_name || resp?.employee || '—',
        empId: resp?.employee_id || '',
        status: ok ? (isApprove ? 'Approved' : 'Rejected') : 'Failed',
        message: resp?.message || resp?.error || (ok ? 'Leave request processed successfully' : 'Failed'),
      };
    }

    const normalizedStatus = String(item.status || '').trim().toUpperCase();
    const ok = Boolean(
      (item.success ||
        normalizedStatus === 'SUCCESS' ||
        normalizedStatus === 'APPROVED' ||
        normalizedStatus === 'REJECTED') &&
        !item.error
    );
    if (ok) successCount++;
    else failCount++;

    return {
      id: item.id || item.leave_request_id || idx + 1,
      name: item.employee_name || item.employee || '—',
      empId: item.employee_id || '',
      status: item.status || (ok ? (isApprove ? 'Approved' : 'Rejected') : 'Failed'),
      message: item.message || item.error || (ok ? 'Leave request processed successfully' : 'Failed'),
    };
  });

  return {
    succeededCount: successCount || (res?.success_count ?? 0),
    failedCount: failCount || (res?.failed_count ?? 0),
    items,
  };
};

const PREVIEW_COLUMNS = [
  {
    key: 'employee',
    label: 'Employee',
    render: (row) => {
      const emp = row?.employee || {};
      const fullName = emp.employee_full_name || '—';
      const empId = emp.employee_id || '';
      return (
        <>
          <div className="fw-semibold text-body fs-13">{truncateText(fullName, 25)}</div>
          {empId && <small className="text-muted fs-11 font-monospace">{empId}</small>}
        </>
      );
    },
  },
  {
    key: 'leave_type',
    label: 'Leave Type',
    render: (row) => (
      <Badge bg="primary-subtle" text="primary" className="border border-primary-subtle fs-11">
        {row?.leave_policy?.leave_type || '—'}
      </Badge>
    ),
  },
  {
    key: 'period',
    label: 'Period',
    cellClassName: 'fs-12',
    render: (row) => {
      const startDate = row?.leave_start_date ? formatDate(row.leave_start_date, '—') : '—';
      const endDate = row?.leave_end_date ? formatDate(row.leave_end_date, '—') : '—';
      return row?.leave_start_date === row?.leave_end_date ? startDate : `${startDate} → ${endDate}`;
    },
  },
  {
    key: 'days',
    label: 'Days',
    render: (row) => (
      <span className="badge bg-body-tertiary text-body border fs-11">
        {row?.leave_days ?? 0} {row?.leave_days === 1 ? 'Day' : 'Days'}
      </span>
    ),
  },
  {
    key: 'status',
    label: 'Current Status',
    render: (row) => <StatusBadge value={row?.status} />,
  },
];

const RESULT_COLUMNS = [
  {
    key: 'employee',
    label: 'Employee',
    render: (item) => (
      <>
        <span className="fw-semibold text-body fs-13">{item.name}</span>
        {item.empId && <span className="text-muted fs-12 ms-1">({item.empId})</span>}
      </>
    ),
  },
  {
    key: 'status',
    label: 'Status',
    headerStyle: { width: 120 },
    render: (item) => <StatusBadge value={item.status} />,
  },
  {
    key: 'message',
    label: 'Message',
    cellClassName: 'fs-12 text-muted',
    render: (item) => item.message,
  },
];

export const buildLeaveBulkActionConfig = ({ action = 'approve', rows = [] } = {}) => {
  const isApprove = action === 'approve';
  return {
    title: `Bulk ${isApprove ? 'Approve' : 'Reject'} Leave Requests`,
    resultTitle: `Bulk ${isApprove ? 'Approval' : 'Rejection'} Results`,
    icon: isApprove ? 'solar:check-circle-broken' : 'solar:close-circle-broken',
    variant: isApprove ? 'success' : 'danger',
    submitLabel: isApprove ? 'Approve Selected' : 'Reject Selected',
    previewTitle: `Selected Requests (${rows.length})`,
    notice: {
      variant: isApprove ? 'info' : 'warning',
      message: (
        <>
          You have selected <strong>{rows.length}</strong> leave request
          {rows.length === 1 ? '' : 's'} to <strong>{action}</strong>.
        </>
      ),
    },
    previewColumns: PREVIEW_COLUMNS,
    resultColumns: RESULT_COLUMNS,
    resultRowKey: (_item, idx) => idx,
    successSubtext: 'Processed with no issues',
    failedSubtext: 'Could not be processed',
    commentField: {
      label: isApprove ? 'Comments / Remarks' : 'Rejection Reason',
      defaultValue: isApprove ? 'Approved' : '',
      required: !isApprove,
      requiredError: 'Rejection comments / reason is required.',
      placeholder: isApprove
        ? 'Add optional approval comments or remarks...'
        : 'Enter reason for rejecting these leave requests...',
      anchor: 'employee-leave-management.bulk.field.comments',
    },
    emptySelectionMessage: 'No leave requests selected.',
    errorFallback: `Failed to bulk ${action} leave requests.`,
    onConfirm: async ({ rows: selectedRows, comment }) => {
      const leaveRequestIds = selectedRows.map((row) => row.id).filter(Boolean);
      const res = await leaveManagementApi.bulkAction({
        action,
        leave_request_ids: leaveRequestIds,
        comments: comment,
      });

      if (res && (Array.isArray(res) || res.results || res.failed_count !== undefined)) {
        return {
          showResults: true,
          ...parseBulkLeaveResult(res, isApprove),
        };
      }

      return {
        showResults: false,
        toastMessage: `Successfully ${isApprove ? 'approved' : 'rejected'} ${leaveRequestIds.length} leave request(s).`,
      };
    },
  };
};
