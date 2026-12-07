import { useMemo } from 'react';
import { AppBadge, StatusBadge } from '@/core';
import { reasonVariant } from '../../stock-adjustment/hooks/useStockAdjustmentTableConfig';

export const useReasonAccountTableConfig = ({ can, recordActions } = {}) => {
  const columns = useMemo(
    () => [
      {
        key: 'reason_code_display',
        label: 'Reason',
        width: 220,
        render: (value, row) => (
          <AppBadge variant={reasonVariant(row?.reason_code)} size="sm">
            {value || row?.reason_code || '—'}
          </AppBadge>
        ),
      },
      {
        key: 'gl_account_name',
        label: 'Gain / Loss Account',
        render: (_value, row) =>
          row?.gl_account ? (
            <span className="font-monospace fs-13 text-dark fw-semibold">
              {row.gl_account_code} — {row.gl_account_name}
            </span>
          ) : (
            <span className="fs-12 text-muted fst-italic">
              Not mapped — uses the item category adjustment account
            </span>
          ),
      },
      {
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 120,
        render: (_value, row) =>
          row?.gl_account ? (
            <StatusBadge value={row.is_active ? 'Active' : 'Inactive'} />
          ) : (
            <span className="text-muted">—</span>
          ),
      },
    ],
    []
  );

  const actions = useMemo(
    () => [
      'view',
      {
        key: 'edit',
        label: 'Map / Edit',
        visible: () => Boolean(can?.create || can?.update),
      },
      {
        key: 'delete',
        label: 'Remove Mapping',
        visible: (row) => Boolean(row?.id && can?.delete),
        onClick: (row) => recordActions?.openDelete(row),
      },
    ],
    [can?.create, can?.update, can?.delete, recordActions]
  );

  return { columns, actions };
};

export default useReasonAccountTableConfig;
