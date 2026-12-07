import { useMemo } from 'react';
import { formatDateText, StatusBadge } from '@/core';
import CopyButton from '@/components/ui/CopyButton';

export const useProjectWorksTableConfig = ({
  hideProjectColumn = false,
  boqItemsCan,
  boqMgmtCan,
  onOpenBoq,
  onDownloadBoq,
  onAutoCreateBoq,
} = {}) => {
  const columns = useMemo(() => {
    const allColumns = [
      {
        key: 'project_work_id',
        label: 'Work ID',
        underlineOnHover: true,
        copyable: true,
        render: (val) => (
          <span
            style={{ minWidth: 100 }}
            className="text-secondary text-wrap d-block fw-normal font-monospace fs-13"
          >
            {val ?? '—'}
          </span>
        ),
      },
      {
        key: 'project_work_name',
        label: 'Work Name',
        underlineOnHover: true,
        render: (val) => (
          <span style={{ minWidth: 160 }} className="text-wrap d-block fw-semibold text-dark fs-13">
            {val ?? '—'}
          </span>
        ),
      },
      {
        key: 'project_name',
        label: 'Project',
        render: (val, row) => (
          <div style={{ minWidth: 130, maxWidth: 260, whiteSpace: 'normal' }}>
            <span className="text-muted">{val ?? '—'}</span>
            {row?.project_code && (
              <div className="d-flex align-items-center gap-1 mt-1">
                <span className="font-monospace fs-12 text-secondary">{row.project_code}</span>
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
        render: (val) => formatDateText(val),
      },
      {
        key: 'created_at',
        label: 'Created',
        align: 'center',
        render: (val) => formatDateText(val),
      },
      {
        key: 'project_work_status',
        label: 'Status',
        align: 'center',
        render: (val, row) => (
          <StatusBadge value={val} status_display={row?.status_display || row?.project_work_status_display} />
        ),
      },
    ];

    return hideProjectColumn
      ? allColumns.filter((col) => col.key !== 'project_name')
      : allColumns;
  }, [hideProjectColumn]);

  const actions = useMemo(
    () => [
      {
        key: 'boq-item-view',
        label: 'BOQ Items',
        icon: 'solar:document-text-broken',
        variant: 'soft-info',
        visible: Boolean(boqItemsCan?.view),
        visibleWhen: (row) => row?.boq_header_pk != null,
        onClick: onOpenBoq,
      },
      {
        key: 'boq-download',
        label: 'Download BOQ',
        icon: 'solar:download-minimalistic-broken',
        variant: 'soft-primary',
        visible: Boolean(boqItemsCan?.view),
        visibleWhen: (row) => row?.boq_header_pk != null,
        onClick: onDownloadBoq,
      },
      {
        key: 'boq-item-create',
        label: 'Create BOQ',
        icon: 'solar:add-square-broken',
        variant: 'soft-success',
        visible: Boolean(boqMgmtCan?.create),
        visibleWhen: (row) => row?.boq_header_pk == null,
        onClick: onAutoCreateBoq,
      },
      { key: 'edit' },
      { key: 'delete' },
      { key: 'history' },
    ],
    [boqItemsCan?.view, boqMgmtCan?.create, onAutoCreateBoq, onDownloadBoq, onOpenBoq]
  );

  return { columns, actions };
};

export default useProjectWorksTableConfig;
