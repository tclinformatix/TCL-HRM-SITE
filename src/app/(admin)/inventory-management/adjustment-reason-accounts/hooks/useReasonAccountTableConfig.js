import { useMemo } from 'react';
import {
  makeAccountColumn,
  makeBadgeColumn,
  makeStatusColumn,
} from '@/core';
import { reasonVariant } from '../../stock-adjustment/hooks/useStockAdjustmentTableConfig';

export const useReasonAccountTableConfig = ({ can, recordActions } = {}) => {
  const columns = useMemo(
    () => [
      makeBadgeColumn({
        key: 'reason_code_display',
        label: 'Reason',
        align: 'start',
        width: 220,
        variant: (_v, row) => reasonVariant(row?.reason_code),
        getValue: (row) => row?.reason_code_display || row?.reason_code,
      }),
      makeAccountColumn({
        key: 'gl_account_name',
        label: 'Gain / Loss Account',
        codeKey: (row) => (row?.gl_account ? row.gl_account_code : undefined),
        getValue: (row) => (row?.gl_account ? row.gl_account_name : undefined),
        getEmptyNode: () => (
          <span className="fs-12 text-muted fst-italic">
            Not mapped — uses the item category adjustment account
          </span>
        ),
      }),
      makeStatusColumn({
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 120,
        displayKey: null,
        getValue: (row) => (row?.gl_account ? (row.is_active ? 'Active' : 'Inactive') : null),
      }),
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
