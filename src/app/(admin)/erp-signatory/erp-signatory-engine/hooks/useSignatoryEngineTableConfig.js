'use client';

import { useMemo } from 'react';
import {
  makeEntityLinkColumn,
  makeBadgeColumn,
  makeTextColumn,
  makeDateColumn,
} from '@/core';
import { SIGNATORY_ENGINE_CONFIG } from '../config/module.config';

export function useSignatoryEngineTableConfig({ companyId } = {}) {
  const columns = useMemo(
    () => [
      makeEntityLinkColumn({
        key: 'name',
        label: 'Engine Name',
        basePath: SIGNATORY_ENGINE_CONFIG.basePath,
        companyId,
        getLabel: (row) => row.name,
        getSubText: (row) => row.location_name || 'All Locations',
      }),
      makeBadgeColumn({
        key: 'task_type',
        label: 'Task Type',
        variant: 'primary',
        align: 'start',
      }),
      makeTextColumn({
        key: 'company_name',
        label: 'Company',
        weight: 'medium',
      }),
      makeDateColumn({
        key: 'created_at',
        label: 'Created',
      }),
    ],
    [companyId]
  );

  return { columns };
}

export default useSignatoryEngineTableConfig;
