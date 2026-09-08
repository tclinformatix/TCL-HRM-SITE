import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';

export const useEarlyPayoutTableConfig = ({
    onView,
    onEdit,
    onDelete,
    onSubmit,
    onDownloadPdf,
    onHistory,
}) => {
    const columns = useMemo(
        () => [
            {
                key: 'employee_name',
                label: 'Employee',
                underlineOnHover: true,
                render: (val, row) => (
                    <div>
                        <div className="fw-medium text-dark">{row.employee_name || '—'}</div>
                        <small className="text-muted font-monospace">{row.employee_id}</small>
                    </div>
                ),
            },
            {
                key: 'payroll_run_name',
                label: 'Payroll Run / Pay Period',
                render: (val, row) => (
                    <div>
                        <div className="fw-medium text-dark">{row.payroll_run_name || `Run #${row.payroll_run}`}</div>
                        <small className="text-muted">{row.pay_period_name || '—'}</small>
                    </div>
                ),
            },
            {
                key: 'amount',
                label: 'Payout Amount',
                align: 'end',
                render: (val) => (
                    <span className="fw-bold text-primary font-monospace">
                        {formatCurrency(val)}
                    </span>
                ),
            },
            {
                key: 'reason',
                label: 'Reason',
                render: (val) => (
                    <span className="text-muted fs-13 text-truncate d-inline-block" style={{ maxWidth: '220px' }} title={val}>
                        {val || '—'}
                    </span>
                ),
            },
            {
                key: 'status',
                label: 'Status',
                align: 'center',
                render: (val) => <StatusBadge value={val} />,
            },
            {
                key: 'created_at',
                label: 'Requested At',
                render: (val) => formatDate(val, '—'),
            },
        ],
        []
    );

    const actions = useMemo(
        () => [
            {
                key: 'view',
                onClick: onView,
            },
            ...(onSubmit
                ? [
                      {
                          key: 'submit',
                          label: 'Submit for Approval',
                          icon: 'solar:plain-broken',
                          onClick: onSubmit,
                          visibleWhen: (row) => Boolean(row.can_submit),
                      },
                  ]
                : []),
            ...(onDownloadPdf
                ? [
                      {
                          key: 'export-pdf',
                          label: 'Download Application PDF',
                          icon: 'solar:file-download-broken',
                          onClick: onDownloadPdf,
                          visibleWhen: (row) => Boolean(row.can_export),
                      },
                  ]
                : []),
            ...(onEdit
                ? [
                      {
                          key: 'edit',
                          onClick: onEdit,
                          visibleWhen: (row) => Boolean(row.can_edit),
                      },
                  ]
                : []),
            {
                key: 'delete',
                onClick: onDelete,
                visibleWhen: (row) => Boolean(row.can_delete),
            },
            {
                key: 'history',
                onClick: onHistory,
            },
        ],
        [onView, onEdit, onDelete, onSubmit, onDownloadPdf, onHistory]
    );

    return { columns, actions };
};

export default useEarlyPayoutTableConfig;
