'use client'

import React, { useMemo } from 'react'

export const usePunchTimesTableConfig = () => {
  const columns = useMemo(
    () => [
      {
        key: 'time',
        label: 'Time',
        align: 'center',
        render: (val) => <span className="text-dark">{val}</span>,
      },
      {
        key: 'location',
        label: 'Location',
        align: 'center',
        render: (val) => <span className="text-dark">{val || '—'}</span>,
      },
      {
        key: 'terminal',
        label: 'Terminal',
        align: 'center',
        render: (val) => <span className="text-dark">{val || '—'}</span>,
      },
    ],
    []
  )

  return { columns }
}
