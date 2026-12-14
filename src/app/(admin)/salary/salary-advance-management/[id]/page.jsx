'use client';

import React, { useState, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { Alert, Col, Row } from 'react-bootstrap';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  CrudDetailsPage,
  formatCurrency,
  guideAnchor,
  openPdfPreview,
  showToast,
  useFeaturePermissions,
  useModal,
} from '@/core';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import DownloadApplicationButton from '@/components/application-templates/DownloadApplicationButton';
import DisbursementVouchersCard from '@/components/accounting/DisbursementVouchersCard';
import DisburseModal from '@/components/accounting/DisburseModal';
import PayrollDisbursementModal from '@/components/payroll/PayrollDisbursementModal';
import { advancePaymentSources } from '@/utils/paymentSourceApi';
import {
  sharedVoucherRefusal,
  voidErrorMessage,
  voidOutcomeMessage,
} from '@/utils/disbursementOutcome';
import { payrollDisbursementApi } from '@/app/(admin)/payroll/payroll-disbursement/utils/payrollDisbursementApi';
import { bankAdviceApi } from '@/utils/bankAdviceApi';

import { SALARY_ADVANCE_MANAGEMENT_CONFIG } from '../config/module.config';
import { SALARY_ADVANCE_DETAIL_CONFIG } from '../config/detail.config';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';
import EditSalaryAdvanceModal from '../modals/EditSalaryAdvanceModal';

export default function SalaryAdvanceDetailsPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const requestId = params?.id;
  const companyId = searchParams.get('company') || searchParams.get('company_id') || '';
  const { can: pageCan } = useFeaturePermissions(
    SALARY_ADVANCE_MANAGEMENT_CONFIG,
    SALARY_ADVANCE_MANAGEMENT_CONFIG.detailsPermissions
  );

  const {
    data: disbursements,
    isLoading: disbursementsLoading,
    error: disbursementsError,
    refetch: loadDisbursements,
  } = useQuery({
    queryKey: [SALARY_ADVANCE_MANAGEMENT_CONFIG.queryKey, 'disbursements', requestId],
    queryFn: () => salaryAdvanceApi.getDisbursements(requestId),
    enabled: Boolean(requestId && pageCan?.view),
  });

  const markAsPaidModal = useModal();
  const convertModal = useModal();
  const [markPaidLoading, setMarkPaidLoading] = useState(false);
  const [voiding, setVoiding] = useState(false);
  const [converting, setConverting] = useState(false);
  const [convertSettings, setConvertSettings] = useState(null);
  const [convertAdvices, setConvertAdvices] = useState([]);

  const refreshLinkedQueries = useCallback(async () => {
    await Promise.all([
      loadDisbursements(),
      queryClient.invalidateQueries({
        queryKey: [SALARY_ADVANCE_MANAGEMENT_CONFIG.queryKey, 'employee-stats', requestId],
      }),
    ]);
  }, [loadDisbursements, queryClient, requestId]);

  const handleConfirmMarkAsPaid = async (payload = {}, reload) => {
    setMarkPaidLoading(true);
    try {
      const res = await salaryAdvanceApi.disburse(requestId, payload);
      showToast(
        res?.voucher_no
          ? `Advance disbursed. Voucher ${res.voucher_no} posted.`
          : 'Salary advance disbursed successfully.',
        'success'
      );
      markAsPaidModal.hide();
      await Promise.all([refreshLinkedQueries(), reload()]);
    } catch (err) {
      showToast(err.message || 'Failed to disburse the advance.', 'danger');
    } finally {
      setMarkPaidLoading(false);
    }
  };

  const openConvert = async (record) => {
    const effectiveCompanyId = record?.company_id || record?.company || companyId;
    const conversion = record?.conversion?.available ? record.conversion : null;
    setConverting(true);
    try {
      const [settings, adviceData] = await Promise.all([
        payrollDisbursementApi.settings(effectiveCompanyId).catch(() => null),
        conversion?.run?.id
          ? bankAdviceApi.list({ payroll_run_id: conversion.run.id }).catch(() => [])
          : [],
      ]);
      setConvertSettings(settings);
      setConvertAdvices(Array.isArray(adviceData) ? adviceData : []);
      convertModal.show();
    } finally {
      setConverting(false);
    }
  };

  const handleConvert = async (payload, reload) => {
    setConverting(true);
    try {
      const res = await salaryAdvanceApi.convertToSalaryPayment(requestId, payload);
      showToast(
        res?.note || `Paid ${formatCurrency(res?.converted_amount)} as part of the salary.`,
        res?.note ? 'warning' : 'success'
      );
      convertModal.hide();
      await Promise.all([refreshLinkedQueries(), reload()]);
    } catch (err) {
      showToast(err.message || 'The conversion did not go through. Nothing was paid.', 'danger');
    } finally {
      setConverting(false);
    }
  };

  const handleVoidDisbursement = async (disbursementId, payload, reload) => {
    setVoiding(true);
    try {
      const res = await salaryAdvanceApi.voidDisbursement(disbursementId, payload);
      showToast(voidOutcomeMessage(res), 'success');
      await Promise.all([refreshLinkedQueries(), reload()]);
    } catch (err) {
      const shared = sharedVoucherRefusal(err);
      if (shared) return { sharedVoucher: shared };
      showToast(voidErrorMessage(err), 'danger');
    } finally {
      setVoiding(false);
    }
  };

  const handleDownloadStatement = useCallback(() => {
    if (!requestId) return;
    try {
      openPdfPreview({ path: salaryAdvanceApi.statementPdfPath(requestId) });
    } catch (err) {
      showToast(err.message || 'Could not open the advance statement.', 'danger');
    }
  }, [requestId]);

  return (
    <CrudDetailsPage
      config={SALARY_ADVANCE_MANAGEMENT_CONFIG}
      detailConfig={SALARY_ADVANCE_DETAIL_CONFIG}
      api={salaryAdvanceApi}
      EditModal={EditSalaryAdvanceModal}
      onUpdateSuccess={refreshLinkedQueries}
      onSignatorySuccess={refreshLinkedQueries}
      headerExtra={({ record, can }) => {
        const conversion = record?.conversion?.available ? record.conversion : null;
        return (
          <>
            {record?.can_mark_as_paid && can?.disburse && (
              <AppButton
                variant="soft-primary"
                size="sm"
                onClick={markAsPaidModal.show}
                icon="solar:card-send-broken"
                disabled={disbursementsLoading || Boolean(disbursementsError)}
                {...guideAnchor('salary-advance-management/detail.disburse')}
                title={
                  disbursementsError
                    ? `${disbursementsError?.message || disbursementsError} Reload the page to try again.`
                    : undefined
                }
              >
                Disburse
              </AppButton>
            )}

            {conversion && can?.disburse && (
              <AppButton
                variant="primary"
                size="sm"
                onClick={() => openConvert(record)}
                icon="solar:wallet-money-broken"
                loading={converting}
                {...guideAnchor('salary-advance-management/detail.convert')}
                title={`The ${conversion.run?.period} payroll is approved, so this advance is paid as part of that salary.`}
              >
                Convert to Salary Payment
              </AppButton>
            )}

            <AppButton
              variant="soft-secondary"
              size="sm"
              onClick={handleDownloadStatement}
              icon="solar:printer-broken"
              {...guideAnchor('salary-advance-management/detail.statement')}
            >
              Statement PDF
            </AppButton>

            <DownloadApplicationButton
              basePath={SALARY_ADVANCE_MANAGEMENT_CONFIG.apiBasePath}
              recordId={record?.id}
            />
          </>
        );
      }}
      beforeSections={({ record }) => {
        const conversion = record?.conversion?.available ? record.conversion : null;
        return (
          <>
            {conversion && (
              <Alert
                variant="info"
                className="d-flex flex-wrap align-items-center gap-2 fs-13"
                data-testid="conversion-banner"
              >
                <IconifyIcon icon="solar:info-circle-broken" className="fs-18 flex-shrink-0" />
                <span className="flex-grow-1">
                  The <strong>{conversion.run?.period}</strong> payroll ({conversion.run?.name}) was
                  approved before this advance was paid out, so it can no longer be disbursed and
                  recovered from that salary. It is paid as part of the salary instead:{' '}
                  <strong>{formatCurrency(conversion.amount)}</strong>
                  {Number(conversion.amount) < Number(conversion.undisbursed)
                    ? ` of the ${formatCurrency(conversion.undisbursed)} left, as that is all the salary still owes.`
                    : '.'}
                </span>
              </Alert>
            )}

            {record?.emergency_source && (
              <Alert
                variant="secondary"
                className="bg-body-tertiary border d-flex align-items-center gap-2 fs-13 py-2 mb-3 text-body"
              >
                <IconifyIcon
                  icon="solar:link-round-broken"
                  className="text-primary fs-18 flex-shrink-0"
                />
                <span>
                  Raised for{' '}
                  <Link href={`/salary/emergency-advance-payouts/${record.emergency_source.id}`}>
                    Emergency request #{record.emergency_source.id}
                  </Link>
                  <span className="text-muted ms-1">
                    ({record.emergency_source.pay_period_name},{' '}
                    {formatCurrency(record.emergency_source.amount)})
                  </span>
                </span>
              </Alert>
            )}
          </>
        );
      }}
      afterSections={({ record, can, reload }) => (
        <Row className="g-3 mb-3" {...guideAnchor('salary-advance-management/detail.vouchers')}>
          <Col md={12}>
            <DisbursementVouchersCard
              data={disbursements}
              companyId={record?.company_id || record?.company || companyId}
              loading={disbursementsLoading}
              title="Disbursement & Ledger Voucher"
              onVoid={(disbursementId, payload) =>
                handleVoidDisbursement(disbursementId, payload, reload)
              }
              voiding={voiding}
              canVoid={Boolean(can?.disburse)}
            />
          </Col>
        </Row>
      )}
      extraModals={({ record, reload }) => {
        const effectiveCompanyId = record?.company_id || record?.company || companyId;
        const employeeName =
          record?.employee_details?.employee_full_name || record?.employee_name || 'Salary Advance';
        const employeeId = record?.employee_details?.employee_id || record?.employee || '';
        const conversion = record?.conversion?.available ? record.conversion : null;
        const convertRows = conversion
          ? [
              {
                id: employeeId,
                employee_full_name: employeeName,
                is_paid: false,
                net_salary: conversion.run?.net_salary,
                amount_paid: conversion.run?.amount_paid,
                outstanding: conversion.amount,
                on_hold: false,
                hold_reason: '',
                location_name: record?.employee_details?.company_name || 'Unassigned',
                payment_method: '',
              },
            ]
          : [];

        return (
          <>
            {conversion && (
              <PayrollDisbursementModal
                show={convertModal.open}
                onHide={convertModal.hide}
                onSubmit={(payload) => handleConvert(payload, reload)}
                submitting={converting}
                title={`Pay advance as ${conversion.run?.period} salary`}
                employees={convertRows}
                roster={convertRows}
                initialSelection={convertRows.map((row) => row.id)}
                allowPartial={false}
                lockSelection
                companyId={effectiveCompanyId}
                settings={convertSettings}
                advices={convertAdvices}
              />
            )}

            <DisburseModal
              show={markAsPaidModal.open}
              onHide={markAsPaidModal.hide}
              onConfirm={(payload) => handleConfirmMarkAsPaid(payload, reload)}
              submitting={markPaidLoading}
              title="Disburse Salary Advance"
              defaultMethod="CASH"
              chooseChequePage
              recoveryNote="Payroll recovers what has been disbursed so far, from the recovery period on"
              companyId={effectiveCompanyId}
              sources={advancePaymentSources}
              subject={{
                outstanding: disbursements?.outstanding_to_disburse ?? record?.advance_amount,
                employeeName,
                employeeId,
              }}
            />
          </>
        );
      }}
    />
  );
}
