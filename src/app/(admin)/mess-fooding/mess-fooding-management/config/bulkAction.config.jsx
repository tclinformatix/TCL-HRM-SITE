import React from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import { messFoodingManagementApi } from '../utils/messFoodingManagementApi';

const ACTIONS = {
  submit: {
    title: 'Bulk Submit Mess Fooding Headers',
    resultTitle: 'Bulk Submit Results',
    icon: 'solar:upload-square-broken',
    variant: 'primary',
    confirmLabel: 'Submit',
    doneLabel: 'submitted',
    note:
      'Submitted headers can no longer be edited, and everyone who can finalize them is notified. ' +
      'A header with no collection entries cannot be submitted.',
    run: messFoodingManagementApi.bulkSubmit,
  },
  finalize: {
    title: 'Bulk Finalize Mess Fooding Headers',
    resultTitle: 'Bulk Finalize Results',
    icon: 'solar:check-circle-broken',
    variant: 'success',
    confirmLabel: 'Finalize',
    doneLabel: 'finalized',
    note:
      'Finalized headers are locked, and their collection amounts are charged in the next payroll ' +
      'run for the pay period. This cannot be undone from here.',
    run: messFoodingManagementApi.bulkFinalize,
  },
};

const money = (value) =>
  Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const PREVIEW_COLUMNS = [
  {
    key: 'location',
    label: 'Location',
    cellClassName: 'fw-semibold',
    render: (row) => row.mess_fooding_location || '—',
  },
  {
    key: 'pay_period',
    label: 'Pay Period',
    render: (row) => row.pay_period_name || '—',
  },
  {
    key: 'total_disbursed',
    label: 'Disbursed',
    headerClassName: 'text-end',
    cellClassName: 'text-end',
    render: (row) => money(row.total_disbursed),
  },
  {
    key: 'total_collectable',
    label: 'Payroll Due',
    headerClassName: 'text-end',
    cellClassName: 'text-end',
    render: (row) => money(row.total_collectable),
  },
  {
    key: 'status',
    label: 'Status',
    headerStyle: { width: 110 },
    render: (row) => <StatusBadge value={row.status} />,
  },
];

const RESULT_COLUMNS = [
  {
    key: 'location',
    label: 'Location',
    cellClassName: 'fw-semibold',
    render: (item) => item.location || '—',
  },
  {
    key: 'pay_period',
    label: 'Pay Period',
    render: (item) => item.pay_period || '—',
  },
  {
    key: 'result',
    label: 'Result',
    headerStyle: { width: 120 },
    render: (item) => <StatusBadge value={item.success ? item.status || 'Success' : 'Failed'} />,
  },
  {
    key: 'message',
    label: 'Message',
    cellClassName: 'fs-12 text-muted',
    render: (item) => item.message,
  },
];

export const buildHeaderBulkActionConfig = ({
  action = 'submit',
  rows = [],
  companyId,
} = {}) => {
  const config = ACTIONS[action] || ACTIONS.submit;

  return {
    title: config.title,
    resultTitle: config.resultTitle,
    icon: config.icon,
    variant: config.variant,
    submitLabel: `${config.confirmLabel} ${rows.length} Header${rows.length === 1 ? '' : 's'}`,
    submitIcon: config.icon,
    previewMaxHeight: 320,
    intro: (
      <p className="mb-0">
        Are you sure you want to {action} the following{' '}
        <strong>{rows.length}</strong> mess fooding header{rows.length === 1 ? '' : 's'}?
      </p>
    ),
    notice: {
      variant: action === 'finalize' ? 'warning' : 'info',
      icon: false,
      message: config.note,
    },
    previewColumns: PREVIEW_COLUMNS,
    resultColumns: RESULT_COLUMNS,
    errorFallback: `Failed to ${action} the selected headers.`,
    onConfirm: async ({ rows: selectedRows }) => {
      const ids = selectedRows.map((row) => row.pk ?? row.id).filter(Boolean);
      const res = await config.run({ companyId, ids });

      return {
        showResults: true,
        succeededCount: res?.success_count ?? 0,
        failedCount: res?.failed_count ?? 0,
        items: res?.results || [],
        toastMessage: res?.failed_count
          ? res.message || `Some headers could not be ${config.doneLabel}.`
          : res?.message || `Headers ${config.doneLabel}.`,
        toastVariant: res?.failed_count ? 'warning' : 'success',
      };
    },
  };
};
