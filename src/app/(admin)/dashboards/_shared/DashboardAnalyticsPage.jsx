'use client';

import React, { Suspense } from 'react';
import DashboardShell from '@/components/dashboard/workspace/DashboardShell';
import renderTab from '@/components/dashboard/workspace/renderTab';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { ModuleGuard, useFeaturePermissions } from '@/core';

const VIEW_ACTIONS = ['view'];

/**
 * Shared Enterprise Core wrapper for all Dashboard Analytics routes.
 *
 * Replaces legacy `PageAccessGuard` with declarative `ModuleGuard` +
 * `useFeaturePermissions(config)` while preserving the `Suspense` boundary
 * needed by `DashboardShell` (`useSearchParams`).
 */
export default function DashboardAnalyticsPage({ config }) {
  const { can, loading } = useFeaturePermissions(config, VIEW_ACTIONS);

  return (
    <ModuleGuard config={config} can={can} loading={loading}>
      <Suspense
        fallback={
          <LoadingComponent
            subName={config.subName}
            title={config.title}
            message={config.loadingMessage || 'Loading analytics…'}
          />
        }
      >
        <DashboardShell
          renderTab={renderTab}
          lockedTab={config.lockedTab}
          title={config.title}
          {...(config.approvalsPlacement ? { approvalsPlacement: config.approvalsPlacement } : {})}
        />
      </Suspense>
    </ModuleGuard>
  );
}
