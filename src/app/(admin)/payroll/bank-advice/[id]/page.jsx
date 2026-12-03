'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { Card, CardBody, Col, Row, Table } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  AppButton,
  DetailsCard,
  DetailsField,
  DetailsPageHeader,
  FEATURE_KEYS,
  IconifyIcon,
  ModuleGuard,
  PageTitle,
  StatusBadge,
  formatDateText,
  showToast,
  useFeaturePermissions,
  useModal,
} from '@/core';
import usePayrollDisbursementPermissions from '@/hooks/usePayrollDisbursementPermissions';
import PayrollDisbursementModal from '@/components/payroll/PayrollDisbursementModal';
import {
  payrollDisbursementApi,
  toModalRow,
} from '@/app/(admin)/payroll/payroll-disbursement/utils/payrollDisbursementApi';
import { formatCurrency } from '@/utils/numberFormatter';
import { openPdfPreview } from '@/utils/openPdfPreview';
import bankAdviceApi, { statusTone } from '@/utils/bankAdviceApi';
import { BANK_ADVICE_CONFIG } from '../config/module.config';

/**
 * One salary advice: what the bank was told to pay, and to whom.
 *
 * Reading one advice is open to the same features the server permits (`bank-advice`,
 * `payroll-run-management`, or `payroll-disbursement`). Issuing, cancelling, and
 * deleting remain gated on `bank-advice`.
 */
