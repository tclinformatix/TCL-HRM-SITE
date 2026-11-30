'use client';

import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useCrudList, CrudListPage } from '@/core';
import { MY_ENCASHMENT_REQUESTS_CONFIG } from './config/module.config';
import { employeeEncashmentApi } from './utils/employeeEncashmentApi';
import { useEmployeeEncashmentTableConfig } from './hooks/useEmployeeEncashmentTableConfig';
import CreateEncashmentRequestModal from './modals/CreateEncashmentRequestModal';
import EncashableSummaryBanner from './components/EncashableSummaryBanner';

/**
 * My Encashment Requests List Page
 * Implemented with universal CrudListPage (Archetype A):
 * - Self-service endpoint (requireCompany: false)
 * - Permission-gated TanStack Query for encashment eligibility summary
 * - Shares fetched encashable summary with CreateEncashmentRequestModal via createModalProps
 */
export default function MyEncashmentRequestsPage() {
  const crud = useCrudList(MY_ENCASHMENT_REQUESTS_CONFIG, employeeEncashmentApi, {
    requireCompany: false,
  });
  const { columns } = useEmployeeEncashmentTableConfig({
    basePath: MY_ENCASHMENT_REQUESTS_CONFIG.basePath,
  });

  const { data: encashableData, isLoading: encashableLoading } = useQuery({
    queryKey: [MY_ENCASHMENT_REQUESTS_CONFIG.queryKey, 'encashable'],
    queryFn: async () => {
      const res = await employeeEncashmentApi.getEncashable();
      return res?.encashable || null;
    },
    enabled: Boolean(crud.can?.view),
    staleTime: 30 * 1000,
  });

  const encashable = encashableData || null;
  const createModalProps = useMemo(
    () => ({ encashable, encashableLoading }),
    [encashable, encashableLoading]
  );

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      beforeTable={
        <EncashableSummaryBanner
          encashable={encashable}
          loading={encashableLoading}
        />
      }
      CreateModal={CreateEncashmentRequestModal}
      createModalProps={createModalProps}
    />
  );
}
