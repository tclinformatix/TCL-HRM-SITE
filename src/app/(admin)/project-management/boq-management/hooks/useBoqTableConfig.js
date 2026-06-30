import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { truncateText } from '@/utils/text'

const STATUS_BADGE = {
    draft: { bg: 'secondary', label: 'Draft' },
    pending: { bg: 'warning', label: 'Pending' },
    approved: { bg: 'success', label: 'Approved' },
}

export const useBoqTableConfig = ({
    can,
    onView,
    onDelete,
    onHistory,
}) => {
    const columns = useMemo(
        () => [
            {
                key: 'code',
                label: 'BOQ Code',
                width: 220,
                copyable: true,
                render: (v) => <span className="text-secondary text-wrap d-block fw-normal font-monospace fs-14" style={{ minWidth: 110 }}>{v || '—'}</span>,
            },
            {
                key: 'title',
                label: 'Title',
                width: 500,
                underlineOnHover: true,
                render: (val) => (
                    val !== undefined && val !== null
                        ? <span className='text-black text-wrap d-block' style={{ minWidth: 180 }}>
                            {val}
                        </span>
                        : '—'
                ),
            },
            {
                key: 'status_display',
                label: 'Status',
                render: (val, row) => {
                    const cfg = STATUS_BADGE[row?.status] ?? { bg: 'secondary', label: val };
                    return <Badge className="fs-12" bg={cfg.bg}>{cfg.label}</Badge>;
                },
            },
            {
                key: 'project_name',
                label: 'Project',
                render: (val) => truncateText(val, 30),
            },
            {
                key: 'project_work_name',
                label: 'Project Work',
                render: (val) => truncateText(val, 30),
            },
        ],
        []
    )

    const actions = useMemo(
        () => [
            {
                key: 'view',
                label: 'View',
                icon: 'solar:eye-broken',
                variant: 'soft-info',
                visible: can.view,
                onClick: onView,
            },
            {
                key: 'delete',
                label: 'Delete',
                icon: 'solar:trash-bin-trash-broken',
                variant: 'soft-danger',
                visible: can.delete,
                onClick: onDelete,
            },
            {
                key: 'history',
                label: 'View History',
                icon: 'solar:history-broken',
                variant: 'soft-secondary',
                visible: can.auditView,
                onClick: onHistory,
            },
        ],
        [can.view, can.delete, can.auditView, onView, onDelete, onHistory]
    )

    return { columns, actions }
}
