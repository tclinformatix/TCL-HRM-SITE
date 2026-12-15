'use client'

import React, { useMemo } from 'react'
import {
  defineColumn,
  makeDateColumn,
  makeTextColumn,
} from '@/core'

export const useEvmTableConfig = () => {
  const columns = useMemo(
    () => [
      makeTextColumn({
        key: 'task_name',
        label: 'Task',
        weight: 'medium',
        underlineOnHover: true,
      }),
      makeDateColumn({
        key: 'early_start',
        label: 'Early Start',
        align: 'center',
        tone: 'default',
      }),
      makeDateColumn({
        key: 'early_finish',
        label: 'Early Finish',
        align: 'center',
        tone: 'default',
      }),
      defineColumn({
        key: 'total_float_days',
        label: 'Total Float',
        align: 'center',
        render: (val) => <span>{val != null ? `${val}d` : '0d'}</span>,
      }),
    ],
    []
  )

  return { columns }
}

export default useEvmTableConfig
