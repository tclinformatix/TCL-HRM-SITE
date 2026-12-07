'use client';

import React from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { mrpApi } from '@/components/production/productionApi';
import MrpRunModal from '@/components/production/MrpRunModal';
import { MRP_CONFIG } from './config/module.config';
import { useMrpTableConfig } from './hooks/useMrpTableConfig';

/** Saved MRP runs: each nets open demand against stock and incoming supply into a shortage list. */
export default function MrpPage() {
  const crud = useCrudList(MRP_CONFIG, mrpApi);
  const { columns } = useMrpTableConfig();

  return (
    <CrudListPage
      config={MRP_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={MrpRunModal}
      createModalProps={{
        companyId: crud.company,
      }}
    />
  );
}
