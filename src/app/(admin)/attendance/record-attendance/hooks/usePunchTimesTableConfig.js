'use client';

import React, { useMemo } from 'react';
import { defineColumn } from '@/core';

export const usePunchTimesTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'time',
        label: 'Time',
        align: 'center',
        render: (val) => <span className="text-body font-monospace">{val}</span>,
      }),
      defineColumn({
        key: 'location',
        label: 'Location',
        align: 'center',
        render: (val) => <span className="text-body">{val || '—'}</span>,
      }),
      defineColumn({
        key: 'terminal',
        label: 'Terminal',
        align: 'center',
        render: (val) => <span className="text-body">{val || '—'}</span>,
      }),
    ],
    []
  );

  return { columns };
};
