'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Alert, Card, CardBody, Col, Form, Row } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import KpiTile from '@/components/ui/KpiTile'
import CardTabs from '@/components/ui/CardTabs'
import AppButton from '@/components/ui/AppButton'
import StatusBadge from '@/components/ui/StatusBadge'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SmartTableSection from '@/components/table/SmartTableSection'
import { makeSelectionColumn } from '@/components/table/SelectionColumn'
import BankAdvicesCard from '@/components/accounting/BankAdvicesCard'
import PayrollVouchersCard from '@/components/accounting/PayrollVouchersCard'
import PayrollDocumentTrace from '@/components/accounting/PayrollDocumentTrace'
import DisbursementProgress from '@/components/payroll/DisbursementProgress'
import PayrollDisbursementModal from '@/components/payroll/PayrollDisbursementModal'
import EmergencyRecordsBanner from '@/components/payroll/EmergencyRecordsBanner'
import PayrollGroupFilter, { usePayrollGroups } from '@/components/payroll/groups/PayrollGroupFilter'
import { groupParam, parseGroupParam } from '@/components/payroll/groups/payrollGroupFilter'
import useCrossPageSelection from '@/hooks/useCrossPageSelection'
import useServerList from '@/hooks/useServerList'
import useTabState from '@/hooks/useTabState'
import useUrlFilter from '@/hooks/useUrlFilter'
import { useModal } from '@/hooks/useModalView'
import usePayrollDisbursementPermissions, {
  DISBURSEMENT_FEATURES,
} from '@/hooks/usePayrollDisbursementPermissions'
import bankAdviceApi from '@/utils/bankAdviceApi'
import { payrollPaymentSources } from '@/utils/paymentSourceApi'
import { formatCurrency } from '@/utils/numberFormatter'
import { showToast } from '@/utils/toast'
import GenerateBankAdviceModal from '../../payroll-run-management/modals/GenerateBankAdviceModal'
import HoldsTable from '../components/HoldsTable'
import RecordStateFilter, { LocationFilter } from '../components/RecordStateFilter'
import SelectionBanner from '../components/SelectionBanner'
import RunLocationsChip from '../components/RunLocationsChip'
import { usePaymentColumns, useRecordColumns } from '../hooks/useDisbursementColumns'
import HoldSalaryModal from '../modals/HoldSalaryModal'
import ReleaseHoldModal from '../modals/ReleaseHoldModal'
import {
  payrollDisbursementApi, preselectKey, toModalRow,
} from '../utils/payrollDisbursementApi'

/**
 * One payroll run, from the disburser's side: who is owed, who is held, what was paid.
 *
 * The **To Pay** tab is the working list — everyone still owed something and not held,
 * filterable to those not paid at all or those part-paid — and the selection bar pays or
 * holds whoever is ticked. Every list is paged and searched on the server (fuzzily, as the
 * employee list is), so a run of thousands opens as fast as a run of ten; the disbursement
 * window alone loads the whole run, when it is opened, because it builds the batch.
 * Paying opens the shared disbursement window, where each person can be paid all or part of
 * what they are owed; holding stops a salary until HR releases it.
 *
 * Everything else is evidence: the holds and why, every payment with its voucher, the bank
 * advices (each payable straight from here), and the accounting trace.
 */
const TABS = ['pay', 'held', 'paid', 'payments', 'advices', 'vouchers']
// Payroll groups narrow both To Pay and Paid, so they survive a tab switch.
const TAB_PRESERVED_PARAMS = ['company_id', 'company', 'groups']

const NO_PAID_FILTER = { startDate: '', endDate: '', locationId: '' }

