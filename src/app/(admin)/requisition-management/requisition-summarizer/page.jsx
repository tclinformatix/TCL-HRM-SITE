'use client';

import React, { useEffect, useMemo, useCallback } from 'react';
import { Card } from 'react-bootstrap';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ModuleGuard,
  PageTitle,
  AppButton,
  IconifyIcon,
  useFeaturePermissions,
  showToast,
  guideAnchor,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import {
  REQUISITION_SUMMARIZER_CONFIG,
  TOP_SHEET_CONFIG,
} from './config/module.config';
import { DAILY_SITE_REQUISITIONS_CONFIG } from '../daily-site-requisitions/config/module.config';
import TopSheetTab from './components/TopSheetTab';
import SummarizerFilterBar from './components/SummarizerFilterBar';
import SummarizerAnalyticsSection from './components/analytics/SummarizerAnalyticsSection';
import useSummarizerFilters, {
  DAILY_SITE_REQUISITIONS_PATH,
  summarizerHref,
} from './hooks/useSummarizerFilters';

function TopSheetView() {
  const filters = useSummarizerFilters();
  const { companyId, date } = filters;

  const { loading: sumPermLoading, can: summarizerCan } = useFeaturePermissions(
    REQUISITION_SUMMARIZER_CONFIG,
    ['view']
  );
  const {
    loading: topPermLoading,
    can: topSheetCan,
    isSuperUser,
  } = useFeaturePermissions(TOP_SHEET_CONFIG, TOP_SHEET_CONFIG.actions);
  const { loading: dsPermLoading, can: dsCan } = useFeaturePermissions(
    DAILY_SITE_REQUISITIONS_CONFIG,
    ['view']
  );

  const permissions = useMemo(
    () => ({
      canView: Boolean(topSheetCan?.view),
      canCreate: Boolean(topSheetCan?.create),
      canUpdate: Boolean(topSheetCan?.update),
      canDelete: Boolean(topSheetCan?.delete),
      canAuditView: Boolean(topSheetCan?.auditView),
      canAuditViewModel: Boolean(topSheetCan?.auditViewModel),
      canExport: Boolean(
        topSheetCan?.export || topSheetCan?.excelExport || topSheetCan?.excel_export
      ),
      isSuperUser: Boolean(isSuperUser),
    }),
    [topSheetCan, isSuperUser]
  );

  const showAlert = useCallback((message, type = 'success') => {
    showToast(message, type);
  }, []);

  const dailySiteLink = dsCan?.view ? (
    <AppButton
      as={Link}
      href={summarizerHref(DAILY_SITE_REQUISITIONS_PATH, { companyId, date })}
      variant="soft-secondary"
      size="sm"
      icon="solar:buildings-bold-duotone"
    >
      Daily Site Requisitions
    </AppButton>
  ) : null;

  return (
    <ModuleGuard
      config={REQUISITION_SUMMARIZER_CONFIG}
      can={summarizerCan}
      loading={sumPermLoading || topPermLoading || dsPermLoading}
    >
      <div className="container-fluid px-0 requisition-summarizer-page">
        <PageTitle title={REQUISITION_SUMMARIZER_CONFIG.title} />
        <div {...guideAnchor('requisition-summarizer.filters')}>
          <SummarizerFilterBar filters={filters} aside={dailySiteLink} />
        </div>

        {permissions.canView ? (
          <>
            <div {...guideAnchor('requisition-summarizer.analytics')}>
              <SummarizerAnalyticsSection companyId={companyId} date={date} />
            </div>
            <div {...guideAnchor('requisition-summarizer.top_sheet')}>
              <TopSheetTab
                companyId={companyId}
                date={date}
                permissions={permissions}
                showAlert={showAlert}
                dailySiteHref={
                  dailySiteLink
                    ? summarizerHref(DAILY_SITE_REQUISITIONS_PATH, { companyId, date })
                    : null
                }
              />
            </div>
          </>
        ) : (
          <Card className="rs-card">
            <Card.Body>
              <div className="rs-state-box">
                <div className="rs-state-icon-container">
                  <IconifyIcon
                    icon="solar:lock-keyhole-minimalistic-bold-duotone"
                    className="fs-36"
                  />
                </div>
                <h5 className="rs-state-title">Top Sheet access required</h5>
                <p className="rs-state-desc">
                  You can open the summarizer, but you don&apos;t have view access to the Top Sheet.
                  Ask an administrator to grant it.
                </p>
              </div>
            </Card.Body>
          </Card>
        )}
      </div>
    </ModuleGuard>
  );
}

export default function RequisitionSummarizerPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const legacyDailySiteTab = searchParams.get('tab') === 'daily-site-requisitions';

  useEffect(() => {
    if (!legacyDailySiteTab) return;
    const params = new URLSearchParams(searchParams.toString());
    params.delete('tab');
    router.replace(`${DAILY_SITE_REQUISITIONS_PATH}?${params.toString()}`);
  }, [legacyDailySiteTab, searchParams, router]);

  return legacyDailySiteTab ? <LoadingComponent /> : <TopSheetView />;
}
