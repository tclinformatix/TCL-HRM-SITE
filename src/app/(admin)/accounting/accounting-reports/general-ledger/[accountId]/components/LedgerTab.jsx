'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { useParams, useSearchParams, useRouter } from 'next/navigation'
import { Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import LoadingComponent from '@/components/ui/LoadingComponent'
import EmptyState from '../../../../accounting-configuration/shared/EmptyState'
import LedgerTable from './LedgerTable'
import { reportApi } from '../../../utils/reportApi'
import { fmt } from '../../../utils/helper'
import { showToast } from '@/utils/toast'
import BackButton from '@/components/ui/BackButton'

const LedgerTab = () => {
  const router = useRouter()
  const { accountId } = useParams()
  const searchParams = useSearchParams()

  const company = searchParams.get('company') || ''
  const startDate = searchParams.get('start_date') || ''
  const endDate = searchParams.get('end_date') || ''
  const code = searchParams.get('code') || ''
  const name = searchParams.get('name') || ''
  const path = searchParams.get('path') || ''
  const parentAccount = searchParams.get('account') || ''

  const [ledger, setLedger] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    ;(async () => {
      if (!company || !accountId || !startDate) {
        setLoading(false)
        return
      }
      setLoading(true)
      try {
        const data = await reportApi.fetchJournalLines({
 companyId: company,
accountId,
startDate,
endDate 
})
        setLedger(data)
      } catch (err) {
        showToast(err.message || 'Failed to load ledger', 'danger')
        setLedger(null)
      } finally {
        setLoading(false)
      }
    })()
  }, [company, accountId, startDate, endDate]) // eslint-disable-line react-hooks/exhaustive-deps

  const openVoucher = useCallback(
    (journalPk) => {
      window.open(`/accounting/voucher-details/${journalPk}/?comp=${company}`, '_blank')
    },
    [company],
  )

  const goBack = useCallback(() => {
    const qs = new URLSearchParams({
 company,
start_date: startDate,
end_date: endDate 
})
    if (path) qs.set('path', path)
    if (parentAccount) qs.set('account', parentAccount)
    router.push(`/accounting/accounting-reports?${qs.toString()}`)
  }, [router, company, startDate, endDate, path, parentAccount])

  const info = ledger?.main_account_information || {}
  const bal = ledger?.main_account_balance_information || {}
  const missingContext = useMemo(() => !company || !accountId || !startDate, [company, accountId, startDate])

  if (loading) {
    return <LoadingComponent subName="Accounting" title="General Ledger" message="Loading ledger…" />
  }

  return (
    <div className="p-3">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <BackButton onClick={goBack} />
      </div>

      {missingContext ? (
        <Card className="border">
          <CardBody>
            <EmptyState
              icon="solar:link-broken-broken"
              title="Missing ledger context"
              subtitle="Open the General Ledger from a Financial Report row so the company and period are supplied."
              actionLabel="Go to Reports"
              onAction={goBack}
            />
          </CardBody>
        </Card>
      ) : (
        <>
          {/* ── Account summary ──────────────────────────────── */}
          <Card className="border mb-2">
            <CardBody className="py-2">
              <div className="d-flex flex-wrap justify-content-between gap-3">
                <div>
                  <div className="fw-semibold">{info.account_name || name}</div>
                  <small className="text-muted">
                    {info.account_code || code} · {info.from} → {info.to}
                  </small>
                </div>
                <div className="d-flex flex-wrap gap-4 text-end">
                  <div>
                    <small className="text-muted d-block">Opening</small>
                    <span className="fw-semibold">{fmt(bal.opening_balance)}</span>
                  </div>
                  <div>
                    <small className="text-muted d-block">Debit</small>
                    <span className="fw-semibold">{fmt(bal.total_debit)}</span>
                  </div>
                  <div>
                    <small className="text-muted d-block">Credit</small>
                    <span className="fw-semibold">{fmt(bal.total_credit)}</span>
                  </div>
                  <div>
                    <small className="text-muted d-block">Closing</small>
                    <span className="fw-semibold text-primary">{fmt(bal.closing_balance)}</span>
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>

          {/* ── Info banner ──────────────────────────────────── */}
          <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-3 small d-flex align-items-start">
            <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
            <span>Click any voucher line to open the full voucher. Balances are running totals over POSTED entries only.</span>
          </div>

          {/* ── Ledger table ─────────────────────────────────── */}
          <Card className="border mb-2">
            <CardBody className="p-0">
              <LedgerTable ledger={ledger} loading={loading} onOpenVoucher={openVoucher} />
            </CardBody>
          </Card>
        </>
      )}
    </div>
  )
}

export default LedgerTab
