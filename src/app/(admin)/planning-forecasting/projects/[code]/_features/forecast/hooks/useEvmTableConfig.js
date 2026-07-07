'use client'

import React, { useMemo } from 'react'
import formatDate from '@/utils/formatDate'

export const useEvmTableConfig = () => {
  const columns = useMemo(
    () => [
      {
        key: 'task_name',
        label: 'Task',
        underlineOnHover: true,
        render: (val) => <span className="fw-medium text-dark">{val || '—'}</span>,
      },
      {
        key: 'early_start',
        label: 'Early Start',
        align: 'center',
        render: (val) => <span className="small">{val ? formatDate(val) : '—'}</span>,
      },
      {
        key: 'early_finish',
        label: 'Early Finish',
        align: 'center',
        render: (val) => <span className="small">{val ? formatDate(val) : '—'}</span>,
      },
      {
        key: 'total_float_days',
        label: 'Total Float',
        align: 'center',
        render: (val) => <span>{val != null ? `${val}d` : '0d'}</span>,
      },
    ],
    []
  )

  return { columns }
}

export default useEvmTableConfig
