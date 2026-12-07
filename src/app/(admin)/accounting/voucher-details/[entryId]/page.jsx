'use client';

import React, { useCallback, useMemo } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  BackButton,
  ModuleGuard,
  PageTitle,
  showToast,
  useFeaturePermissions,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { VOUCHER_MANAGEMENT_CONFIG } from '../../voucher-management/config/module.config';
import JournalDetailsTab from './component/JournalDetailsTab';

const JournalDetailsPage = () => {
  const { entryId } = useParams();
  const searchParams = useSearchParams();
  const companyId = searchParams.get('comp') || null;
  const router = useRouter();

  const { loading: permissionsLoading, can } = useFeaturePermissions(
    VOUCHER_MANAGEMENT_CONFIG,
    VOUCHER_MANAGEMENT_CONFIG.listPermissions
  );

  const resolvedCan = useMemo(
    () => ({
      ...can,
      reverse: can.override ?? can.reverse ?? can.update,
      bulkUpload: can.bulkUpload ?? can.bulk_upload,
    }),
    [can]
  );

  const showAlert = useCallback((message, type = 'success') => {
    showToast(message, type);
  }, []);

  const handleBack = useCallback(() => {
    const from = searchParams.get('from');
    const issueId = searchParams.get('issueId');
    const company = searchParams.get('company') || '';
    if ((from === 'material-issue' || issueId) && issueId) {
      router.push(`/inventory-management/material-issue/${issueId}?company=${company}`);
    } else {
      router.replace('/accounting/voucher-management');
    }
  }, [router, searchParams]);

  if (permissionsLoading) {
    return (
      <LoadingComponent
        subName={VOUCHER_MANAGEMENT_CONFIG.subName}
        title="Voucher Details"
        message="Checking permissions..."
      />
    );
  }

  if (!entryId) {
    return (
      <>
        <BackButton />
        <LoadingComponent subName="Accounting" title="Voucher Details" message="Invalid entry..." />
      </>
    );
  }

  return (
    <ModuleGuard config={VOUCHER_MANAGEMENT_CONFIG} can={can} isLoading={false}>
      <PageTitle title="Voucher Details" />
      <JournalDetailsTab
        can={resolvedCan}
        entryId={entryId}
        compId={companyId}
        onBack={handleBack}
        showAlert={showAlert}
      />
    </ModuleGuard>
  );
};

export default JournalDetailsPage;
