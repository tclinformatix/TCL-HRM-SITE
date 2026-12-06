'use client';

import { useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { CrudListPage, useCrudList } from '@/core';
import { physicalCountApi } from '../utils/physicalCountApi';
import { PHYSICAL_COUNT_CONFIG } from '../../physical-count/config/module.config';
import { usePhysicalCountTableConfig } from '../hooks/usePhysicalCountTableConfig';
import PhysicalCountCreateModal from './PhysicalCountCreateModal';

export function PhysicalCountTab() {
  const router = useRouter();
  const crud = useCrudList(PHYSICAL_COUNT_CONFIG, physicalCountApi);
  const { columns } = usePhysicalCountTableConfig();

  const navigateToDetail = useCallback(
    (row) => {
      if (!row?.id) return;
      router.push(
        `/inventory-management/physical-count/${row.id}${
          crud.company ? `?company=${encodeURIComponent(crud.company)}` : ''
        }`
      );
    },
    [router, crud.company]
  );

  const actions = useMemo(
    () => [
      { key: 'view', onClick: navigateToDetail },
      { key: 'history' },
    ],
    [navigateToDetail]
  );

  return (
    <CrudListPage
      title={false}
      config={PHYSICAL_COUNT_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      titleIcon="solar:checklist-broken"
      tableTitle="All Physical Counts"
      CreateModal={PhysicalCountCreateModal}
      createModalProps={{ companyId: crud.company }}
      createLabel="Create Physical Count"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        onRowClick: navigateToDetail,
        selectCompanyText: 'Select a company to load physical count records.',
      }}
    />
  );
}

export default PhysicalCountTab;
