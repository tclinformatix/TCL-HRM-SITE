'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardBody } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import LoadingComponent from '@/components/ui/LoadingComponent'
import useUrlFilter from '@/hooks/useUrlFilter'
import EmptyState from '../../../accounting-configuration/shared/EmptyState'
import ReportFilters from './ReportFilters'
import TrialBalanceTable from './TrialBalanceTable'
import { reportApi } from '../../utils/reportApi'
import { useReportData } from '../hooks/useReportData'
import { accountLabel, defaultDateRange, fmt, toArray } from '../../utils/helper'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'

const AccountMovementTab = ({ uiPermissions }) => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const fallbackDates = useMemo(() => defaultDateRange(), [])

  // ── State (URL is the source of truth for the shareable bits) ─────────────
  const [companies, setCompanies] = useState([])
  const [accounts, setAccounts] = useState([])
  const [initLoading, setInitLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  // Accounts load as part of initLoading, so the picker is ready once filters render.
  const accountsLoading = false

  const companyFromUrl = searchParams.get('company') || ''
  const [company, setCompany] = useState(companyFromUrl)
  const accountId = searchParams.get('account') || ''
  const startDate = searchParams.get('start_date') || fallbackDates.start_date
  const endDate = searchParams.get('end_date') || fallbackDates.end_date

  // Sync searchParams -> state (handling browser back/forward or initial load param)
  useEffect(() => {
    if (companyFromUrl && companyFromUrl !== company) {
      setCompany(companyFromUrl)
    }
  }, [companyFromUrl, company])

  const accountsById = useMemo(() => {
    const map = new Map()
    accounts.forEach((a) => map.set(String(a.id), a))
    return map
  }, [accounts])

  const { stack, current, movement, loading, drillInto, goTo } = useReportData({
    companyId: company,
    startDate,
    endDate,
    accountsById,
  })

  // ── Initial load: companies + account roots ───────────────────────────────
  useEffect(() => {
    ;(async () => {
      try {
        const [utils, acctRes] = await Promise.all([reportApi.getCompanies(), reportApi.fetchAccounts()])
        const companyList = toArray(utils?.companies ?? utils)
        setCompanies(companyList)
        setAccounts(toArray(acctRes))

        // Default the company if the URL doesn't already name a valid one.
        let targetCompany = searchParams.get('company')
        if (!targetCompany || !companyList.some((c) => String(c.id) === String(targetCompany))) {
          targetCompany = companyList[0]?.id != null ? String(companyList[0].id) : ''
        }

        if (targetCompany) {
          setCompany(targetCompany)
          patchUrl({ company: targetCompany })
        }
      } catch (err) {
        showToast(err.message || 'Failed to load report filters', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleCompanyChange = useCallback(
    (id) => {
      setCompany(id)
      patchUrl({ company: id }, ['account', 'path'])
    },
    [patchUrl],
  )

  const handleAccountChange = useCallback(
    (id) => {
      if (id) {
        patchUrl({ account: id, path: id })
      } else {
        patchUrl({}, ['account', 'path'])
      }
    },
    [patchUrl],
  )

  const handleDateChange = useCallback(
    (key, value) => {
      // Never let a date go empty — the movement/ledger endpoints require a
      // valid window. Clearing a field snaps it back to the default range.
      const next = value || (key === 'start_date' ? fallbackDates.start_date : fallbackDates.end_date)
      // Guard the range: "Date From" must not be after "Date To".
      // (ISO YYYY-MM-DD strings compare correctly lexicographically.)
      const prospectiveStart = key === 'start_date' ? next : startDate
      const prospectiveEnd = key === 'end_date' ? next : endDate
      if (prospectiveStart && prospectiveEnd && prospectiveStart > prospectiveEnd) {
        showToast('“Date From” cannot be after “Date To”.', 'warning')
        return
      }
      patchUrl({ [key]: next })
    },
    [patchUrl, fallbackDates, startDate, endDate],
  )

  const openLedger = useCallback(
    (row) => {
      const qs = new URLSearchParams({
        company,
        start_date: startDate,
        end_date: endDate,
        code: row.code ?? '',
        name: row.name ?? '',
      })
      if (accountId) qs.set('account', accountId)
      const pathParam = searchParams.get('path') || ''
      if (pathParam) qs.set('path', pathParam)

      router.push(`/accounting/accounting-reports/general-ledger/${row.id}?${qs.toString()}`)
    },
    [router, company, startDate, endDate, accountId, searchParams],
  )

  const handleExport = useCallback(async () => {
    if (!company || !current?.id) return
    setExporting(true)
    try {
      const blob = await reportApi.exportMovement({
        companyId: company,
        accountId: current.id,
        startDate,
        endDate,
      })
      window.open(window.URL.createObjectURL(blob), '_blank')
      showToast('Movement report opened in a new tab', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to export report', 'danger')
    } finally {
      setExporting(false)
    }
  }, [company, current, startDate, endDate])

  // ── Derived ───────────────────────────────────────────────────────────────
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const accountOptions = useOpt(accounts, 'id', accountLabel)
  const mainBal = movement?.main_account_balances_total || {}
  const mainInfo = movement?.main_account_information || {}

  if (initLoading) {
    return <LoadingComponent subName="Accounting" title="Financial Reports" message="Loading report filters…" />
  }

  return (
    <div className="p-3">
      <ReportFilters
        companyOptions={companyOptions}
        company={company}
        onCompanyChange={handleCompanyChange}
        accountOptions={accountOptions}
        account={accountId}
        onAccountChange={handleAccountChange}
        accountsLoading={accountsLoading}
        startDate={startDate}
        endDate={endDate}
        onDateChange={handleDateChange}
        onExport={handleExport}
        exporting={exporting}
        canExport={uiPermissions.canExport}
      />

      {/* ── Info banner ─────────────────────────────────────── */}
      <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-3 small d-flex align-items-start">
        <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
        <span>
          Pick a control account to see its sub-account balances for the selected period. Click a <strong>folder</strong> row to drill deeper, or a{' '}
          <strong>document</strong> (leaf) row to open its General Ledger and drill into individual vouchers. Only <strong>POSTED</strong> entries are
          included.
        </span>
      </div>

      {!current ? (
        <Card className="border">
          <CardBody>
            <EmptyState
              icon="solar:chart-2-broken"
              title="Select an account to begin"
              subtitle="Choose a company and a control account above to generate its trial balance / movement."
            />
          </CardBody>
        </Card>
      ) : (
        <>
          {/* ── Folder Path / Breadcrumb with Back button ─────────────────── */}
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              {stack.length > 1 && (
                <AppButton
                  variant="outline-secondary"
                  size="sm"
                  onClick={() => goTo(stack.length - 2)}
                  className="d-inline-flex align-items-center gap-1 py-1 px-2 border"
                  style={{ borderRadius: 6, minHeight: 33 }}
                >
                  <IconifyIcon icon="solar:alt-arrow-left-broken" className="fs-16" />
                  Back
                </AppButton>
              )}
              <div className="d-flex align-items-center gap-1 text-muted fs-14 bg-light px-2 py-1 rounded border flex-wrap">
                <IconifyIcon icon="solar:folder-with-files-broken" className="text-primary fs-16 flex-shrink-0" />
                {stack.map((node, i) => {
                  const isLast = i === stack.length - 1
                  return (
                    <span key={node.id} className="d-inline-flex align-items-center gap-1 flex-wrap">
                      {i > 0 && <IconifyIcon icon="solar:alt-arrow-right-broken" className="text-muted mx-1 fs-12 flex-shrink-0" />}
                      {isLast ? (
                        <span className="fw-semibold text-dark">
                          {node.code ? `${node.code} · ${node.name}` : node.name}
                        </span>
                      ) : (
                        <span
                          role="button"
                          onClick={() => goTo(i)}
                          className="text-primary fw-medium text-decoration-none"
                          style={{ cursor: 'pointer' }}
                        >
                          {node.code ? `${node.code} · ${node.name}` : node.name}
                        </span>
                      )}
                    </span>
                  )
                })}
              </div>
            </div>
          </div>

          {/* ── Selected-account summary ─────────────────────── */}
          <Card className="border mb-2">
            <CardBody className="py-2">
              <div className="d-flex flex-wrap justify-content-between gap-3">
                <div>
                  <div className="fw-semibold">{mainInfo.account_name || current.name}</div>
                  <small className="text-muted">
                    {mainInfo.account_code || current.code} · {mainInfo.from} → {mainInfo.to}
                    {mainBal.normal_balance ? ` · Normal: ${mainBal.normal_balance}` : ''}
                  </small>
                </div>
                <div className="d-flex flex-wrap gap-4 text-end">
                  <div>
                    <small className="text-muted d-block">Opening</small>
                    <span className="fw-semibold">{fmt(mainBal.opening_balance)}</span>
                  </div>
                  <div>
                    <small className="text-muted d-block">Debit</small>
                    <span className="fw-semibold">{fmt(mainBal.total_debit)}</span>
                  </div>
                  <div>
                    <small className="text-muted d-block">Credit</small>
                    <span className="fw-semibold">{fmt(mainBal.total_credit)}</span>
                  </div>
                  <div>
                    <small className="text-muted d-block">Closing</small>
                    <span className="fw-semibold text-primary">{fmt(mainBal.closing_balance)}</span>
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>

          {/* ── Drill-down table ─────────────────────────────── */}
          <Card className="border mb-2">
            <CardBody className="p-0">
              <TrialBalanceTable movement={movement} loading={loading} onDrill={drillInto} onOpenLedger={openLedger} />
            </CardBody>
          </Card>
        </>
      )}
    </div>
  )
}

export default AccountMovementTab
