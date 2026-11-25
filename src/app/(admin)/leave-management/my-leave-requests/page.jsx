'use client';

import React, { useMemo } from 'react';
import {
  useCrudList,
  CrudListPage,
  CrudTabs,
} from '@/core';
import { MY_LEAVE_REQUESTS_CONFIG } from './config/module.config';
import { myLeaveRequestApi } from './utils/myLeaveRequestApi';
import { useMyLeaveRequestTableConfig } from './hooks/useMyLeaveRequestTableConfig';
import CreateLeaveRequestModal from './modals/CreateLeaveRequestModal';
import LeaveBalanceTab from './components/LeaveBalanceTab';

/**
 * My Leave Requests List Page
 * Implemented with universal CrudListPage and CrudTabs (Archetype A):
 * - Seamless tab navigation between "My Requests" and "Leave Balance"
 * - Declarative RBAC permission gating and TanStack Query integration
 * - Standard filter bar with cascading company, policy, and globalized date filters
 * - Modern CreateModal powered by @/core inputs and autonomous company context
 */
export default function MyLeaveRequestsPage() {
  const crud = useCrudList(MY_LEAVE_REQUESTS_CONFIG, myLeaveRequestApi);
  const { columns } = useMyLeaveRequestTableConfig({ basePath: MY_LEAVE_REQUESTS_CONFIG.basePath });

  const tabs = useMemo(
    () => [
      {
        key: 'requests',
        label: 'My Requests',
        icon: 'solar:document-text-broken',
        guideAnchor: 'my-leave-requests.tab.requests',
        badge: crud.totalCount,
        component: () => (
          <CrudListPage
            crud={crud}
            columns={columns}
            CreateModal={CreateLeaveRequestModal}
          />
        ),
      },
      {
        key: 'balance',
        label: 'Leave Balance',
        icon: 'solar:wallet-money-broken',
        guideAnchor: 'my-leave-requests.tab.balance',
        component: () => <LeaveBalanceTab company={crud.company} />,
      },
    ],
    [crud, columns]
  );

  return (
    <div className="my-leave-requests-page">
      <CrudTabs
        tabs={tabs}
        tabKey="tab"
        defaultTab="requests"
        cardWrapper={false}
        bodyClassName="pt-2"
      />
    </div>
  );
}
