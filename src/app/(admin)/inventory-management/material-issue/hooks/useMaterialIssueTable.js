'use client';

import { useMemo } from 'react';
import { AppBadge } from '@/core';
import CopyButton from '@/components/ui/CopyButton';
import { formatNumber } from '@/utils/numberFormatter';

const formatAmount = (value) =>
  formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

export function useMaterialIssueTable() {
  const columns = useMemo(
    () => [
      {
        key: 'issue_no',
        label: 'Issue No',
        underlineOnHover: true,
        width: 150,
        copyable: true,
        render: (value) => (
          <div
            className="text-wrap text-secondary font-monospace"
            style={{ whiteSpace: 'normal', minWidth: '150px' }}
          >
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'issue_date',
        label: 'Issue Date',
        align: 'center',
        width: 120,
        render: (value) => (
          <div className="text-center text-dark font-monospace" style={{ minWidth: '120px' }}>
            {value ? new Date(value).toLocaleDateString('en-GB') : '—'}
          </div>
        ),
      },
      {
        key: 'warehouse_name',
        label: 'Warehouse',
        width: 160,
        render: (value, record) => (
          <div className="d-flex flex-column" style={{ whiteSpace: 'normal', minWidth: '160px' }}>
            <span className="text-dark fw-medium d-block text-wrap">{value || '—'}</span>
            <small className="text-muted d-flex align-items-center gap-1 justify-content-between">
              {record?.warehouse_code || '—'}
              {record?.warehouse_code && (
                <CopyButton text={String(record.warehouse_code)} label="Warehouse Code" />
              )}
            </small>
          </div>
        ),
      },
      {
        key: 'project_name',
        label: 'Project',
        width: 180,
        render: (value, record) => (
          <div className="d-flex flex-column" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            <span className="text-dark fw-medium d-block text-wrap">{value || '—'}</span>
            <small className="text-muted d-flex align-items-center gap-1 justify-content-between">
              {record?.project || '—'}
              {record?.project && (
                <CopyButton text={String(record.project)} label="Project Code" />
              )}
            </small>
          </div>
        ),
      },
      {
        key: 'requisition',
        label: 'Requisition No',
        width: 170,
        copyable: true,
        render: (value, record) => (
          <div
            className="text-wrap text-muted font-monospace"
            style={{ whiteSpace: 'normal', minWidth: '170px' }}
          >
            {record?.requisition_no || value || '—'}
          </div>
        ),
      },
      {
        key: 'source_grn_no',
        label: 'Source GRN',
        width: 170,
        render: (value) => (
          <div
            className="text-wrap text-muted font-monospace"
            style={{ whiteSpace: 'normal', minWidth: '170px' }}
          >
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'purchase_order_no',
        label: 'Purchase Order',
        width: 170,
        render: (value) => (
          <div
            className="text-wrap text-muted font-monospace"
            style={{ whiteSpace: 'normal', minWidth: '170px' }}
          >
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'purpose',
        label: 'Purpose',
        width: 180,
        render: (value) => (
          <div className="text-wrap text-muted fs-12" style={{ whiteSpace: 'normal' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'issue_value_base',
        label: 'Issue Value',
        align: 'end',
        width: 140,
        render: (value) => (
          <div className="text-end font-monospace fw-semibold text-dark pe-2">
            {formatAmount(value)}
          </div>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        width: 130,
      },
      {
        key: 'is_reversed',
        label: 'Reversed',
        align: 'center',
        width: 100,
        render: (value) => (
          <div className="text-center" style={{ minWidth: '80px' }}>
            {value ? (
              <AppBadge variant="soft-danger" size="sm">
                Reversed
              </AppBadge>
            ) : (
              <span className="text-muted">—</span>
            )}
          </div>
        ),
      },
    ],
    []
  );

  return { columns };
}

export default useMaterialIssueTable;
