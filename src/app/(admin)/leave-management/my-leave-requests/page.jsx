'use client';

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import {
  useCrudList,
  CrudListPage,
  CrudTabs,
  useModal,
  useUrlFilter,
  showToast,
  applyServerErrors,
} from '@/core';
import { MY_LEAVE_REQUESTS_CONFIG } from './config/module.config';
import { myLeaveRequestApi } from './utils/myLeaveRequestApi';
import { useMyLeaveRequestTableConfig } from './hooks/useMyLeaveRequestTableConfig';

const CreateLeaveRequestModal = dynamic(
  () => import('./modals/CreateLeaveRequestModal'),
  { ssr: false }
);
const LeaveBalanceTab = dynamic(
  () => import('./components/LeaveBalanceTab'),
  { ssr: false }
);

/**
 * My Leave Requests List Page
 * Implemented with universal ModuleGuard, CrudTabs, and CrudListPage (Archetype A):
 * - Top-level RBAC protection across all tabs (including ?tab=balance)
 * - Stable JSX elements inside CrudTabs (no unmount/remount loops on re-render)
 * - Deep-link support for ?action=apply
 */
export default function MyLeaveRequestsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();
  const queryClient = useQueryClient();

  const crud = useCrudList(MY_LEAVE_REQUESTS_CONFIG, myLeaveRequestApi);
  const { columns } = useMyLeaveRequestTableConfig({
    basePath: MY_LEAVE_REQUESTS_CONFIG.basePath,
    companyId: crud.company,
  });

  // Support external deep-link ?action=apply (e.g. from Nexora AI / Workspace quick actions)
  const deepLinkApplyModal = useModal();
  const [deepLinkSubmitting, setDeepLinkSubmitting] = useState(false);
  const actionParam = searchParams.get('action');

  useEffect(() => {
    if (actionParam === 'apply' && !crud.permissionsLoading && crud.can?.create) {
      deepLinkApplyModal.show();
      patchUrl({ action: undefined });
    }
  }, [actionParam, crud.permissionsLoading, crud.can?.create, deepLinkApplyModal, patchUrl]);

  const handleDeepLinkCreate = async (payload, form) => {
    setDeepLinkSubmitting(true);
    try {
      const res = await myLeaveRequestApi.create(payload);
      showToast(res?.detail || res?.message || 'Leave request created successfully.', 'success');
      deepLinkApplyModal.hide();
      queryClient.invalidateQueries({ queryKey: [MY_LEAVE_REQUESTS_CONFIG.queryKey] });
      const newId = res?.id || res?.data?.id || res?.pk;
      if (newId) {
        const companyQuery = crud.company ? `?company_id=${crud.company}` : '';
        router.push(`${MY_LEAVE_REQUESTS_CONFIG.basePath}/${newId}${companyQuery}`);
      } else {
        crud.refetch();
      }
    } catch (err) {
      const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
      if (!mapped) {
        showToast(err?.detail || err?.message || 'Failed to create leave request.', 'danger');
      }
    } finally {
      setDeepLinkSubmitting(false);
    }
  };

  // Pass JSX elements (NOT inline component factories) so CrudTabs reconciles in-place without unmounting
  const tabs = useMemo(
    () => [
      {
        key: 'requests',
        label: 'My Requests',
        icon: 'solar:document-text-broken',
        guideAnchor: 'my-leave-requests.tab.requests',
        badge: crud.pagination?.totalRecords,
        component: (
          <CrudListPage
            crud={crud}
            columns={columns}
            title={false}
            CreateModal={CreateLeaveRequestModal}
          />
        ),
      },
      {
        key: 'balance',
        label: 'Leave Balance',
        icon: 'solar:wallet-money-broken',
        guideAnchor: 'my-leave-requests.tab.balance',
        component: <LeaveBalanceTab company={crud.company} />,
      },
    ],
    [crud, columns]
  );

  return (
    <ModuleGuard
      config={MY_LEAVE_REQUESTS_CONFIG}
      can={crud.can}
      loading={crud.permissionsLoading || crud.companyLoading}
      apiError={crud.apiError}
    >
      <div className="my-leave-requests-page">
        <PageTitle title={MY_LEAVE_REQUESTS_CONFIG.title} />
        <CrudTabs
          tabs={tabs}
          tabKey="tab"
          defaultTab="requests"
          cardWrapper={false}
          bodyClassName="pt-2"
        />
      </div>

      {crud.can?.create && deepLinkApplyModal.open && (
        <CreateLeaveRequestModal
          show={deepLinkApplyModal.open}
          onHide={deepLinkApplyModal.hide}
          onSubmit={handleDeepLinkCreate}
          submitting={deepLinkSubmitting}
          preselectedCompany={crud.company}
        />
      )}
    </ModuleGuard>
  );
}
