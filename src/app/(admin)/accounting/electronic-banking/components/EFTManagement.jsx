'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { Row, Col, Form, Badge } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import LoadingComponent from '@/components/LoadingComponent'
import useUrlFilter from '@/hooks/useUrlFilter'
import { formatAmount } from '@/utils/numberFormatter'
import DataTablePanel from '../../accounting-configuration/shared/DataTablePanel'
import { toArray } from '../../accounting-configuration/shared/normalize'
import EFTGenerateModal from '../modals/EFTGenerateModal'
import EFTDetailModal from '../modals/EFTDetailModal'
import EFTActionModal from '../modals/EFTActionModal'
import { eftApi, EFT_STATUSES, EFT_STATUS_COLORS, eftActions } from '../utils/eftApi'

/** Electronic Banking (EFT) — generate payment files and track their lifecycle. */
const EFTManagement = ({ uiPermissions, showAlert }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const companyId = searchParams.get('company') || ''

  const [companies, setCompanies] = useState([])
  const [initLoading, setInitLoading] = useState(true)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')

  const [showGenerate, setShowGenerate] = useState(false)
  const [detailId, setDetailId] = useState(null)
  const [action, setAction] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    ;(async () => {
      try {
        const data = await eftApi.lookups.companies()
        const list = toArray(data?.companies ?? data)
        setCompanies(list)
        const current = searchParams.get('company')
        if (!current || !list.some((c) => String(c.id) === String(current))) {
          if (list[0]?.id) patchUrl({ company: String(list[0].id) })
        }
      } catch (e) { showAlert(e.message, 'danger') } finally { setInitLoading(false) }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchData = useCallback(async () => {
    if (!companyId) return
    try {
      setLoading(true)
      const res = await eftApi.fetch({ company: companyId, status })
      setItems(toArray(res?.results ?? res?.data ?? res))
    } catch (e) { showAlert(`Failed to load EFT instructions: ${e.message}`, 'danger') } finally { setLoading(false) }
  }, [companyId, status]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (uiPermissions.canView) fetchData() }, [fetchData, uiPermissions.canView])

  const companyOptions = useMemo(() => companies.map((c) => ({ value: String(c.id), label: c.company_name })), [companies])
  const filtered = search.trim()
    ? items.filter((i) => [i.file_ref, i.settlement_ref, i.channel].some((v) => v?.toLowerCase?.().includes(search.trim().toLowerCase())))
    : items

  const runAction = async (inst, act) => {
    if (act.needs) { setAction({ inst, ...act }); return }
    try { setBusy(true); await eftApi[act.key](inst.id); showAlert('Done', 'success'); await fetchData() }
    catch (e) { showAlert(e.message, 'danger') } finally { setBusy(false) }
  }

  const columns = [
    { key: 'file_ref', header: 'File Ref', render: (r) => <strong>{r.file_ref || '—'}</strong> },
    { key: 'channel', header: 'Channel', render: (r) => <Badge bg="light" text="dark">{r.channel}</Badge> },
    { key: 'file_format', header: 'Format' },
    { key: 'item_count', header: 'Items', render: (r) => <Badge bg="info">{r.item_count}</Badge> },
    { key: 'total_amount', header: 'Total', render: (r) => <span className="fw-semibold">{formatAmount(r.total_amount)}</span> },
    { key: 'status', header: 'Status', render: (r) => <Badge bg={EFT_STATUS_COLORS[r.status] || 'secondary'}>{r.status_display || r.status}</Badge> },
    {
      key: 'actions', header: 'Actions', style: { width: 200 },
      render: (r) => {
        const acts = uiPermissions.canUpdate ? eftActions(r) : []
        return (
          <div className="d-flex gap-1 flex-wrap">
            <AppButton variant="soft-secondary" size="sm" title="View" onClick={() => setDetailId(r.id)}><IconifyIcon icon="solar:eye-broken" /></AppButton>
            {acts.map((a) => (
              <AppButton key={a.key} variant={a.variant} size="sm" title={a.label} disabled={busy} onClick={() => runAction(r, a)}>
                <IconifyIcon icon={a.icon} />
              </AppButton>
            ))}
          </div>
        )
      },
    },
  ]

  if (initLoading) return <LoadingComponent subName="Accounting" title="Electronic Banking" message="Loading companies…" />

  return (
    <div>
      <div className="p-3 border-bottom bg-light-subtle">
        <Row className="g-2 align-items-end">
          <Col md={4}>
            <Form.Label className="small text-muted mb-1">Company</Form.Label>
            <Form.Select value={companyId} onChange={(e) => patchUrl({ company: e.target.value })}>
              {companyOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Form.Select>
          </Col>
          <Col md={3}>
            <Form.Label className="small text-muted mb-1">Status</Form.Label>
            <Form.Select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {EFT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </Form.Select>
          </Col>
        </Row>
      </div>

      <DataTablePanel
        loading={loading}
        items={filtered}
        columns={columns}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search by file ref, settlement ref or channel…"
        canCreate={uiPermissions.canCreate}
        onCreate={() => setShowGenerate(true)}
        createLabel="Generate EFT File"
        emptyIcon="solar:server-broken"
        emptyTitle="No EFT instructions"
        emptySubtitle="Generate a payment file from approved/released payments to begin."
        footerNote={`Showing ${filtered.length} instruction(s)`}
      />

      <EFTGenerateModal show={showGenerate} companyId={companyId} onHide={() => setShowGenerate(false)} onSaved={() => { setShowGenerate(false); fetchData() }} showAlert={showAlert} />
      <EFTDetailModal eftId={detailId} onHide={() => setDetailId(null)} showAlert={showAlert} />
      <EFTActionModal action={action} onHide={() => setAction(null)} onDone={() => { setAction(null); fetchData() }} showAlert={showAlert} />
    </div>
  )
}

export default EFTManagement
