'use client';

import React from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { overheadTrueUpApi } from '@/components/production/productionApi';
import TrueUpModal from '@/components/production/TrueUpModal';
import { OVERHEAD_TRUE_UP_CONFIG } from './config/module.config';
import { useOverheadTrueUpTableConfig } from './hooks/useOverheadTrueUpTableConfig';

/** Month-end comparison of plant spend with absorbed conversion, one run per fiscal period. */
export default function OverheadTrueUpPage() {
  const crud = useCrudList(OVERHEAD_TRUE_UP_CONFIG, overheadTrueUpApi);
  const { columns } = useOverheadTrueUpTableConfig();

  return (
    <CrudListPage
      config={OVERHEAD_TRUE_UP_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={TrueUpModal}
      createModalProps={{
        companyId: crud.company,
      }}
    />
  );
}
