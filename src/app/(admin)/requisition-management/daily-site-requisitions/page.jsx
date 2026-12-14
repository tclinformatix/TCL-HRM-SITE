'use client';

import React, { useCallback } from 'react';
import { Col } from 'react-bootstrap';
import Link from 'next/link';
import {
  AppButton,
  CrudWorkbenchPage,
  FEATURE_KEYS,
  UniversalDatePicker,
  guideAnchor,
  readEventValue,
  showToast,
} from '@/core';
import { DAILY_SITE_REQUISITIONS_CONFIG } from './config/module.config';
import { REQUISITION_SUMMARIZER_CONFIG } from '../requisition-summarizer/config/module.config';
import DailySiteRequisitionsTab from '../requisition-summarizer/components/DailySiteRequisitionsTab';
import useSummarizerDate, {
  SUMMARIZER_PATH,
  summarizerHref,
} from '../requisition-summarizer/hooks/useSummarizerFilters';
import { summarizerApi } from '../requisition-summarizer/utils/summarizerApi';

const DAILY_SITE_FEATURES = {
  [FEATURE_KEYS.REQUISITION_SUMMARIZER]: ['view'],
};

const DAILY_SITE_COMPANY_SCOPE = {
  utilsApi: () => summarizerApi.getSummaryHeaderUtils({ static: 'true' }),
  urlKey: 'company',
  autoSelectFirst: true,
  syncUrl: true,
  clearParamsOnChange: [],
  colProps: { xs: 12, md: 5, lg: 4 },
};

export default function DailySiteRequisitionsPage() {
  const { date, setDate } = useSummarizerDate();

  const showAlert = useCallback((message, type = 'success') => {
    showToast(message, type);
  }, []);

  return (
    <CrudWorkbenchPage
      config={DAILY_SITE_REQUISITIONS_CONFIG}
      features={DAILY_SITE_FEATURES}
      companyScope={DAILY_SITE_COMPANY_SCOPE}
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
        const summarizerCan = canByFeature?.[REQUISITION_SUMMARIZER_CONFIG.featureName];
        if (!summarizerCan?.view) return null;
        return (
          <AppButton
            as={Link}
            href={summarizerHref(SUMMARIZER_PATH, { companyId, date })}
            variant="soft-primary"
            size="sm"
            icon="solar:magic-stick-3-bold-duotone"
          >
            Requisition Summarizer
          </AppButton>
        );
      }}
    >
      {({ companyId, can, isSuperUser }) => {
        const permissions = {
          canView: Boolean(can?.view),
          canCreate: Boolean(can?.create),
          canUpdate: Boolean(can?.update),
          canDelete: Boolean(can?.delete),
          canAuditView: Boolean(can?.auditView),
          canAuditViewModel: Boolean(can?.auditViewModel),
          canExport: Boolean(can?.export || can?.excelExport || can?.excel_export),
          isSuperUser: Boolean(isSuperUser),
        };

        return (
          <div {...guideAnchor('daily-site-requisitions.list')}>
            <DailySiteRequisitionsTab
              companyId={companyId}
              date={date}
              permissions={permissions}
              showAlert={showAlert}
            />
          </div>
        );
      }}
    </CrudWorkbenchPage>
  );
}
