'use client';

import React, { useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  ModuleGuard,
  PageTitle,
  AppButton,
  useFeaturePermissions,
  showToast,
  guideAnchor,
} from '@/core';
import { DAILY_SITE_REQUISITIONS_CONFIG } from './config/module.config';
import { REQUISITION_SUMMARIZER_CONFIG } from '../requisition-summarizer/config/module.config';
import DailySiteRequisitionsTab from '../requisition-summarizer/components/DailySiteRequisitionsTab';
import SummarizerFilterBar from '../requisition-summarizer/components/SummarizerFilterBar';
import useSummarizerFilters, {
  SUMMARIZER_PATH,
  summarizerHref,
} from '../requisition-summarizer/hooks/useSummarizerFilters';

export default function DailySiteRequisitionsPage() {
  const filters = useSummarizerFilters();
  const { companyId, date } = filters;

  const {
    loading: permLoading,
    can: dsCan,
    isSuperUser,
  } = useFeaturePermissions(
    DAILY_SITE_REQUISITIONS_CONFIG,
    DAILY_SITE_REQUISITIONS_CONFIG.actions
  );
  const { loading: summarizerPermLoading, can: summarizerCan } = useFeaturePermissions(
    REQUISITION_SUMMARIZER_CONFIG,
    ['view']
  );

  const permissions = useMemo(
    () => ({
      canView: Boolean(dsCan?.view),
      canCreate: Boolean(dsCan?.create),
      canUpdate: Boolean(dsCan?.update),
      canDelete: Boolean(dsCan?.delete),
      canAuditView: Boolean(dsCan?.auditView),
      canAuditViewModel: Boolean(dsCan?.auditViewModel),
      canExport: Boolean(dsCan?.export || dsCan?.excelExport || dsCan?.excel_export),
      isSuperUser: Boolean(isSuperUser),
    }),
    [dsCan, isSuperUser]
  );

  const showAlert = useCallback((message, type = 'success') => {
    showToast(message, type);
  }, []);

  const summarizerLink = summarizerCan?.view ? (
    <AppButton
      as={Link}
      href={summarizerHref(SUMMARIZER_PATH, { companyId, date })}
      variant="soft-primary"
      size="sm"
      icon="solar:magic-stick-3-bold-duotone"
    >
      Requisition Summarizer
    </AppButton>
  ) : null;

  return (
    <ModuleGuard
      config={DAILY_SITE_REQUISITIONS_CONFIG}
      can={dsCan}
      loading={permLoading || summarizerPermLoading}
    >
      <div className="container-fluid px-0 requisition-summarizer-page">
        <PageTitle title={DAILY_SITE_REQUISITIONS_CONFIG.title} />
        <div {...guideAnchor('daily-site-requisitions.filters')}>
          <SummarizerFilterBar filters={filters} aside={summarizerLink} />
        </div>
        <div {...guideAnchor('daily-site-requisitions.list')}>
          <DailySiteRequisitionsTab
            companyId={companyId}
            date={date}
            permissions={permissions}
            showAlert={showAlert}
          />
        </div>
      </div>
    </ModuleGuard>
  );
}
