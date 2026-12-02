import React from 'react';
import { StatusBadge, formatDateText, formatCurrency } from '@/core';
import { truncateText } from '@/utils/text';
import { bonusRecordsApi } from '../utils/bonusRecordsApi';

const PREVIEW_COLUMNS = [
  {
    key: 'employee',
    label: 'Employee',
    render: (row) => (
      <>
        <div className="fw-semibold text-body-emphasis fs-13">
          {truncateText(row.employee_full_name || '—', 25)}
        </div>
        {row.employee && (
          <small className="text-muted fs-11 font-monospace">{row.employee}</small>
        )}
      </>
    ),
  },
  {
    key: 'bonus_type',
    label: 'Bonus Type',
    cellClassName: 'fs-13',
    render: (row) => row.bonus_type_name || '—',
  },
  {
    key: 'pay_period',
    label: 'Pay Period',
    cellClassName: 'fs-12',
    render: (row) => row.pay_period_name || '—',
  },
  {
    key: 'bonus_amount',
    label: 'Bonus Amount',
    headerClassName: 'text-end',
    cellClassName: 'text-end fs-13 font-monospace',
    render: (row) => formatCurrency(row.bonus_amount),
  },
  {
    key: 'bonus_date',
    label: 'Bonus Date',
    cellClassName: 'fs-12',
    render: (row) => (row.bonus_date ? formatDateText(row.bonus_date) : '—'),
  },
];

const RESULT_COLUMNS = [
  {
    key: 'employee',
    label: 'Employee',
    render: (item, _idx, rowsById) => {
      const row = rowsById[item.bonus_record_id] || {};
      return (
        <>
          <span className="fw-semibold text-body-emphasis fs-13">
            {item.employee_name || row.employee_full_name || '—'}
          </span>
          {(item.employee_id || row.employee) && (
            <span className="text-muted fs-12 ms-1">({item.employee_id || row.employee})</span>
          )}
        </>
      );
    },
  },
  {
    key: 'bonus_type',
    label: 'Bonus Type',
    cellClassName: 'fs-13',
    render: (item, _idx, rowsById) => (rowsById[item.bonus_record_id] || {}).bonus_type_name || '—',
  },
  {
    key: 'result',
    label: 'Result',
    headerStyle: { width: '110px' },
    render: (item) => <StatusBadge value={item.success ? item.status : 'Failed'} />,
  },
  {
    key: 'message',
    label: 'Message',
    cellClassName: 'fs-12 text-muted',
    render: (item) => item.message,
  },
];

export const buildBonusBulkActionConfig = ({ action = 'approve', rows = [] } = {}) => {
  const isApprove = action === 'approve';
  return {
    title: `Bulk ${isApprove ? 'Approve' : 'Reject'} Bonus Records`,
    resultTitle: `Bulk ${isApprove ? 'Approval' : 'Rejection'} Results`,
    icon: isApprove ? 'solar:check-circle-broken' : 'solar:close-circle-broken',
    variant: isApprove ? 'success' : 'danger',
    submitLabel: isApprove ? 'Approve Selected' : 'Reject Selected',
    notice: {
      variant: isApprove ? 'info' : 'warning',
      message: (
        <>
          You have selected <strong>{rows.length}</strong> bonus record
          {rows.length === 1 ? '' : 's'} to <strong>{action}</strong>.
          {isApprove && ' Users who can mark bonuses as paid will be notified.'}
        </>
      ),
    },
    previewColumns: PREVIEW_COLUMNS,
    resultColumns: RESULT_COLUMNS,
    resultRowKey: (item, idx) => item?.bonus_record_id ?? idx,
    commentField: {
      label: isApprove ? 'Remarks' : 'Rejection Reason',
      required: !isApprove,
      requiredError: 'Rejection reason is required.',
      placeholder: isApprove
        ? 'Add optional remarks for these bonuses...'
        : 'Enter the reason for rejecting these bonuses...',
    },
    emptySelectionMessage: 'No bonus records selected.',
    errorFallback: `Failed to bulk ${action} bonus records.`,
    onConfirm: async ({ rows: selectedRows, comment }) => {
      const bonusRecordIds = selectedRows.map((row) => row.id).filter(Boolean);
      const res = await bonusRecordsApi.bulkAction({
        action,
        bonus_record_ids: bonusRecordIds,
        remarks: comment,
      });

      if (res?.failed) {
        return {
          showResults: true,
          succeededCount: res.succeeded ?? 0,
          failedCount: res.failed ?? 0,
          items: res.results || [],
        };
      }

      return {
        showResults: false,
        toastMessage: `${isApprove ? 'Approved' : 'Rejected'} ${res?.succeeded ?? bonusRecordIds.length} bonus record(s).`,
      };
    },
  };
};
