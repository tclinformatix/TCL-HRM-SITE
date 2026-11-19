'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, Col, Row, Table } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import PageTitle from '@/components/ui/PageTitle'
import AppButton from '@/components/ui/AppButton'
import StatusBadge from '@/components/ui/StatusBadge'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useModulePermissions from '@/hooks/useModulePermissions'
import usePayrollDisbursementPermissions from '@/hooks/usePayrollDisbursementPermissions'
import { useModal } from '@/hooks/useModalView'
import PayrollDisbursementModal from '@/components/payroll/PayrollDisbursementModal'
import {
  payrollDisbursementApi, toModalRow,
} from '@/app/(admin)/payroll/payroll-disbursement/utils/payrollDisbursementApi'
import formatDate from '@/utils/formatDate'
import { formatCurrency } from '@/utils/numberFormatter'
import { showToast } from '@/utils/toast'
import { openPdfPreview } from '@/utils/openPdfPreview'
import bankAdviceApi, { statusTone } from '@/utils/bankAdviceApi'

/**
 * One salary advice: what the bank was told to pay, and to whom.
 *
 * The schedule is read-only on purpose. Its figures come from payroll, and a
 * letter whose amounts could be typed over by hand would stop being evidence of
 * what payroll calculated — which is the whole reason the rows are stored rather
 * than the PDF. To change who is on it, delete the draft and raise it again.
 *
 * An issued advice can be paid from here: Disburse opens the payroll disbursement window
 * already pinned to this letter, so the batch is exactly its schedule at exactly its
 * amounts — the same window, and the same server checks, as the Payroll Disbursement page.
 */
const FEATURE = 'bank-advice'
// Reading one advice is open to the same features the server lets read it: a disburser
// opens the letter they are paying against. Issuing, cancelling and deleting stay on
// `bank-advice` (`can` below).
const VIEW_FEATURES = [FEATURE, 'payroll-run-management', 'payroll-disbursement']

