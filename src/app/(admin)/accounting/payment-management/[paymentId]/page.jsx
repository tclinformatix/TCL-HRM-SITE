'use client';

import React, { useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Card, CardBody, Col, Row } from 'react-bootstrap';
import {
  ModuleGuard,
  PageTitle,
  showToast,
  useFeaturePermissions,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { PAYMENT_MANAGEMENT_CONFIG } from '../config/module.config';
import PaymentDetail from '../components/PaymentDetail';

const PaymentDetailPage = () => {
  const { paymentId } = useParams();
  const searchParams = useSearchParams();
  const company = searchParams.get('company') || '';
  const router = useRouter();

  const { loading: permissionsLoading, can } = useFeaturePermissions(
    PAYMENT_MANAGEMENT_CONFIG,
    PAYMENT_MANAGEMENT_CONFIG.listPermissions
  );

  const handleBack = useCallback(() => {
    router.push(`/accounting/payment-management${company ? `?company=${company}` : ''}`);
  }, [router, company]);

  if (permissionsLoading) {
    return (
      <LoadingComponent
        subName={PAYMENT_MANAGEMENT_CONFIG.subName}
        title="Payment Details"
        message="Checking permissions..."
      />
    );
  }

  return (
    <ModuleGuard config={PAYMENT_MANAGEMENT_CONFIG} can={can} isLoading={false}>
      <PageTitle title="Payment Details" />
      <Row>
        <Col xl={12}>
          <Card>
            <CardBody className="p-0">
              <PaymentDetail
                paymentId={paymentId}
                can={can}
                showAlert={showToast}
                onBack={handleBack}
              />
            </CardBody>
          </Card>
        </Col>
      </Row>
    </ModuleGuard>
  );
};

export default PaymentDetailPage;
