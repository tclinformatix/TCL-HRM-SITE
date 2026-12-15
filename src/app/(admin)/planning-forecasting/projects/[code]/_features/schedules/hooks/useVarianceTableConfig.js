import React, { useMemo } from 'react'
import { defineColumn } from '@/core'

export const useVarianceTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'task_name',
        label: 'Task',
        underlineOnHover: true,
      }),
      defineColumn({
        key: 'finish_variance_days',
        label: 'Finish Var (d)',
        render: (val) => {
          const num = val ?? 0
          return (
            <span
              className={`fw-semibold ${
                num > 0
                  ? 'text-danger'
                  : num < 0
                    ? 'text-success'
                    : ''
              }`}
            >
              {num}
            </span>
          )
        },
      }),
      defineColumn({
        key: 'start_variance_days',
        label: 'Start Var (d)',
        render: (val) => val ?? 0,
      }),
      defineColumn({
        key: 'duration_variance_days',
        label: 'Dur Var (d)',
        render: (val) => val ?? 0,
      }),
      defineColumn({
        key: 'progress_variance',
        label: 'Progress Var',
        render: (val) => val ?? 0,
      }),
    ],
    []
  )

  const actions = useMemo(() => [], [])

  return { columns, actions }
}
