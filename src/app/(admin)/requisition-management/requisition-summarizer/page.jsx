'use client';

import React, { useCallback, useEffect } from 'react';
import { Card, Col } from 'react-bootstrap';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AppButton,
  CrudWorkbenchPage,
  FEATURE_KEYS,
  IconifyIcon,
  UniversalDatePicker,
  guideAnchor,
  readEventValue,
  showToast,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import {
  REQUISITION_SUMMARIZER_CONFIG,
  TOP_SHEET_CONFIG,
} from './config/module.config';
import { DAILY_SITE_REQUISITIONS_CONFIG } from '../daily-site-requisitions/config/module.config';
import TopSheetTab from './components/TopSheetTab';
import SummarizerAnalyticsSection from './components/analytics/SummarizerAnalyticsSection';
import useSummarizerDate, {
  DAILY_SITE_REQUISITIONS_PATH,
  summarizerHref,
} from './hooks/useSummarizerFilters';
import { summarizerApi } from './utils/summarizerApi';

const SUMMARIZER_FEATURES = {
  [FEATURE_KEYS.TOP_SHEET]: TOP_SHEET_CONFIG.actions,
  [FEATURE_KEYS.DAILY_SITE_REQUISITIONS]: ['view'],
};

const SUMMARIZER_COMPANY_SCOPE = {
  utilsApi: () => summarizerApi.getSummaryHeaderUtils({ static: 'true' }),
  urlKey: 'company',
  autoSelectFirst: true,
  syncUrl: true,
  clearParamsOnChange: [],
  colProps: { xs: 12, md: 5, lg: 4 },
};

function TopSheetWorkbench() {
  const { date, setDate } = useSummarizerDate();

  const showAlert = useCallback((message, type = 'success') => {
    showToast(message, type);
  }, []);

  return (
    <CrudWorkbenchPage
      config={REQUISITION_SUMMARIZER_CONFIG}
      features={SUMMARIZER_FEATURES}
      companyScope={SUMMARIZER_COMPANY_SCOPE}
      className="container-fluid px-0 requisition-summarizer-page"
      filters={
        <Col xs={12} md={4} lg={3}>
          <UniversalDatePicker
            label="Requisition Date"
            value={date}
            onChange={(e) => setDate(readEventValue(e))}
            max="9999-12-31"
          />
        </Col>
      }
      toolbarActions={({ companyId, canByFeature }) => {
        const dsCan = canByFeature?.[DAILY_SITE_REQUISITIONS_CONFIG.featureName];
        if (!dsCan?.view) return null;
        return (
          <AppButton
            as={Link}
            href={summarizerHref(DAILY_SITE_REQUISITIONS_PATH, {
              companyId,
              date,
            })}
            variant="soft-secondary"
            size="sm"
            icon="solar:buildings-bold-duotone"
          >
            Daily Site Requisitions
          </AppButton>
        );
      }}
    >
      {({ companyId, canByFeature, isSuperUser }) => {
        const topSheetCan = canByFeature?.[TOP_SHEET_CONFIG.featureName] || {};
        const dsCan = canByFeature?.[DAILY_SITE_REQUISITIONS_CONFIG.featureName] || {};
        const permissions = {
          canView: Boolean(topSheetCan.view),
          canCreate: Boolean(topSheetCan.create),
          canUpdate: Boolean(topSheetCan.update),
          canDelete: Boolean(topSheetCan.delete),
          canAuditView: Boolean(topSheetCan.auditView),
          canAuditViewModel: Boolean(topSheetCan.auditViewModel),
          canExport: Boolean(
            topSheetCan.export || topSheetCan.excelExport || topSheetCan.excel_export
          ),
          isSuperUser: Boolean(isSuperUser),
        };

        if (!permissions.canView) {
          return (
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
                    You can open the summarizer, but you don&apos;t have view access to the Top
                    Sheet. Ask an administrator to grant it.
                  </p>
                </div>
              </Card.Body>
            </Card>
          );
        }

        return (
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
                  dsCan.view
                    ? summarizerHref(DAILY_SITE_REQUISITIONS_PATH, {
                        companyId,
                        date,
                      })
                    : null
                }
              />
            </div>
          </>
        );
      }}
    </CrudWorkbenchPage>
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

  return legacyDailySiteTab ? <LoadingComponent /> : <TopSheetWorkbench />;
}
