import { useMemo } from 'react';
import formatDateText from '@/utils/formatDateText';
import CopyButton from '@/components/ui/CopyButton';
import StatusBadge from '@/components/ui/StatusBadge';

export const useProjectWorksTableConfig = ({
    can = {},
    onEdit,
    onViewBoq,
    onCreateBoq,
    onDownloadBoq,
    onDelete,
    onHistory,
    optionMaps,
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
                        whiteSpace: 'normal',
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
                render: (val, row) => (
                    <StatusBadge
                        value={val}
                        status_display={optionMaps?.status?.[val] || row.project_work_status_display}
                    />
                ),
            },
        ],
        [optionMaps]
    );

    const actions = useMemo(
        () => [
            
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
                key: 'boq-download',
                label: 'Download BOQ',
                icon: 'solar:download-minimalistic-broken',
                variant: 'soft-primary',
                visible: can?.viewBoqItems && Boolean(onDownloadBoq),
                visibleWhen: (row) => row.boq_header_pk != null,
                onClick: onDownloadBoq,
            },
            {
                key: 'edit',
                visible: can?.update,
                onClick: onEdit,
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
                visible: can?.delete,
                onClick: onDelete,
            },
            {
                key: 'history',
                visible: can?.auditView,
                onClick: onHistory,
            },
        ],
        [can?.update, can?.viewBoqItems, can?.createBoq, can?.delete, can?.auditView, onViewBoq, onEdit, onCreateBoq, onDownloadBoq, onDelete, onHistory]
    );

    return {
        columns,
        actions,
    };
};

export default useProjectWorksTableConfig;
