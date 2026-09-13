'use client'

import { Table } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import StatusBadge from '@/components/ui/StatusBadge'
import { formatCurrency } from '@/utils/numberFormatter'
import formatDate from '@/utils/formatDate'
import { showToast } from '@/utils/toast'
import { openPdfPreview } from '@/utils/openPdfPreview'
import bankAdviceApi, { statusTone } from '@/utils/bankAdviceApi'

/**
 * The salary advice letters raised against one payroll run.
 *
 * Sits beside `PayrollVouchersCard` because the two answer the same question from
 * different ends: the voucher says what the ledger recorded, the advice says what
 * the bank was told to do. A month that reconciles has both, for the same money,
 * and a run with vouchers but no advice is one where somebody paid the bank by
 * some other route — worth being able to see at a glance.
 *
 * Renders its empty state rather than returning null. "No advices yet" and "this
 * card failed to load" look identical when a card can disappear.
 */
const BankAdvicesCard = ({ advices = [], companyId = null, loading = false, onGenerate }) => {
  const router = useRouter()

  const open = (advice) =>
    router.push(`/payroll/bank-advice/${advice.id}${companyId ? `?company=${companyId}` : ''}`)

  const openPdf = (advice) => {
    try {
      openPdfPreview({ path: bankAdviceApi.pdfPath(advice.id) })
    } catch (err) {
      showToast(err.message || 'Could not open the letter.', 'danger')
    }
  }

  const header = (
    <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
      <IconifyIcon icon="solar:letter-broken" className="fs-18 text-primary" />
      <h5 className="mb-0 fw-bold fs-14 flex-grow-1">Bank Advices</h5>
      {onGenerate && (
        <AppButton
          variant="soft-primary"
          size="sm"
          icon="solar:add-circle-broken"
          onClick={onGenerate}>
          Generate
        </AppButton>
      )}
    </div>
  )

  if (loading) {
    return (
      <div className="border rounded p-3 text-muted fs-13">
        <span className="spinner-border spinner-border-sm me-2" />
        Loading bank advices…
      </div>
    )
  }

  if (advices.length === 0) {
    return (
      <div className="border rounded overflow-hidden">
        {header}
        <div className="text-center py-4 text-muted fs-13">
          No salary advice has been raised for this run. Generate one per location, then
          hand it to the bank before disbursing.
        </div>
      </div>
    )
  }

  return (
    <div className="border rounded overflow-hidden">
      {header}
      <div className="table-responsive">
        <Table hover className="mb-0 fs-13 align-middle">
          <thead className="table-light">
            <tr>
              <th style={{ width: 40 }}>#</th>
              <th>Reference</th>
              <th>Bank</th>
              <th>Covers</th>
              <th className="text-end">Amount</th>
              <th>Status</th>
              <th style={{ width: 90 }} />
            </tr>
          </thead>
          <tbody>
            {advices.map((advice, index) => (
              <tr key={advice.id} role="button" onClick={() => open(advice)}>
                <td className="text-muted">{index + 1}</td>
                <td>
                  <div className="fw-medium font-monospace">{advice.reference_no}</div>
                  <small className="text-muted">{formatDate(advice.advice_date, '—')}</small>
                </td>
                <td>
                  <div className="fw-medium">{advice.bank_name}</div>
                  <small className="text-muted">{advice.branch_name || '—'}</small>
                </td>
                <td>
                  <div>{(advice.location_names || []).join(', ') || 'Selected employees'}</div>
                  <small className="text-muted">
                    {advice.employee_count} employee{advice.employee_count === 1 ? '' : 's'}
                  </small>
                </td>
                <td className="text-end font-monospace fw-semibold">
                  {formatCurrency(advice.total_amount)}
                </td>
                <td>
                  <StatusBadge
                    value={advice.status}
                    status_display={advice.status_display}
                    variant={statusTone(advice.status)}
                  />
                </td>
                <td onClick={(event) => event.stopPropagation()}>
                  <AppButton
                    variant="link"
                    className="p-1 text-muted"
                    icon="solar:printer-broken"
                    title="Open the letter"
                    onClick={() => openPdf(advice)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </div>
  )
}

export default BankAdvicesCard
