import { useState, useEffect, useCallback } from 'react'
import { Badge, Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'
import DataTablePanel from '../../accounting-configuration/shared/DataTablePanel'
import { reconciliationApi, RECON_STATUS_COLORS } from '../utils/reconciliationApi'
import { toArray } from '../../accounting-configuration/shared/normalize'

/** Reconciliations: GL vs statement balance, close when matched. */
const ReconciliationTableSection = ({ bankAccount, uiPermissions, showAlert }) => {
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [search, setSearch] = useState('')
  const [busy, setBusy] = useState(false)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const res = await reconciliationApi.recons.fetch({ bankAccount: bankAccount || undefined })
      setItems(toArray(res?.results ?? res?.data ?? res))
    } catch (e) { showAlert(`Failed to load reconciliations: ${e.message}`, 'danger') } finally { setLoading(false) }
  }, [bankAccount]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (uiPermissions.canView) fetchData() }, [fetchData, uiPermissions.canView])

  const filtered = items

  const close = async (r) => {
    try { setBusy(true); await reconciliationApi.recons.close(r.id); showAlert('Reconciliation closed', 'success'); await fetchData() }
    catch (e) { showAlert(e.message, 'danger') } finally { setBusy(false) }
  }

  const reopen = async (r) => {
    if (!window.confirm('Re-open this reconciliation? It will become editable again and matching can resume.')) return
    try { setBusy(true); await reconciliationApi.recons.reopen(r.id); showAlert('Reconciliation re-opened', 'success'); await fetchData() }
    catch (e) { showAlert(e.message, 'danger') } finally { setBusy(false) }
  }

  const columns = [
    { key: 'created_at', header: 'Created', render: (r) => r.created_at ? new Date(r.created_at).toLocaleDateString() : '—' },
    { key: 'gl_balance', header: 'GL Balance', render: (r) => formatAmount(r.gl_balance) },
    { key: 'statement_balance', header: 'Statement', render: (r) => formatAmount(r.statement_balance) },
    { key: 'reconciled_balance', header: 'Reconciled', render: (r) => formatAmount(r.reconciled_balance) },
    {
      key: 'diff', header: 'Difference',
      render: (r) => {
        const d = Number(r.statement_balance || 0) - Number(r.gl_balance || 0)
        return <span className={d === 0 ? 'text-success' : 'text-danger'}>{formatAmount(d)}</span>
      },
    },
    { key: 'status', header: 'Status', render: (r) => <Badge bg={RECON_STATUS_COLORS[r.status] || 'secondary'}>{r.status}</Badge> },
    {
      key: 'actions', header: 'Actions', style: { width: 130 },
      render: (r) => {
        if (!uiPermissions.canUpdate) return null
        return r.status === 'CLOSED' ? (
          <Button variant="soft-secondary" size="sm" disabled={busy} onClick={() => reopen(r)}>
            <IconifyIcon icon="solar:lock-keyhole-unlocked-broken" className="me-1" />Re-open
          </Button>
        ) : (
          <Button variant="soft-success" size="sm" disabled={busy} onClick={() => close(r)}>
            <IconifyIcon icon="solar:lock-keyhole-broken" className="me-1" />Close
          </Button>
        )
      },
    },
  ]

  return (
    <DataTablePanel
      loading={loading}
      items={filtered}
      columns={columns}
      search={search}
      onSearch={setSearch}
      searchPlaceholder="Search reconciliations…"
      emptyIcon="solar:checklist-minimalistic-broken"
      emptyTitle="No reconciliations"
      emptySubtitle="Reconciliations are created from matched statements; close them when the difference is zero."
      footerNote={`Showing ${filtered.length} reconciliation(s)`}
    />
  )
}

export default ReconciliationTableSection
