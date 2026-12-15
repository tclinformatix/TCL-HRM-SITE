import { useMemo } from 'react';
import {
  StatusBadge,
  defineColumn,
  makeCodeColumn,
  makeTextColumn,
} from '@/core';

export const useBankAccountTableConfig = ({ openEdit, onViewDetails, onChangeStatus, canUpdate }) => {
  const columns = useMemo(
    () => [
      makeTextColumn({
        key: 'account_name',
        label: 'Account',
        weight: 'semibold',
        tone: 'emphasis',
        fallbackKeys: ['account_number'],
        underlineOnHover: true,
      }),
      makeCodeColumn({
        key: 'account_number',
        label: 'Number',
        asBadge: false,
        copyable: false,
      }),
      makeTextColumn({ key: 'bank_name', label: 'Bank' }),
      makeTextColumn({
        key: 'account_type_display',
        label: 'Type',
        align: 'center',
        size: '12',
      }),
      makeTextColumn({
        key: 'currency_code',
        label: 'Currency',
        align: 'center',
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (v, record) => (
          <StatusBadge
            value={v}
            status_display={record?.status_display || record?.status_label}
          />
        ),
      }),
    ],
    [openEdit],
  )

  const actions = useMemo(
    () => [
      {
        key: 'details',
        label: 'GL Balance & History',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        onClick: onViewDetails,
      },
      {
        key: 'status',
        label: 'Change Status',
        icon: 'solar:shield-keyhole-broken',
        variant: 'soft-primary',
        visible: canUpdate,
        onClick: onChangeStatus,
      },
      {
        key: 'edit',
        onClick: openEdit,
      },
    ],
    [canUpdate, openEdit, onViewDetails, onChangeStatus],
  )

  return { columns, actions }
}
