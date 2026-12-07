'use client';

import React, { useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Col, Row } from 'react-bootstrap';
import {
  ModuleGuard,
  PageTitle,
  showToast,
  useFeaturePermissions,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { RECEIPT_MANAGEMENT_CONFIG } from '../config/module.config';
import ReceiptDetail from '../components/ReceiptDetail';

const ReceiptDetailPage = () => {
  const { receiptId } = useParams();
  const searchParams = useSearchParams();
  const company = searchParams.get('company') || '';
  const router = useRouter();

  const { loading: permissionsLoading, can } = useFeaturePermissions(
    RECEIPT_MANAGEMENT_CONFIG,
    RECEIPT_MANAGEMENT_CONFIG.listPermissions
  );

  const handleBack = useCallback(() => {
    router.push(`/accounting/receipt-management${company ? `?company=${company}` : ''}`);
  }, [router, company]);

  if (permissionsLoading) {
    return (
      <LoadingComponent
        subName={RECEIPT_MANAGEMENT_CONFIG.subName}
        title="Receipt Details"
        message="Checking permissions..."
      />
    );
  }

  return (
    <ModuleGuard config={RECEIPT_MANAGEMENT_CONFIG} can={can} isLoading={false}>
      <PageTitle title="Receipt Details" />
      <Row>
        <Col xl={12}>
          <ReceiptDetail
            receiptId={receiptId}
            can={can}
            showAlert={showToast}
            onBack={handleBack}
          />
        </Col>
      </Row>
    </ModuleGuard>
  );
};

export default ReceiptDetailPage;