/** The Paid list's filters: payment date range (inclusive, YYYY-MM-DD) and location. */
const PaidFilter = ({ value, onChange, locations = [] }) => {
  const set = (key) => (e) => onChange({ ...value, [key]: e.target.value })
  const active = value.startDate || value.endDate || value.locationId
  return (
    <div className="d-flex flex-wrap align-items-center gap-2">
      <Form.Control type="date" size="sm" style={{ width: 150 }}
        value={value.startDate} max={value.endDate || undefined}
        onChange={set('startDate')} aria-label="Paid from" title="Paid from" />
      <span className="text-muted fs-13">to</span>
      <Form.Control type="date" size="sm" style={{ width: 150 }}
        value={value.endDate} min={value.startDate || undefined}
        onChange={set('endDate')} aria-label="Paid to" title="Paid to" />
      <LocationFilter locations={locations} value={value.locationId}
        onChange={(locationId) => onChange({ ...value, locationId })} />
      {active && (
        <AppButton variant="soft-secondary" size="sm" icon="solar:close-circle-broken"
          onClick={() => onChange(NO_PAID_FILTER)}>
          Clear
        </AppButton>
      )}
    </div>
  )
}

const PayrollDisbursementRunPage = () => {
  const { id: runId } = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const companyParam = searchParams.get('company_id') || searchParams.get('company') || ''

  const { loading: permissionsLoading, can } = usePayrollDisbursementPermissions()
  const [activeTab, setActiveTab] = useTabState('tab', 'pay', { validTabs: TABS, preserveParams: TAB_PRESERVED_PARAMS })

  const [run, setRun] = useState(null)
  const [advices, setAdvices] = useState([])
  const [settings, setSettings] = useState(null)
  const [erpReadiness, setErpReadiness] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [modalPreset, setModalPreset] = useState({})
  const [releaseIds, setReleaseIds] = useState([])
  const [payFilter, setPayFilter] = useState('payable')
  // Filters live in the URL, so a filtered list survives a reload and can be shared.
  const patchUrl = useUrlFilter()
  const [locationId, setLocationId] = useState(() => searchParams.get('location') || '')
  const changeLocation = useCallback((value) => patchUrl('location', value, setLocationId), [patchUrl])
  const [paidFilter, setPaidFilter] = useState(() => ({
    startDate: searchParams.get('paid_from') || '',
    endDate: searchParams.get('paid_to') || '',
    locationId: searchParams.get('paid_location') || '',
  }))
  const changePaidFilter = useCallback((next) => {
    setPaidFilter(next)
    patchUrl({ paid_from: next.startDate, paid_to: next.endDate, paid_location: next.locationId })
  }, [patchUrl])
  // Payroll groups, shared by To Pay and Paid. Comma-joined in `?groups=`; the server reads
  // `payroll_group_id` and keeps the tab counts whole-run.
  const [groupIds, setGroupIds] = useState(() => parseGroupParam(searchParams.get('groups')))
  const changeGroups = useCallback((ids) => {
    setGroupIds(ids)
    patchUrl({ groups: groupParam(ids) })
  }, [patchUrl])
  const groupFilter = groupIds.join(',')
  // The whole run, for the disbursement window — fetched when the window opens.
  const [roster, setRoster] = useState([])
  const [rosterLoading, setRosterLoading] = useState(false)

  const companyId = companyParam || (run?.company ? String(run.company) : '')
  const payrollGroups = usePayrollGroups(companyId)

  const disburseModal = useModal()
  const holdModal = useModal()
  const releaseModal = useModal()
  const adviceModal = useModal()

  // ── loading ──────────────────────────────────────────────────────────────
  const listError = useCallback(
    (err) => showToast(err.message || 'Could not load this list.', 'danger'), [])

  const payList = useServerList((q) => payrollDisbursementApi.records(runId, q), {
    params: { state: payFilter, location_id: locationId, payroll_group_id: groupFilter },
    enabled: activeTab === 'pay',
    onError: listError,
  })
  const paidList = useServerList((q) => payrollDisbursementApi.records(runId, q), {
    params: {
      state: 'paid',
      location_id: paidFilter.locationId,
      start_date: paidFilter.startDate,
      end_date: paidFilter.endDate,
      payroll_group_id: groupFilter,
    },
    enabled: activeTab === 'paid',
    onError: listError,
  })
  const paymentList = useServerList((q) => payrollDisbursementApi.payments(runId, q), {
    enabled: activeTab === 'payments',
    onError: listError,
  })
  const holdList = useServerList(payrollDisbursementApi.holds, {
    params: { run_id: runId },
    pageSize: 10,
    enabled: activeTab === 'held',
    onError: listError,
  })

  // Whole-run counts per state, whichever record list answered last.
  const [counts, setCounts] = useState({})
  useEffect(() => { if (payList.raw?.counts) setCounts(payList.raw.counts) }, [payList.raw])
  useEffect(() => { if (paidList.raw?.counts) setCounts(paidList.raw.counts) }, [paidList.raw])

  const loadRun = useCallback(async () => {
    setRun(await payrollDisbursementApi.runDetail(runId))
  }, [runId])

  const loadAdvices = useCallback(async () => {
    const adviceData = await bankAdviceApi.list({ payroll_run_id: runId }).catch(() => [])
    const rows = Array.isArray(adviceData) ? adviceData : []
    // Latest raised first; id breaks ties (and covers rows without created_at).
    rows.sort((a, b) =>
      (new Date(b.created_at || 0) - new Date(a.created_at || 0)) || ((b.id || 0) - (a.id || 0)))
    setAdvices(rows)
  }, [runId])

  const reloadLists = useCallback(() => {
    const lists = { pay: payList, paid: paidList, payments: paymentList, held: holdList }
    lists[activeTab]?.reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, payList.reload, paidList.reload, paymentList.reload, holdList.reload])

  const reload = useCallback(async () => {
    try {
      await Promise.all([loadRun(), loadAdvices()])
      reloadLists()
    } catch (err) {
      showToast(err.message || 'Could not load this payroll run.', 'danger')
    }
  }, [loadRun, loadAdvices, reloadLists])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setPageLoading(true)
      try {
        await Promise.all([loadRun(), loadAdvices()])
      } catch (err) {
        showToast(err.message || 'Could not load this payroll run.', 'danger')
      }
      if (!cancelled) setPageLoading(false)
    })()
    return () => { cancelled = true }
  }, [loadRun, loadAdvices])

  useEffect(() => {
    if (!companyId) return
    payrollDisbursementApi.settings(companyId).then(setSettings).catch(() => setSettings(null))
    payrollPaymentSources.configStatus(companyId).then(setErpReadiness).catch(() => setErpReadiness(null))
  }, [companyId])

  const cannotDisburse = erpReadiness?.disbursement_ready === false
  const blockers = erpReadiness?.disbursement_blockers || []
  const canPay = Boolean(run?.can_disburse && can.markAsPay && !cannotDisburse)

  // ── selection ────────────────────────────────────────────────────────────
  // Kept across pages and filters: tick people on several pages, or everyone matching the
  // current filter at once. Safe to keep because the server re-checks every one of them —
  // a salary paid or held since it was ticked is refused, not paid twice.
  const isSelectable = useCallback(() => true, [])
  const fetchAllMatching = useCallback(async () => {
    const data = await payrollDisbursementApi.records(runId, {
      state: payFilter,
location_id: locationId,
search: payList.appliedSearch,
      payroll_group_id: groupFilter,
    })
    return data?.results || []
  }, [runId, payFilter, locationId, payList.appliedSearch, groupFilter])
  const selection = useCrossPageSelection(payList.rows, {
    isSelectable,
    fetchAllMatching,
    matchKey: JSON.stringify([runId, payFilter, locationId, groupFilter, payList.appliedSearch]),
    totalMatching: payList.pagination.totalRecords,
  })
  const selectedRows = selection.rows

  const modalRows = useMemo(() => roster.map(toModalRow), [roster])

  // ── actions ──────────────────────────────────────────────────────────────
  const openDisburse = useCallback(async (preset = {}) => {
    setRosterLoading(true)
    try {
      const data = await payrollDisbursementApi.records(runId, 'all')
      setRoster(data?.results || [])
      setModalPreset(preset)
      disburseModal.show()
    } catch (err) {
      showToast(err.message || 'Could not load the run to disburse.', 'danger')
    } finally {
      setRosterLoading(false)
    }
  }, [runId, disburseModal])

  // Arriving from the records sheet with people already ticked there: open the window on
  // them. They may be spread over several pages here, so the window — which holds the
  // whole run — is the place to pick them up.
  useEffect(() => {
    if (pageLoading || !run) return
    try {
      const raw = sessionStorage.getItem(preselectKey(runId))
      if (!raw) return
      sessionStorage.removeItem(preselectKey(runId))
      const ids = JSON.parse(raw).map(String)
      if (ids.length && canPay) openDisburse({ initialSelection: ids })
    } catch {
      // A stale or unreadable preselection just means nothing arrives ticked.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageLoading, run, runId])

  const handleDisburse = useCallback(async (payload) => {
    setSubmitting(true)
    try {
      const result = await payrollDisbursementApi.disburse(runId, payload)
      showToast(result?.message || 'Disbursed.', 'success')
      disburseModal.hide()
      selection.clear()
      await reload()
      if (result?.run_status === 'PAID') {
        showToast('Every salary in this run is now paid in full.', 'success')
      }
    } catch (err) {
      showToast(err.message || 'Disbursement failed.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }, [runId, disburseModal, selection, reload])

  const [emergencyByEmployee, setEmergencyByEmployee] = useState({})
  const columns = useRecordColumns({ emergency: emergencyByEmployee })
  const paidColumns = useRecordColumns({
    withOutstanding: false, withPaymentDate: true, withVoucher: true, companyId,
  })
  // Total disbursed across the rows on this page of the Paid list, under the Paid column:
  // # + Employee, Location, Bank Account, Net | Paid | Paid By, Status, Payment Date, Voucher.
  const paidTotal = paidList.rows.reduce((sum, row) => sum + (parseFloat(row.amount_paid) || 0), 0)
  const paidFooter = [
    { content: 'Disbursed Amount', colSpan: 5, align: 'end', className: 'fw-semibold' },
    {
      content: <span className="font-monospace fw-bold text-success">{formatCurrency(paidTotal)}</span>,
      align: 'end',
    },
    { content: null, colSpan: 4 },
  ]
  const paymentColumns = usePaymentColumns(companyId)

  const toPayColumns = useMemo(
    () => (canPay || can.hold)
      ? [makeSelectionColumn(selection), ...columns]
      : columns,
    [canPay, can.hold, selection, columns])

  if (permissionsLoading || pageLoading) return <LoadingComponent />
  if (!run) {
    return (
      <PageAccessGuard featureName={DISBURSEMENT_FEATURES} requiredAction="view">
        <Card><CardBody className="text-center py-5 text-muted">Payroll run not found.</CardBody></Card>
      </PageAccessGuard>
    )
  }

  const readyAmount = (parseFloat(run.outstanding_total) || 0) - (parseFloat(run.held_amount) || 0)

  const postActions = (
    <>
      {can.hold && run.can_disburse && (
        <AppButton
          variant="soft-danger" size="sm" icon="solar:hand-stars-broken"
          disabled={selectedRows.length === 0}
          title={selectedRows.length ? undefined : 'Tick the people to hold on the To Pay tab'}
          onClick={holdModal.show}>
          Hold{selectedRows.length ? ` (${selectedRows.length})` : ''}
        </AppButton>
      )}
      {can.markAsPay && run.can_disburse && (
        <AppButton
          variant="primary" size="sm" icon="solar:card-send-broken"
          disabled={!canPay}
          loading={rosterLoading}
          title={cannotDisburse ? `Payroll cannot be disbursed for this company. ${blockers.join(' ')}` : undefined}
          onClick={() => openDisburse({
            initialSelection: selectedRows.length ? selectedRows.map((r) => r.employee_id) : null,
          })}>
          {selectedRows.length ? `Disburse ${selectedRows.length} Selected` : 'Disburse'}
        </AppButton>
      )}
    </>
  )

  const tabs = [
    { eventKey: 'pay', label: 'To Pay', icon: 'solar:card-send-broken', badge: counts.payable },
    { eventKey: 'held', label: 'On Hold', icon: 'solar:hand-stars-broken', badge: run.held_count },
    { eventKey: 'paid', label: 'Paid', icon: 'solar:check-circle-broken', badge: counts.paid ?? run.paid_count },
    { eventKey: 'payments', label: 'Payments', icon: 'solar:bill-list-broken' },
    { eventKey: 'advices', label: 'Bank Advices', icon: 'solar:letter-broken', badge: advices.length },
    { eventKey: 'vouchers', label: 'Vouchers', icon: 'solar:document-text-broken' },
  ]

  return (
    <PageAccessGuard featureName={DISBURSEMENT_FEATURES} requiredAction="view">
      <PageTitle title="Payroll Disbursement" subName="Payroll" />

      <DetailsPageHeader
        record={run}
        title={run.run_name}
        subTitle={(
          <span className="d-inline-flex flex-wrap align-items-center gap-2"
            style={{ fontFamily: 'var(--bs-font-sans-serif)' }}>
            <span className="d-inline-flex align-items-center gap-1">
              <IconifyIcon icon="solar:calendar-broken" />
              {run.pay_period_name}
            </span>
            <RunLocationsChip locations={run.locations || []} />
          </span>
        )}
        customStatus={<StatusBadge value={run.status?.toLowerCase()} status_display={run.status_display} />}
        can={{}}
        fallbackUrl={`/payroll/payroll-disbursement?company=${companyId}`}
        showDelete={false}
        showHistory={false}
        showSignatory={false}
        isHrm
        standaloneActions={(
          <AppButton
            variant="soft-secondary" size="sm" icon="solar:document-text-broken"
            onClick={() => router.push(`/payroll/payroll-run-management/${runId}?company_id=${companyId}`)}>
            Payroll Run
          </AppButton>
        )}
        postActions={postActions}
      />

      {cannotDisburse && (
        <Alert variant="danger" className="fs-13">
          <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
          This company cannot be paid from payroll yet. {blockers.join(' ')}
        </Alert>
      )}
      {!run.can_disburse && (
        <Alert variant="secondary" className="fs-13">
          <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
          This run is {run.status_display}. Only an approved run can be paid; its history is
          shown below.
        </Alert>
      )}

      <EmergencyRecordsBanner
        payrollRunId={runId}
        onLoaded={setEmergencyByEmployee}
        refreshKey={`${run.paid_total}-${run.status}`}
      />

      <Row className="g-3 mb-3">
        <Col xs={6} lg>
          <KpiTile label="Net Payroll" value={formatCurrency(run.net_total)} icon="solar:wallet-broken"
            variant="primary" sub={`${run.record_count} employees`} />
        </Col>
        <Col xs={6} lg>
          <KpiTile label="Paid" value={formatCurrency(run.paid_total)} icon="solar:check-circle-broken"
            variant="success" sub={`${run.paid_count} in full · ${run.partial_count} in part`} />
        </Col>
        <Col xs={6} lg>
          <KpiTile label="Ready to Pay" value={formatCurrency(Math.max(0, readyAmount))}
            icon="solar:card-send-broken" variant="info"
            sub={`${counts.payable ?? '—'} salaries`} onClick={() => setActiveTab('pay')} />
        </Col>
        <Col xs={6} lg>
          <KpiTile label="On Hold" value={formatCurrency(run.held_amount)} icon="solar:hand-stars-broken"
            variant="danger" sub={`${run.held_count} salary hold(s)`} onClick={() => setActiveTab('held')} />
        </Col>
      </Row>

      <Card className="mb-3">
        <CardBody>
          <DisbursementProgress
            netTotal={run.net_total}
            paidTotal={run.paid_total}
            heldAmount={run.held_amount}
            partialCount={run.partial_count}
            heldCount={run.held_count}
          />
        </CardBody>
      </Card>

      <Card>
        <CardTabs tabs={tabs} activeKey={activeTab} onSelect={setActiveTab} />
        <CardBody>
          {activeTab === 'pay' && (
            <SmartTableSection
              data={payList.rows}
              columns={selection.active ? toPayColumns : columns}
              can={{ view: false }}
              pagination={payList.pagination}
              {...payList.tableProps}
              searchPlaceholder="Search name, ID or location…"
              requireCompany={false}
              emptyText={payFilter === 'partial'
                ? 'Nobody is part-paid.'
                : (run.held_count ? 'Everyone left to pay is on hold.' : 'Nobody is left to pay.')}
              headerActions={(
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <RecordStateFilter
                    value={payFilter}
                    onChange={setPayFilter}
                    counts={counts}
                    locations={run.locations || []}
                    locationId={locationId}
                    onLocationChange={changeLocation}
                  />
                  <PayrollGroupFilter groups={payrollGroups} value={groupIds} onChange={changeGroups} size={null} />
                </div>
              )}
              searchActions={(canPay || can.hold) ? (
                <AppButton
                  variant={selection.active ? 'danger' : 'outline-primary'}
                  icon={selection.active ? 'solar:close-circle-broken' : 'solar:checklist-minimalistic-broken'}
                  onClick={selection.toggle}>
                  {selection.active ? 'Cancel Selection' : 'Select'}
                </AppButton>
              ) : null}
              bulkActionsSection={selection.active ? (
                <SelectionBanner
                  selection={selection}
                  totalMatching={payList.pagination.totalRecords}
                  pageSize={payList.rows.length}
                >
                  {can.hold && (
                    <AppButton variant="soft-danger" icon="solar:hand-stars-broken"
                      disabled={!selectedRows.length}
                      onClick={holdModal.show}>
                      Hold
                    </AppButton>
                  )}
                  {canPay && (
                    <AppButton variant="success" icon="solar:card-send-broken"
                      disabled={!selectedRows.length}
                      loading={rosterLoading}
                      onClick={() => openDisburse({ initialSelection: selectedRows.map((r) => r.employee_id) })}>
                      Disburse Selected
                    </AppButton>
                  )}
                </SelectionBanner>
              ) : null}
              title="Still Owed"
              titleIcon="solar:card-send-broken"
            />
          )}

          {activeTab === 'held' && (
            <HoldsTable
              holds={holdList.rows}
              list={holdList}
              loading={holdList.loading}
              toolbar={(
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <span className="text-muted fs-13">
                    A held salary is calculated and owed, but nothing can pay it until the hold is released.
                  </span>
                  {can.releaseHold && (
                    <AppButton variant="success" size="sm" icon="solar:lock-unlocked-broken"
                      disabled={releaseIds.length === 0}
                      onClick={releaseModal.show}>
                      Release {releaseIds.length || ''} Selected
                    </AppButton>
                  )}
                </div>
              )}
              selectable={can.releaseHold}
              selectedIds={releaseIds}
              onToggle={(id) => setReleaseIds((prev) => (
                prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]))}
              onToggleAll={(checked, ids) => setReleaseIds(checked ? ids : [])}
              emptyText={holdList.search ? 'No hold matches.' : 'No salary in this run has been held.'}
            />
          )}

          {activeTab === 'paid' && (
            <SmartTableSection
              data={paidList.rows}
              columns={paidColumns}
              footerCells={paidFooter}
              can={{ view: false }}
              pagination={paidList.pagination}
              {...paidList.tableProps}
              searchPlaceholder="Search name, ID or location…"
              requireCompany={false}
              emptyText={paidFilter.startDate || paidFilter.endDate || paidFilter.locationId || groupFilter
                ? 'Nobody paid in full matches these filters.'
                : 'Nobody has been paid in full yet.'}
              headerActions={(
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <PaidFilter
                    value={paidFilter}
                    onChange={changePaidFilter}
                    locations={run.locations || []}
                  />
                  <PayrollGroupFilter groups={payrollGroups} value={groupIds} onChange={changeGroups} size={null} />
                </div>
              )}
              title="Paid in Full"
              titleIcon="solar:check-circle-broken"
            />
          )}

          {activeTab === 'payments' && (
            <SmartTableSection
              data={paymentList.rows}
              columns={paymentColumns}
              can={{ view: false }}
              pagination={paymentList.pagination}
              {...paymentList.tableProps}
              searchPlaceholder="Search name, ID, advice or batch…"
              requireCompany={false}
              rowClassName={(row) => (row.status === 'REVERSED' ? 'text-decoration-line-through text-muted' : '')}
              emptyText="No payments yet."
              title="Payments"
              titleIcon="solar:bill-list-broken"
            />
          )}

          {activeTab === 'advices' && (
            <>
              <BankAdvicesCard
                advices={advices}
                companyId={companyId}
                onGenerate={run.can_disburse && can.generateAdvice ? adviceModal.show : null}
              />
              {canPay && advices.some((a) => a.status === 'ISSUED') && (
                <div className="d-flex flex-wrap gap-2 mt-3">
                  {advices.filter((a) => a.status === 'ISSUED').map((a) => (
                    <AppButton key={a.id} size="sm" variant="soft-success" icon="solar:card-send-broken"
                      onClick={() => openDisburse({ initialMode: 'ADVICE', initialAdviceId: a.id, lockAdvice: true })}>
                      Disburse {a.reference_no}
                    </AppButton>
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === 'vouchers' && (
            <Row className="g-3">
              <Col xs={12}>
                <PayrollDocumentTrace vouchers={run.vouchers} advices={advices}
                  companyId={companyId} payrollRun={run} />
              </Col>
              <Col xs={12}>
                <PayrollVouchersCard data={run.vouchers} companyId={companyId} />
              </Col>
            </Row>
          )}
        </CardBody>
      </Card>

      <PayrollDisbursementModal
        show={disburseModal.open}
        onHide={disburseModal.hide}
        onSubmit={handleDisburse}
        submitting={submitting}
        employees={modalRows}
        roster={modalRows}
        companyId={companyId}
        settings={settings}
        advices={advices}
        runId={runId}
        onAdvicesChanged={loadAdvices}
        {...modalPreset}
      />

      <HoldSalaryModal
        show={holdModal.open}
        onHide={holdModal.hide}
        runId={runId}
        rows={selectedRows}
        onHeld={() => { selection.clear(); reload() }}
      />

      <ReleaseHoldModal
        show={releaseModal.open}
        onHide={releaseModal.hide}
        holdIds={releaseIds}
        onReleased={() => { setReleaseIds([]); reload() }}
      />

      <GenerateBankAdviceModal
        show={adviceModal.open}
        onHide={adviceModal.hide}
        payrollRun={{ id: runId, company: companyId }}
        onGenerated={(advice) => {
          if (advice?.id) {
            router.push(`/payroll/bank-advice/${advice.id}${companyId ? `?company=${companyId}` : ''}`)
          } else {
            loadAdvices()
          }
        }}
      />
    </PageAccessGuard>
  )
}

export default PayrollDisbursementRunPage