const BankAdviceDetailsPage = () => {
  const router = useRouter()
  const params = useParams()
  const searchParams = useSearchParams()
  const adviceId = params?.id
  const companyId = searchParams?.get('company')

  const { can, loading: permissionsLoading } = useModulePermissions(FEATURE)
  const { can: pay } = usePayrollDisbursementPermissions()
  const disburseModal = useModal()
  const [roster, setRoster] = useState([])
  const [disburseSettings, setDisburseSettings] = useState(null)
  const [preparing, setPreparing] = useState(false)
  const [disbursing, setDisbursing] = useState(false)

  const [advice, setAdvice] = useState(null)
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)
  const [confirm, setConfirm] = useState(null)   // { action, actionName, message, variant }
  const [acting, setActing] = useState(false)

  const load = useCallback(async () => {
    if (!adviceId) return
    setLoading(true)
    try {
      setAdvice(await bankAdviceApi.get(adviceId))
    } catch (err) {
      setApiError(err)
    } finally {
      setLoading(false)
    }
  }, [adviceId])

  useEffect(() => { load() }, [load])

  // Return to wherever the user came from (advice list, disbursement run, run
  // management…). Only fall back to the list on a direct/fresh-tab open.
  const goBack = useCallback(() => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back()
      return
    }
    router.push(`/payroll/bank-advice${companyId ? `?company=${companyId}` : ''}`)
  }, [router, companyId])

  const openPdf = useCallback(() => {
    try {
      openPdfPreview({ path: bankAdviceApi.pdfPath(adviceId) })
    } catch (err) {
      showToast(err.message || 'Could not open the letter.', 'danger')
    }
  }, [adviceId])

  const runAction = useCallback(async () => {
    if (!confirm) return
    setActing(true)
    try {
      const result = await confirm.action()
      showToast(confirm.success, 'success')
      setConfirm(null)
      // The issue endpoint reports employees the bank cannot credit. That is the
      // one moment somebody can still fix it — before the letter leaves the office.
      ;(result?.warnings || []).forEach((warning) => showToast(warning, 'warning'))
      await load()
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    } finally {
      setActing(false)
    }
  }, [confirm, load])

  const lines = advice?.lines || []
  const missingAccounts = useMemo(
    () => lines.filter((line) => !line.account_number), [lines])

  const isDraft = advice?.status === 'DRAFT'
  const isCancelled = advice?.status === 'CANCELLED'
  const adviceCompany = advice?.company ? String(advice.company) : (companyId || '')

  // Only an issued letter is payable: a draft has not been handed to the bank, and a
  // disbursed one has already been settled.
  const canDisburse = pay.markAsPay && advice?.status === 'ISSUED' && Boolean(advice?.payroll_run)

  const openDisburse = useCallback(async () => {
    setPreparing(true)
    try {
      const [records, settings] = await Promise.all([
        payrollDisbursementApi.records(advice.payroll_run, 'all'),
        adviceCompany ? payrollDisbursementApi.settings(adviceCompany).catch(() => null) : null,
      ])
      setRoster((records?.results || []).map(toModalRow))
      setDisburseSettings(settings)
      disburseModal.show()
    } catch (err) {
      showToast(err.message || 'Could not open the disbursement window.', 'danger')
    } finally {
      setPreparing(false)
    }
  }, [advice, adviceCompany, disburseModal])

  const handleDisburse = useCallback(async (payload) => {
    setDisbursing(true)
    try {
      const result = await payrollDisbursementApi.disburse(advice.payroll_run, payload)
      showToast(result?.message || 'Disbursed.', 'success')
      disburseModal.hide()
      await load()
    } catch (err) {
      showToast(err.message || 'Disbursement failed.', 'danger')
    } finally {
      setDisbursing(false)
    }
  }, [advice, disburseModal, load])

  const postActions = canDisburse ? (
    <AppButton
      variant="primary"
      icon="solar:card-send-broken"
      loading={preparing}
      onClick={openDisburse}>
      Disburse
    </AppButton>
  ) : null

  const extraActions = (
    <>
      <AppButton variant="light" icon="solar:printer-broken" onClick={openPdf}>
        Open Letter
      </AppButton>
      {can.update && isDraft && (
        <AppButton
          variant="soft-primary"
          icon="solar:check-read-broken"
          onClick={() => setConfirm({
            actionName: 'Mark as Issued',
            message: 'Confirm the letter has been handed to the bank. The figures are '
              + 'frozen after this — the bank is working from them.',
            variant: 'primary',
            success: 'Advice marked as issued.',
            action: () => bankAdviceApi.issue(advice.id),
          })}>
          Mark as Issued
        </AppButton>
      )}
      {can.update && !isCancelled && advice?.status !== 'DISBURSED' && (
        <AppButton
          variant="soft-danger"
          icon="solar:close-circle-broken"
          onClick={() => setConfirm({
            actionName: 'Cancel Advice',
            message: 'The reference number stays used, so the register still shows what '
              + 'happened. Raise a new advice to replace it.',
            variant: 'danger',
            success: 'Advice cancelled.',
            action: () => bankAdviceApi.cancel(advice.id),
          })}>
          Cancel
        </AppButton>
      )}
    </>
  )

  return (
    <PageAccessGuard featureName={VIEW_FEATURES} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || loading}
        subName="Bank Advice"
        title={advice?.reference_no || 'Bank Advice'}
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}>
        <PageTitle title={`Bank Advice ${advice?.reference_no || ''}`} />

        <DetailsPageHeader
          record={advice}
          can={can}
          api={{ delete: () => bankAdviceApi.remove(advice.id) }}
          modelName="Bank Advice"
          onBack={goBack}
          // Deleting an issued advice is refused server-side — the bank holds a
          // copy. Hiding the button says the same thing before the round trip.
          canDelete={can.delete && isDraft}
          onDeleteSuccess={goBack}
          extraActions={extraActions}
          postActions={postActions}
        />

        {missingAccounts.length > 0 && (
          <div className="alert alert-warning d-flex align-items-start gap-2 fs-13">
            <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 mt-1" />
            <div>
              <div className="fw-semibold">
                {missingAccounts.length} employee{missingAccounts.length === 1 ? ' has' : 's have'}
                {' '}no bank account number on record.
              </div>
              The bank cannot credit those rows. Add the account numbers on the employee’s
              payment method, then raise the advice again.
            </div>
          </div>
        )}

        <Row className="g-3">
          <Col lg={8}>
            <DetailsCard title="Advice">
              <DetailsField label="Reference No" value={advice?.reference_no} fontMonospace />
              <DetailsField label="Advice Date" value={formatDate(advice?.advice_date, '—')} />
              <DetailsField label="Purpose" value={advice?.purpose} />
              <DetailsField
                label="Status"
                value={<StatusBadge
                  value={advice?.status}
                  status_display={advice?.status_display}
                  variant={statusTone(advice?.status)}
                />}
              />
              <DetailsField label="Bank" value={advice?.bank_name} />
              <DetailsField label="Branch" value={advice?.branch_name} />
              <DetailsField label="Debit Account" value={advice?.company_account_no} fontMonospace />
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
                    label="Pay Period" xl={12} lg={12} sm={12}
                    value={advice?.pay_period_name}
                  />
                  <DetailsField
                    label="Payroll Run" xl={12} lg={12} sm={12}
                    value={advice?.run_name}
                  />
                  <DetailsField
                    label="Payment Batch" xl={12} lg={12} sm={12} fontMonospace
                    value={advice?.disbursement_batch_seq || 'Not disbursed yet'}
                  />
                </Row>
                <AppButton
                  variant="outline-primary"
                  className="w-100 mt-2"
                  icon="solar:arrow-right-up-broken"
                  disabled={!advice?.payroll_run}
                  onClick={() => router.push(
                    `/payroll/payroll-run-management/${advice.payroll_run}`)}>
                  Open Payroll Run
                </AppButton>
                {pay.view && advice?.payroll_run && (
                  <AppButton
                    variant="outline-success"
                    className="w-100 mt-2"
                    icon="solar:card-send-broken"
                    onClick={() => router.push(
                      `/payroll/payroll-disbursement/${advice.payroll_run}?company_id=${adviceCompany}&tab=advices`)}>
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
                <div className="text-muted fs-12 mt-2 fst-italic">
                  {advice?.amount_in_words}
                </div>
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
                      <td colSpan={6} className="text-end">Total</td>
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
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default BankAdviceDetailsPage
