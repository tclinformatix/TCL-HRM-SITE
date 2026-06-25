import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';

const STATUS_BADGE = {
    draft: { bg: 'secondary', label: 'Draft' },
    submitted: { bg: 'warning', label: 'Submitted' },
    approved: { bg: 'success', label: 'Approved' },
    rejected: { bg: 'danger', label: 'Rejected' },
    deleted: { bg: 'dark', label: 'Deleted' },
};

const getStatusKey = (row) => String(row?.status ?? row?.status_display ?? '').toLowerCase();

export const useBudgetTableConfig = ({
    can,
    openEditModal,
    openDeleteModal,
    openRecordHistory,
    router,
    companyId,
}) => {
    const columns = useMemo(() => [
        {
            key: 'title',
            label: 'Title',
            underlineOnHover: true,
            render: (val) => (
                <div style={{ minWidth: 150, maxWidth: 300, whiteSpace: 'normal' }}>
                    <div
                        className="fw-semibold text-dark"
                    >
                        {val || '—'}
                    </div>
                </div>
            )
        },
        {
            key: 'boq_header_project_code',
            label: 'Project Code',
            width: 250,
            copyable: true,
            render: (v) => <span className="text-secondary text-wrap d-block fw-normal font-monospace fs-14" style={{ minWidth: 100 }}>{v || '—'}</span>,
        },
        {
            key: 'boq_header_code',
            label: 'BOQ Header Code',
            width: 250,
            copyable: true,
            render: (v) => <span className="text-info text-wrap d-block fw-normal font-monospace fs-14" style={{ minWidth: 120 }}>{v || '—'}</span>,
        },
        {
            key: 'vat',
            label: 'VAT (%)',
            render: val => (
                <div style={{ maxWidth: 100 }}>
                    {val !== undefined && val !== null ? (
                        <span className="font-monospace">
                            {Number(val).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}%
                        </span>
                    ) : '0.000%'}
                </div>
            ),
        },
        {
            key: 'status_display',
            label: 'Status',
            render: (val) => {
                const key = val?.toLowerCase() ?? '';
                const cfg = STATUS_BADGE[key] ?? { bg: 'secondary', label: val };
                return (
                    <div style={{ maxWidth: 120 }}>
                        <Badge className="fs-12" bg={cfg.bg}>{cfg.label}</Badge>
                    </div>
                );
            },
        },
    ], [router, companyId]);

    const actions = useMemo(() => [
        {
            key: 'view',
            label: 'View',
            icon: 'solar:eye-broken',
            variant: 'soft-info',
            visible: can.update,
            onClick: row => router.push(`/project-management/budget-management/budget-items/${row.id}`),
        },
        {
            key: 'edit',
            label: 'Edit',
            icon: 'solar:pen-2-broken',
            variant: 'soft-warning',
            visible: row => can.update && getStatusKey(row) === 'draft',
            onClick: row => openEditModal(row),
        },
        {
            key: 'delete',
            label: 'Delete',
            icon: 'solar:trash-bin-minimalistic-broken',
            variant: 'soft-danger',
            visible: row => can.delete && getStatusKey(row) !== 'deleted',
            onClick: row => openDeleteModal(row),
        },
        {
            key: 'history',
            label: 'View History',
            icon: 'solar:history-broken',
            variant: 'soft-secondary',
            visible: can.auditView,
            onClick: row => openRecordHistory(row),
        },
    ], [can, openEditModal, openDeleteModal, openRecordHistory, router]);

    return { columns, actions };
};
