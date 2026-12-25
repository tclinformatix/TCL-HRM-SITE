'use client';

import React, { useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  AppButton,
  CrudDetailsPage,
  formatCurrency,
  guideAnchor,
  showToast,
  useModal,
} from '@/core';
import PayrollBreakdownView from '@/components/payroll/PayrollBreakdownView';
import EarlyPayoutAutoClosedNotice from '@/components/payroll/EarlyPayoutAutoClosedNotice';

import { EMPLOYEE_EARLY_PAYOUTS_CONFIG } from '../config/module.config';
import { EMPLOYEE_EARLY_PAYOUT_DETAIL_CONFIG } from '../config/detail.config';
import { earlyPayoutApi } from '../utils/earlyPayoutApi';
import EditEarlyPayoutModal from '../modals/EditEarlyPayoutModal';

export default function EmployeeEarlyPayoutDetailsPage() {
  const params = useParams();
  const queryClient = useQueryClient();
  const id = params?.id;

  const markAsPaidModal = useModal();
  const [submittingMarkAsPaid, setSubmittingMarkAsPaid] = useState(false);

  const handleMarkAsPaid = async (record, reload) => {
    const targetId = record?.id || id;
    if (!targetId) return;
    setSubmittingMarkAsPaid(true);
    try {
      await earlyPayoutApi.markAsPaid(targetId);
      showToast('Early payout marked as paid.', 'success');
      markAsPaidModal.hide();
      queryClient.invalidateQueries({ queryKey: [EMPLOYEE_EARLY_PAYOUTS_CONFIG.queryKey] });
      await reload();
    } catch (err) {
      showToast(err.message || 'Failed to mark early payout as paid.', 'danger');
    } finally {
      setSubmittingMarkAsPaid(false);
    }
  };

  const handleDownloadPdf = async (record) => {
    const targetId = record?.id || id;
    if (!targetId) return;
    try {
      await earlyPayoutApi.downloadPdf(
        targetId,
        `early_payout_${record?.employee_id || targetId}.pdf`
      );
      showToast('Application PDF downloaded.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to download application PDF.', 'danger');
    }
  };

  return (
    <CrudDetailsPage
      config={EMPLOYEE_EARLY_PAYOUTS_CONFIG}
      detailConfig={EMPLOYEE_EARLY_PAYOUT_DETAIL_CONFIG}
      api={earlyPayoutApi}
      EditModal={EditEarlyPayoutModal}
      headerExtra={({ record, can }) => (
        <>
          {record?.can_mark_as_paid && can?.markAsPay && (
            <AppButton
              variant="success"
              size="sm"
              icon="solar:check-read-broken"
              loading={submittingMarkAsPaid}
              onClick={markAsPaidModal.show}
              {...guideAnchor('employee-payroll-payment-collection-request/detail.mark-paid')}
            >
              Mark as Paid
            </AppButton>
          )}
          {record?.can_export && (
            <AppButton
              variant="outline-secondary"
              size="sm"
              icon="solar:file-download-broken"
              onClick={() => handleDownloadPdf(record)}
              {...guideAnchor('employee-payroll-payment-collection-request/detail.pdf')}
            >
              Download PDF
            </AppButton>
          )}
        </>
      )}
      beforeSections={({ record }) => <EarlyPayoutAutoClosedNotice record={record} />}
      afterSections={({ record }) => (
        <Row
          className="g-3 mb-3"
          {...guideAnchor('employee-payroll-payment-collection-request/detail.breakdown')}
        >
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
      extraModals={({ record, reload }) => (
        <ActionConfirmModal
          show={markAsPaidModal.open}
          onHide={markAsPaidModal.hide}
          onConfirm={() => handleMarkAsPaid(record, reload)}
          actionName="Mark as Paid"
          variant="success"
          icon="solar:check-read-broken"
          message={`Are you sure you want to mark this early payout of ${formatCurrency(record?.amount)} for ${record?.employee_name || record?.employee_id} as paid?`}
          loading={submittingMarkAsPaid}
        />
      )}
    />
  );
}
