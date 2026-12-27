'use client';

import React, { useState, useCallback } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { Col, Row } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';

import {
  CrudDetailsPage,
  useFeaturePermissions,
  useModal,
  AppButton,
  showToast,
  openPdfPreview,
  guideAnchor,
} from '@/core';

// Module Configuration & API
import { LOAN_MANAGEMENT_CONFIG } from '../config/module.config';
import { LOAN_MANAGEMENT_DETAIL_CONFIG } from '../config/detail.config';
import { loanApi } from '../utils/loanApi';

// Accounting & Modals
import DisbursementVouchersCard from '@/components/accounting/DisbursementVouchersCard';
import DisburseModal from '@/components/accounting/DisburseModal';
import DownloadApplicationButton from '@/components/application-templates/DownloadApplicationButton';
import EditLoanModal from '../modals/EditLoanModal';
import LoanSettlementsCard from '../../loan-repayments/components/LoanSettlementsCard';
import SettleLoanButton from '../../loan-repayments/components/SettleLoanButton';
import { loanSettlementApi } from '../../loan-repayments/utils/loanRepaymentApi';
import { LOAN_SETTLEMENT_CONFIG } from '../../loan-repayments/config/module.config';
import { loanPaymentSources } from '@/utils/paymentSourceApi';
import {
  sharedVoucherRefusal,
  voidErrorMessage,
  voidOutcomeMessage,
} from '@/utils/disbursementOutcome';

export default function LoanDetailsPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const requestId = params?.id;
  const companyId = searchParams.get('company') || searchParams.get('company_id') || '';
  const { can: pageCan } = useFeaturePermissions(
    LOAN_MANAGEMENT_CONFIG,
    LOAN_MANAGEMENT_CONFIG.detailsPermissions
  );

  // Settling belongs to Loan Repayments, so it follows that page's grants, not this one's.
  const { can: settlementCan } = useFeaturePermissions(
    LOAN_SETTLEMENT_CONFIG,
    LOAN_SETTLEMENT_CONFIG.detailsPermissions
  );

  // Disbursements Query for Ledger / Accounting card
  const {
    data: disbursements,
    isLoading: disbursementsLoading,
    error: disbursementsError,
    refetch: loadDisbursements,
  } = useQuery({
    queryKey: [LOAN_MANAGEMENT_CONFIG.queryKey, 'disbursements', requestId],
    queryFn: () => loanApi.getDisbursements(requestId),
    enabled: Boolean(requestId && pageCan?.view),
  });

  const disburseModal = useModal();
  const [disbursing, setDisbursing] = useState(false);
  const [voiding, setVoiding] = useState(false);

  // Statement Download Handler
  const handleDownloadStatement = useCallback(() => {
    if (!requestId) return;
    try {
      openPdfPreview({ path: loanApi.statementPdfPath(requestId) });
    } catch (err) {
      showToast(err.message || 'Could not open the loan statement.', 'danger');
    }
  }, [requestId]);

  // Single Loan Disburse Handler
  const handleDisburse = async (payload, reload) => {
    setDisbursing(true);
    try {
      const res = await loanApi.disburse(requestId, payload);
      showToast(
        res?.voucher_no
          ? `Loan disbursed. Voucher ${res.voucher_no} posted.`
          : 'Loan disbursed successfully.',
        'success'
      );
      disburseModal.hide();
      await Promise.all([loadDisbursements(), reload()]);
    } catch (err) {
      showToast(err.message || 'Failed to disburse the loan.', 'danger');
    } finally {
      setDisbursing(false);
    }
  };

  // Void Disbursement Handler
  const handleVoidDisbursement = async (disbursementId, payload, reload) => {
    setVoiding(true);
    try {
      const res = await loanApi.voidDisbursement(disbursementId, payload);
      showToast(voidOutcomeMessage(res), 'success');
      await Promise.all([loadDisbursements(), reload()]);
    } catch (err) {
      // A batch voucher pays other people too: hand it back to the card, which asks to
      // void them all, rather than showing the refusal as a dead end.
      const shared = sharedVoucherRefusal(err);
      if (shared) return { sharedVoucher: shared };
      showToast(voidErrorMessage(err), 'danger');
    } finally {
      setVoiding(false);
    }
  };

  return (
    <CrudDetailsPage
      config={LOAN_MANAGEMENT_CONFIG}
      detailConfig={LOAN_MANAGEMENT_DETAIL_CONFIG}
      api={loanApi}
      EditModal={EditLoanModal}
      headerExtra={({ record, can }) => {
        const disbursableStatus = ['APPROVED', 'DISBURSED', 'ACTIVE'].includes(
          String(record?.status || '').toUpperCase()
        );
        const nothingLeftToPay =
          disbursements !== null &&
          disbursements !== undefined &&
          parseFloat(disbursements?.outstanding_to_disburse ?? 0) <= 0;
        const canDisburse = can?.disburse && disbursableStatus && !nothingLeftToPay;

        return (
          <>
            {canDisburse && (
              <AppButton
                variant="success"
                size="sm"
                icon="solar:card-send-broken"
                onClick={disburseModal.show}
                disabled={disbursementsLoading || Boolean(disbursementsError)}
                {...guideAnchor('loan-management/detail.disburse')}
                title={
                  disbursementsError
                    ? `${disbursementsError?.message || disbursementsError} Reload the page to try again.`
                    : undefined
                }
              >
                Disburse
              </AppButton>
            )}
            {settlementCan?.view && settlementCan?.create && record && (
              <SettleLoanButton
                loan={{
                  ...record,
                  label: [
                    record.employee_details?.employee_full_name || record.employee_name,
                    record.loan_type_name || `Loan #${record.id}`,
                  ]
                    .filter(Boolean)
                    .join(' · '),
                }}
                api={loanSettlementApi}
                companyId={record.company_id || record.company || companyId}
                guideId="loan-management/detail.settle"
              />
            )}
            {can?.export && (
              <AppButton
                variant="outline-secondary"
                size="sm"
                icon="solar:document-text-broken"
                onClick={handleDownloadStatement}
                {...guideAnchor('loan-management/detail.statement')}
              >
                Loan Statement
              </AppButton>
            )}
            <DownloadApplicationButton
              basePath={LOAN_MANAGEMENT_CONFIG.apiBasePath}
              recordId={record?.id}
            />
          </>
        );
      }}
      afterSections={({ record, can, reload }) => (
        <>
          <LoanSettlementsCard
            api={loanSettlementApi}
            loanId={requestId}
            companyId={record?.company_id || record?.company || companyId}
            enabled={Boolean(settlementCan?.view)}
            hideWhenEmpty
            guideId="loan-management/detail.settlements"
          />
          <Row className="g-3 mb-3" {...guideAnchor('loan-management/detail.vouchers')}>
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
                canVoid={can?.disburse}
              />
            </Col>
          </Row>
        </>
      )}
      extraModals={({ record, reload }) => (
        <DisburseModal
          show={disburseModal.open}
          onHide={disburseModal.hide}
          onConfirm={(payload) => handleDisburse(payload, reload)}
          submitting={disbursing}
          title="Disburse Loan"
          defaultMethod="CASH"
          chooseChequePage
          companyId={record?.company_id || record?.company || companyId}
          sources={loanPaymentSources}
          subject={{
            outstanding: disbursements?.outstanding_to_disburse ?? record?.loan_amount,
            employeeName:
              record?.employee_details?.employee_full_name || record?.employee_name,
            employeeId:
              record?.employee_details?.employee_id || record?.employee,
          }}
        />
      )}
    />
  );
}
