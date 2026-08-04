import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { truncateText } from '@/utils/text'

const STATUS_BADGE = {
    draft: { bg: 'secondary', label: 'Draft' },
    pending: { bg: 'warning', label: 'Pending' },
    approved: { bg: 'success', label: 'Approved' },
}

export const useBoqTableConfig = ({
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
                        ? <span className='text-dark text-wrap d-block' style={{ minWidth: 180 }}>
                            {val}
                        </span>
                        : '—'
                ),
            },
            {
                key: 'status_display',
                label: 'Status',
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
                onClick: onView,
            },
            {
                key: 'delete',
                onClick: onDelete,
            },
            {
                key: 'history',
                onClick: onHistory,
            },
        ],
        [onView, onDelete, onHistory]
    )

    return { columns, actions }
}
