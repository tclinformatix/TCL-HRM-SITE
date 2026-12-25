'use client';

import { useMemo } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { workCenterApi } from '@/components/production/productionApi';
import WorkCenterModal from '@/components/production/WorkCenterModal';
import { WORK_CENTERS_CONFIG } from './config/module.config';
import { useWorkCenterTableConfig } from './hooks/useWorkCenterTableConfig';

export default function WorkCentersPage() {
  const crud = useCrudList(WORK_CENTERS_CONFIG, workCenterApi);
  const { columns } = useWorkCenterTableConfig();

  const createModalProps = useMemo(
    () => (crud.company ? { company: crud.company } : {}),
    [crud.company]
  );

  return (
    <CrudListPage
      config={WORK_CENTERS_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={WorkCenterModal}
      createModalProps={createModalProps}
    />
  );
}
