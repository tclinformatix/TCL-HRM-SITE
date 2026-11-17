'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Col, Row } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import StatusBadge from '@/components/ui/StatusBadge'
import SmartTableSection from '@/components/table/SmartTableSection'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import { ReasonModal } from '@/components/sales/DocumentParts'
import { writeOffApi } from '@/components/sales/salesApi'
import { OPEN_ITEM_KINDS, WRITE_OFF_REASONS, WRITE_OFF_STATUSES, labelOf, money } from '@/components/sales/salesHelpers'
import useModulePermissions from '@/hooks/useModulePermissions'
import useServerList from '@/hooks/useServerList'
import useUrlFilter from '@/hooks/useUrlFilter'
import { fetchCompanies } from '@/utils/erpHttp'
import { showToast } from '@/utils/toast'

/**
 * The write-off queue. Write-offs are raised from Collections; a second person holding
 * ('write-offs', 'approve') posts them here (Dr Bad debt / Cr Receivable).
 */
const WriteOffsPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const { loading: permissionsLoading, can } = useModulePermissions('write-offs', ['view', 'approve', 'reverse', 'cancel', 'audit-view', 'audit-view-model'])
  const [companies, setCompanies] = useState([])
  const [me, setMe] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [reverse, setReverse] = useState(null)
  const [busy, setBusy] = useState(false)
  const [historyRow, setHistoryRow] = useState(null)
  const [showAll, setShowAll] = useState(false)
  const fetchHistory = useCallback(() => writeOffApi.history(historyRow?.id), [historyRow])
  const company = searchParams.get('company') || ''
  const status = searchParams.get('status') || ''
  const reason = searchParams.get('reason') || ''

  useEffect(() => {
    fetchCompanies().then((list) => {
      setCompanies(list)
      if (!list.some((c) => String(c.id) === String(company)) && list[0]?.id) patchUrl({ company: String(list[0].id) })
    }).catch((err) => showToast(err.message, 'danger'))
    writeOffApi.lookups().then((r) => setMe(r?.data?.employee_id ?? null)).catch(() => setMe(null))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const list = useServerList(writeOffApi.fetch, {
    params: { company, status, reason },
    enabled: Boolean(company),
    onError: (err) => showToast(err.message || 'Failed to load write-offs', 'danger'),
  })

  const act = useCallback(async (row, path, body) => {
    setBusy(true)
    try {
      const res = await writeOffApi.action(row.id, path, body)
      showToast(res?.message || 'Done', 'success')
      setConfirm(null)
      setReverse(null)
      list.reload()
    } catch (err) {
      showToast(err.message || 'Action failed', 'danger')
    } finally {
      setBusy(false)
    }
  }, [list])

  const columns = useMemo(() => [
    { key: 'document_no', label: 'Write-off', width: 170, render: (v) => <span className="font-monospace">{v}</span> },
    { key: 'customer_name', label: 'Customer', width: 200 },
    { key: 'target_reference', label: 'Item', width: 200, render: (v, r) => <><span className="font-monospace">{v}</span> <span className="text-muted fs-11">{OPEN_ITEM_KINDS[r.kind]}</span></> },
    { key: 'write_off_date', label: 'Date', width: 110 },
    { key: 'reason', label: 'Reason', width: 190, render: (v) => labelOf(WRITE_OFF_REASONS, v) },
    { key: 'amount', label: 'Amount', width: 130, align: 'end', render: (v) => <span className="font-monospace">{money(v)}</span> },
    { key: 'created_by', label: 'Raised By', width: 160, render: (v) => v || '—' },
    { key: 'voucher_no', label: 'Voucher', width: 150, render: (v) => (v ? <span className="font-monospace">{v}</span> : '—') },
    { key: 'status', label: 'Status', width: 120, align: 'center', render: (v) => <StatusBadge value={v} status_display={labelOf(WRITE_OFF_STATUSES, v)} /> },
  ], [])

  const actions = useMemo(() => [
    {
 key: 'view',
label: 'Customer',
visible: () => true,
      onClick: (row) => router.push(`/sales-management/collections?company=${company}&customer=${row.customer}`) 
},
    { key: 'history', label: 'History', visible: () => can.auditView, onClick: (row) => setHistoryRow(row) },
    { key: 'cancel', label: 'Cancel', visible: (row) => row.status === 'DRAFT' && can.cancel, onClick: (row) => setConfirm({ row, path: 'cancel' }) },
    { key: 'reverse', label: 'Reverse', visible: (row) => row.status === 'POSTED' && can.reverse, onClick: (row) => setReverse(row) },
    {
 key: 'approve',
label: 'Post',
visible: (row) => row.status === 'DRAFT' && can.approve && row.created_by_id !== me,
      onClick: (row) => setConfirm({ row, path: 'post' }) 
},
  ], [can.cancel, can.reverse, can.approve, can.auditView, me, company, router])

  if (permissionsLoading) return <LoadingComponent subName="Sales Management" title="Write-offs" message="Loading..." />

  const applied = [['status', 'Status', WRITE_OFF_STATUSES], ['reason', 'Reason', WRITE_OFF_REASONS]]
    .filter(([key]) => searchParams.get(key)).map(([key, label, options]) => ({ key, label, value: labelOf(options, searchParams.get(key)) }))

  return (
    <PageAccessGuard featureName="write-offs" requiredAction="view">
      <PageTitle title="Write-offs" subName="Sales Management" />
      <Row>
        <Col xl={12}>
          <FilterContainer activeFilterCount={applied.length} appliedFilters={applied} onRemoveFilter={(key) => patchUrl({ [key]: '' })}>
            <Row className="g-2 align-items-stretch">
              <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
                <CompanyFilter options={companies.map((c) => ({ value: String(c.id), label: c.company_name }))} value={company}
                  onChange={(e) => patchUrl({ company: e.target.value, status: '', reason: '' })} />
              </Col>
              <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
                <UniversalSearchableDropdown className="h-100 w-100 d-flex flex-column" label="Statuses" options={WRITE_OFF_STATUSES} value={status}
                  onChange={(e) => patchUrl({ status: e.target.value })} placeholder="All Statuses" showIcon={false} disabled={!company} />
              </Col>
              <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
                <UniversalSearchableDropdown className="h-100 w-100 d-flex flex-column" label="Reasons" options={WRITE_OFF_REASONS} value={reason}
                  onChange={(e) => patchUrl({ reason: e.target.value })} placeholder="All Reasons" showIcon={false} disabled={!company} />
              </Col>
            </Row>
            <FilterActionButtons className="mt-2" showReset onReset={() => patchUrl({ status: '', reason: '' })} resetDisabled={applied.length === 0}
              showHistory={can.auditViewModel} onHistory={() => setShowAll(true)} />
          </FilterContainer>
          <SmartTableSection title="All Write-offs" titleIcon="solar:bill-cross-broken" data={list.rows} columns={columns} actions={actions} company={company}
            pagination={list.pagination} {...list.tableProps} searchPlaceholder="Search write-off or item…" emptyText="No Write-offs Found."
            selectCompanyText="Select A Company To Load Records." />
        </Col>
      </Row>
      <ActionConfirmModal show={Boolean(confirm)} onHide={() => setConfirm(null)} onConfirm={() => act(confirm.row, confirm.path)} submitting={busy}
        actionName={confirm?.path === 'post' ? 'Post Write-off' : 'Cancel Write-off'} variant={confirm?.path === 'post' ? 'success' : 'danger'}
        icon={confirm?.path === 'post' ? 'solar:check-circle-broken' : 'solar:close-circle-broken'} itemName={confirm?.row.document_no}
        message={confirm?.path === 'post'
          ? `Write off ${money(confirm?.row.amount)} of ${confirm?.row.target_reference}? Bad debt is charged and the receivable is reduced.`
          : 'Drop this draft write-off?'} />
      <ReasonModal show={Boolean(reverse)} onHide={() => setReverse(null)} title="Reverse Write-off" submitLabel="Reverse"
        message="The write-off voucher is undone and the item is open again." onSubmit={({ reason: text }) => act(reverse, 'reverse', { reason: text })} />
      <RecordHistoryModal show={Boolean(historyRow)} onHide={() => setHistoryRow(null)} fetchData={fetchHistory}
        modelName={`Write-off: ${historyRow?.document_no || ''}`} />
      <HistoryViewModal show={showAll} onHide={() => setShowAll(false)} fetchData={writeOffApi.modelHistory} />
    </PageAccessGuard>
  )
}

export default WriteOffsPage
