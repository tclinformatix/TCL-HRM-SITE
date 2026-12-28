'use client';

import React from 'react';
import { Col, Row } from 'react-bootstrap';
import { useParams } from 'next/navigation';
import { AppButton, CrudDetailsPage, guideAnchor, showToast } from '@/core';
import PayrollBreakdownView from '@/components/payroll/PayrollBreakdownView';
import EarlyPayoutAutoClosedNotice from '@/components/payroll/EarlyPayoutAutoClosedNotice';

import { MY_EARLY_PAYOUTS_CONFIG } from '../config/module.config';
import { MY_EARLY_PAYOUT_DETAIL_CONFIG } from '../config/detail.config';
import { myEarlyPayoutApi } from '../utils/myEarlyPayoutApi';
import EditMyEarlyPayoutModal from '../modals/EditMyEarlyPayoutModal';

export default function MyEarlyPayoutDetailsPage() {
  const params = useParams();
  const id = params?.id;

  const handleOpenPdf = (record) => {
    const targetId = record?.id || id;
    if (!targetId) return;
    try {
      myEarlyPayoutApi.openPdf(targetId);
      showToast('Application PDF opened in a new tab.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to open the application PDF.', 'danger');
    }
  };

  return (
    <CrudDetailsPage
      config={MY_EARLY_PAYOUTS_CONFIG}
      detailConfig={MY_EARLY_PAYOUT_DETAIL_CONFIG}
      api={myEarlyPayoutApi}
      EditModal={EditMyEarlyPayoutModal}
      headerExtra={({ record }) =>
        record?.can_export ? (
          <AppButton
            variant="outline-secondary"
            size="sm"
            icon="solar:file-download-broken"
            onClick={() => handleOpenPdf(record)}
            {...guideAnchor('my-payroll-payment-collection/detail.pdf')}
          >
            View PDF
          </AppButton>
        ) : null
      }
      beforeSections={({ record }) => <EarlyPayoutAutoClosedNotice record={record} />}
      afterSections={({ record }) => (
        <Row className="g-3 mb-3" {...guideAnchor('my-payroll-payment-collection/detail.breakdown')}>
          <Col xl={12}>
            <PayrollBreakdownView
              breakdown={record?.payroll_breakdown}
              payrollRunName={
                record?.payroll_run_name ||
                (record?.payroll_run ? `Run #${record.payroll_run}` : '')
              }
              payPeriodName={record?.pay_period_name}
              amount={record?.amount}
            />
          </Col>
        </Row>
      )}
    />
  );
}