export default function BankAdviceDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const adviceId = params?.id;
  const companyId = searchParams?.get('company_id') || searchParams?.get('company') || '';

  const { can, loading: advicePermLoading } = useFeaturePermissions(BANK_ADVICE_CONFIG, [
    'view',
    'update',
    'delete',
    'export',
  ]);
  const { can: canRun, loading: runPermLoading } = useFeaturePermissions(
    FEATURE_KEYS.PAYROLL_RUN_MANAGEMENT,
    ['view']
  );
  const { can: canDisb, loading: disbPermLoading } = useFeaturePermissions(
    FEATURE_KEYS.PAYROLL_DISBURSEMENT,
    ['view']
  );
  const { can: pay } = usePayrollDisbursementPermissions();

  const permissionsLoading = advicePermLoading || runPermLoading || disbPermLoading;
  const effectiveCan = useMemo(
    () => ({
      ...can,
      view: Boolean(can.view || canRun.view || canDisb.view),
    }),
    [can, canRun.view, canDisb.view]
  );

  const disburseModal = useModal();
  const [roster, setRoster] = useState([]);
  const [disburseSettings, setDisburseSettings] = useState(null);
  const [preparing, setPreparing] = useState(false);
  const [disbursing, setDisbursing] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [acting, setActing] = useState(false);

  const {
    data: advice = null,
    isLoading: loading,
    error: apiError,
    refetch,
  } = useQuery({
    queryKey: ['bank-advice', 'detail', adviceId],
    queryFn: () => bankAdviceApi.get(adviceId),
    enabled: Boolean(adviceId && effectiveCan.view && !permissionsLoading),
    staleTime: 30 * 1000,
  });

  const goBack = useCallback(() => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
      return;
    }
    router.push(`/payroll/bank-advice${companyId ? `?company=${companyId}` : ''}`);
  }, [router, companyId]);

  const openPdf = useCallback(() => {
    if (!adviceId) return;
    try {
      openPdfPreview({ path: bankAdviceApi.pdfPath(adviceId) });
    } catch (err) {
      showToast(err?.message || 'Could not open the letter.', 'danger');
    }
  }, [adviceId]);

  const runAction = useCallback(async () => {
    if (!confirm) return;
    setActing(true);
    try {
      const result = await confirm.action();
      showToast(confirm.success, 'success');
      setConfirm(null);
      (result?.warnings || []).forEach((warning) => showToast(warning, 'warning'));
      await queryClient.invalidateQueries({ queryKey: ['bank-advice'] });
      await refetch();
    } catch (err) {
      showToast(err?.message || 'Action failed.', 'danger');
    } finally {
      setActing(false);
    }
  }, [confirm, queryClient, refetch]);

  const lines = useMemo(() => advice?.lines || [], [advice?.lines]);
  const missingAccounts = useMemo(
    () => lines.filter((line) => !line.account_number),
    [lines]
  );

  const isDraft = advice?.status === 'DRAFT';
  const isCancelled = advice?.status === 'CANCELLED';
  const adviceCompany = advice?.company ? String(advice.company) : companyId;

  const canDisburse =
    pay.markAsPay && advice?.status === 'ISSUED' && Boolean(advice?.payroll_run);

  const openDisburse = useCallback(async () => {
    if (!advice?.payroll_run) return;
    setPreparing(true);
    try {
      const [records, settings] = await Promise.all([
        payrollDisbursementApi.records(advice.payroll_run, 'all'),
        adviceCompany ? payrollDisbursementApi.settings(adviceCompany).catch(() => null) : null,
      ]);
      setRoster((records?.results || []).map(toModalRow));
      setDisburseSettings(settings);
      disburseModal.show();
    } catch (err) {
      showToast(err?.message || 'Could not open the disbursement window.', 'danger');
    } finally {
      setPreparing(false);
    }
  }, [advice, adviceCompany, disburseModal]);

  const handleDisburse = useCallback(
    async (payload) => {
      if (!advice?.payroll_run) return;
      setDisbursing(true);
      try {
        const result = await payrollDisbursementApi.disburse(advice.payroll_run, payload);
        showToast(result?.message || 'Disbursed.', 'success');
        disburseModal.hide();
        await queryClient.invalidateQueries({ queryKey: ['bank-advice'] });
        await refetch();
      } catch (err) {
        showToast(err?.message || 'Disbursement failed.', 'danger');
      } finally {
        setDisbursing(false);
      }
    },
    [advice, disburseModal, queryClient, refetch]
  );

  const postActions = canDisburse ? (
    <AppButton
      variant="primary"
      icon="solar:card-send-broken"
      loading={preparing}
      onClick={openDisburse}
    >
      Disburse
    </AppButton>
  ) : null;

  const extraActions = (
    <>
      <AppButton variant="light" icon="solar:printer-broken" onClick={openPdf}>
        Open Letter
      </AppButton>
      {can.update && isDraft && (
        <AppButton
          variant="soft-primary"
          icon="solar:check-read-broken"
          onClick={() =>
            setConfirm({
              actionName: 'Mark as Issued',
              message:
                'Confirm the letter has been handed to the bank. The figures are ' +
                'frozen after this — the bank is working from them.',
              variant: 'primary',
              success: 'Advice marked as issued.',
              action: () => bankAdviceApi.issue(advice.id),
            })
          }
        >
          Mark as Issued
        </AppButton>
      )}
      {can.update && !isCancelled && advice?.status !== 'DISBURSED' && (
        <AppButton
          variant="soft-danger"
          icon="solar:close-circle-broken"
          onClick={() =>
            setConfirm({
              actionName: 'Cancel Advice',
              message:
                'The reference number stays used, so the register still shows what ' +
                'happened. Raise a new advice to replace it.',
              variant: 'danger',
              success: 'Advice cancelled.',
              action: () => bankAdviceApi.cancel(advice.id),
            })
          }
        >
          Cancel
        </AppButton>
      )}
    </>
  );

  return (
    <ModuleGuard
      config={BANK_ADVICE_CONFIG}
      can={effectiveCan}
      loading={permissionsLoading || loading}
      apiError={apiError}
    >
      <PageTitle title={`Bank Advice ${advice?.reference_no || ''}`.trim()} />

      <DetailsPageHeader
        record={advice}
        can={can}
        api={{ delete: () => bankAdviceApi.remove(advice.id) }}
        modelName="Bank Advice"
        onBack={goBack}
        canDelete={can.delete && isDraft}
        onDeleteSuccess={async () => {
          await queryClient.invalidateQueries({ queryKey: ['bank-advice'] });
          goBack();
        }}
        extraActions={extraActions}
        postActions={postActions}
      />

      {missingAccounts.length > 0 && (
        <div className="alert alert-warning d-flex align-items-start gap-2 fs-13">
          <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 mt-1" />
          <div>
            <div className="fw-semibold">
              {missingAccounts.length} employee{missingAccounts.length === 1 ? ' has' : 's have'}{' '}
              no bank account number on record.
            </div>
            The bank cannot credit those rows. Add the account numbers on the employee&apos;s
            payment method, then raise the advice again.
          </div>
        </div>
      )}

      <Row className="g-3">
        <Col lg={8}>
          <DetailsCard title="Advice">
            <DetailsField label="Reference No" value={advice?.reference_no} fontMonospace />
            <DetailsField
              label="Advice Date"
              value={advice?.advice_date ? formatDateText(advice.advice_date) : '—'}
            />
            <DetailsField label="Purpose" value={advice?.purpose} />
            <DetailsField
              label="Status"
              value={
                <StatusBadge
                  value={advice?.status}
                  status_display={advice?.status_display}
                  variant={statusTone(advice?.status)}
                />
              }
            />
            <DetailsField label="Bank" value={advice?.bank_name} />
            <DetailsField label="Branch" value={advice?.branch_name} />
            <DetailsField
              label="Debit Account"
              value={advice?.company_account_no}
              fontMonospace
            />
            <DetailsField label="Addressed To" value={advice?.recipient_designation} />
            <DetailsField label="Signed By" value={advice?.signatory_name} />
            <DetailsField label="Designation" value={advice?.signatory_designation} />
            <DetailsField
              label="Locations"
              value={(advice?.location_names || []).join(', ') || 'Selected employees'}
            />
            <DetailsField label="Layout" value={advice?.template_name || 'Built-in'} />
          </DetailsCard>
        </Col>

        <Col lg={4}>
          <Card className="h-100">
            <CardBody>
              <h6 className="fw-bold mb-3">Payroll</h6>
              <Row className="g-2">
                <DetailsField
                  label="Pay Period"
                  xl={12}
                  lg={12}
                  sm={12}
                  value={advice?.pay_period_name}
                />
                <DetailsField
                  label="Payroll Run"
                  xl={12}
                  lg={12}
                  sm={12}
                  value={advice?.run_name}
                />
                <DetailsField
                  label="Payment Batch"
                  xl={12}
                  lg={12}
                  sm={12}
                  fontMonospace
                  value={advice?.disbursement_batch_seq || 'Not disbursed yet'}
                />
              </Row>
              <AppButton
                variant="outline-primary"
                className="w-100 mt-2"
                icon="solar:arrow-right-up-broken"
                disabled={!advice?.payroll_run}
                onClick={() =>
                  router.push(`/payroll/payroll-run-management/${advice.payroll_run}`)
                }
              >
                Open Payroll Run
              </AppButton>
              {pay.view && advice?.payroll_run && (
                <AppButton
                  variant="outline-success"
                  className="w-100 mt-2"
                  icon="solar:card-send-broken"
                  onClick={() =>
                    router.push(
                      `/payroll/payroll-disbursement/${advice.payroll_run}?company_id=${adviceCompany}&tab=advices`
                    )
                  }
                >
                  Open in Disbursement
                </AppButton>
              )}

              <hr />

              <div className="d-flex justify-content-between align-items-center">
                <span className="text-muted fs-13">Employees</span>
                <span className="fw-bold">{lines.length}</span>
              </div>
              <div className="d-flex justify-content-between align-items-center mt-1">
                <span className="text-muted fs-13">Total</span>
                <span className="fw-bold text-primary font-monospace">
                  {formatCurrency(advice?.total_amount)}
                </span>
              </div>
              <div className="text-muted fs-12 mt-2 fst-italic">{advice?.amount_in_words}</div>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Card className="mt-3">
        <CardBody>
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div>
              <h6 className="fw-bold mb-0">Schedule</h6>
              <span className="text-muted fs-12">
                What the bank was told to credit, as it stood when the advice was raised.
              </span>
            </div>
            <AppButton variant="light" icon="solar:printer-broken" onClick={openPdf}>
              Open Letter
            </AppButton>
          </div>

          <div className="table-responsive">
            <Table bordered hover size="sm" className="fs-13 mb-0">
              <thead className="table-light">
                <tr>
                  <th className="text-center">S/L</th>
                  <th>Employee ID</th>
                  <th>Name</th>
                  <th>Designation</th>
                  <th>Project</th>
                  <th>A/C Number</th>
                  <th className="text-end">Amount</th>
                </tr>
              </thead>
              <tbody>
                {lines.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center text-muted py-4">
                      This advice has no employees on it.
                    </td>
                  </tr>
                ) : (
                  lines.map((line) => (
                    <tr key={line.id}>
                      <td className="text-center">{line.serial}</td>
                      <td className="font-monospace">{line.employee_code || '—'}</td>
                      <td>{line.employee_name || '—'}</td>
                      <td>{line.designation || '—'}</td>
                      <td>{line.project_code || '—'}</td>
                      <td className={`font-monospace ${line.account_number ? '' : 'text-danger'}`}>
                        {line.account_number || 'Missing'}
                      </td>
                      <td className="text-end font-monospace">{formatCurrency(line.amount)}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {lines.length > 0 && (
                <tfoot>
                  <tr className="fw-bold table-light">
                    <td colSpan={6} className="text-end">
                      Total
                    </td>
                    <td className="text-end font-monospace">
                      {formatCurrency(advice?.total_amount)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </Table>
          </div>
        </CardBody>
      </Card>

      {canDisburse && (
        <PayrollDisbursementModal
          show={disburseModal.open}
          onHide={disburseModal.hide}
          onSubmit={handleDisburse}
          submitting={disbursing}
          employees={roster}
          roster={roster}
          companyId={adviceCompany}
          settings={disburseSettings}
          advices={[{ ...advice, employee_count: lines.length }]}
          initialMode="ADVICE"
          initialAdviceId={advice.id}
          lockAdvice
        />
      )}

      <ActionConfirmModal
        show={Boolean(confirm)}
        onHide={() => !acting && setConfirm(null)}
        onConfirm={runAction}
        actionName={confirm?.actionName || 'Confirm'}
        message={confirm?.message || ''}
        itemName={advice?.reference_no || ''}
        variant={confirm?.variant}
        submitting={acting}
      />
    </ModuleGuard>
  );
}
