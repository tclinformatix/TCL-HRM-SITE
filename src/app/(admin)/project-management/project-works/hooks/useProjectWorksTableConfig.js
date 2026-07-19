import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import formatDateText from '@/utils/formatDateText';
import CopyButton from '@/components/ui/CopyButton';

const WORK_STATUS = {
    pending: {
 bg: 'warning',
label: 'Pending' 
},
    planned: {
 bg: 'info',
label: 'Planned' 
},
    in_progress: {
 bg: 'primary',
label: 'In Progress' 
},
    paused: {
 bg: 'secondary',
label: 'Paused' 
},
    delayed: {
 bg: 'danger',
label: 'Delayed' 
},
    cancelled: {
 bg: 'dark',
label: 'Cancelled' 
},
    completed: {
 bg: 'success',
label: 'Completed' 
},
    closed: {
 bg: 'success',
label: 'Closed' 
},
};

export const useProjectWorksTableConfig = ({
    can = {},
    onView,
    onEdit,
    onViewBoq,
    onCreateBoq,
    onDelete,
    onHistory,
    patchUrl,
}) => {
    const columns = useMemo(
        () => [
            {
                key: 'project_work_id',
                label: 'Work ID',
                underlineOnHover: true,
                copyable: true,
                render: (val) => (
                    <span style={{ minWidth: 100 }} className="text-secondary text-wrap d-block fw-normal font-monospace fs-14">
                        {val ?? '—'}
                    </span>
                ),
            },
            {
                key: 'project_work_name',
                label: 'Work Name',
                underlineOnHover: true,
                render: (val) => <span style={{ minWidth: 160 }} className="text-wrap d-block fw-semibold text-dark fs-13">{val ?? '—'}</span>,
            },
            {
                key: 'project_name',
                label: 'Project',
                render: (val, row) => (
                    <div style={{
 minWidth: 130,
maxWidth: 280,
whiteSpace: 'normal' 
}}>
                        <span className="text-muted">{val ?? '—'}</span>
                        {row.project_code && (
                            <div className="d-flex align-items-center gap-1 mt-1">
                                <span className="font-monospace fs-13 text-secondary">{row.project_code}</span>
                                <CopyButton text={String(row.project_code)} label="Project Code" />
                            </div>
                        )}
                    </div>
                ),
            },
            {
                key: 'parent_work_name',
                label: 'Parent Work',
                render: (val) => <span>{val ?? '—'}</span>,
            },
            {
                key: 'expected_delivery_date',
                label: 'Expected Delivery',
                align: 'center',
                render: formatDateText,
            },
            {
                key: 'created_at',
                label: 'Created',
                align: 'center',
                render: formatDateText,
            },
            {
                key: 'project_work_status',
                label: 'Status',
                align: 'center',
                render: (val) => {
                    const s = WORK_STATUS[val] ?? {
 bg: 'secondary',
label: val ?? '—' 
};
                    return (
                        <Badge
                            bg={s.bg}
                            className="bg-opacity-10 fw-normal"
                            style={{
 color: `var(--bs-${s.bg})`,
cursor: 'pointer' 
}}
                            onClick={(e) => {
                                e.stopPropagation();
                                if (patchUrl) patchUrl({
 status: val || '',
page: '1' 
});
                            }}
                            title={`Filter by ${s.label}`}
                        >
                            {s.label}
                        </Badge>
                    );
                },
            },
        ],
        [patchUrl]
    );

    const actions = useMemo(
        () => [
            {
                key: 'view',
                label: 'View Work Details',
                icon: 'solar:eye-broken',
                variant: 'soft-info',
                visible: true,
                onClick: onView || onViewBoq,
            },
            // {
            //     key: 'edit',
            //     label: 'Edit',
            //     icon: 'solar:pen-2-broken',
            //     variant: 'soft-warning',
            //     visible: can?.update,
            //     onClick: onEdit,
            // },
            {
                key: 'boq-item-view',
                label: 'BOQ Items',
                icon: 'solar:document-text-broken',
                variant: 'soft-info',
                visible: can?.viewBoqItems,
                visibleWhen: (row) => row.boq_header_pk != null,
                onClick: onViewBoq,
            },
            {
                key: 'boq-item-create',
                label: 'Create BOQ',
                icon: 'solar:add-square-broken',
                variant: 'soft-success',
                visible: can?.createBoq,
                visibleWhen: (row) => row.boq_header_pk == null,
                onClick: onCreateBoq,
            },
            {
                key: 'delete',
                label: 'Delete',
                icon: 'solar:trash-bin-trash-broken',
                variant: 'soft-danger',
                visible: can?.delete,
                onClick: onDelete,
            },
            {
                key: 'history',
                label: 'View History',
                icon: 'solar:history-broken',
                variant: 'soft-secondary',
                visible: can?.auditView,
                onClick: onHistory,
            },
        ],
        [can?.update, can?.viewBoqItems, can?.createBoq, can?.delete, can?.auditView, onView, onViewBoq, onEdit, onCreateBoq, onDelete, onHistory]
    );

    return {
 columns,
actions 
};
};
