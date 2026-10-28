'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useCrudList, CrudListPage } from '@/core';
import { MY_ENCASHMENT_REQUESTS_CONFIG } from './config/module.config';
import { employeeEncashmentApi } from './utils/employeeEncashmentApi';
import { useEmployeeEncashmentTableConfig } from './hooks/useEmployeeEncashmentTableConfig';
import CreateEncashmentRequestModal from './modals/CreateEncashmentRequestModal';
import EncashableSummaryBanner from './components/EncashableSummaryBanner';

/**
 * My Encashment Requests List Page
 * Implemented with universal CrudListPage (Archetype A):
 * - Declarative RBAC permission gating and TanStack Query integration
 * - Standard filter bar with cascading status and year filters via DROPDOWN_REGISTRY
 * - Autonomous CreateModal powered by @/core inputs and live payout calculation
 * - EncashableSummaryBanner displaying current earned leave eligibility
 */
export default function MyEncashmentRequestsPage() {
  const crud = useCrudList(MY_ENCASHMENT_REQUESTS_CONFIG, employeeEncashmentApi);
  const { columns } = useEmployeeEncashmentTableConfig({
    basePath: MY_ENCASHMENT_REQUESTS_CONFIG.basePath,
  });

  const [encashable, setEncashable] = useState(null);
  const [encashableLoading, setEncashableLoading] = useState(true);

  const loadEncashable = useCallback(async () => {
    setEncashableLoading(true);
    try {
      const res = await employeeEncashmentApi.getEncashable();
      setEncashable(res?.encashable || null);
    } catch (_) {
      setEncashable(null);
    } finally {
      setEncashableLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEncashable();
  }, [loadEncashable]);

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
    />
  );
}
