import { useState, useEffect, useCallback } from 'react'
import { Badge, Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'
import DataTablePanel from '../../accounting-configuration/shared/DataTablePanel'
import ImportStatementModal from '../modals/ImportStatementModal'
import StatementDetailModal from '../modals/StatementDetailModal'
import { reconciliationApi, STATEMENT_STATUSES, STATEMENT_STATUS_COLORS } from '../utils/reconciliationApi'
import { toArray } from '../../accounting-configuration/shared/normalize'

/** Bank statements: import (file upload), list, and open the matching workbench. */
const StatementTableSection = ({ bankAccount, bankAccounts, uiPermissions, showAlert }) => {
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [showImport, setShowImport] = useState(false)
  const [detailId, setDetailId] = useState(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const res = await reconciliationApi.statements.fetch({ bankAccount: bankAccount || undefined, status })
      setItems(toArray(res?.results ?? res?.data ?? res))
    } catch (e) { showAlert(`Failed to load statements: ${e.message}`, 'danger') } finally { setLoading(false) }
  }, [bankAccount, status]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (uiPermissions.canView) fetchData() }, [fetchData, uiPermissions.canView])

  const filtered = search.trim()
    ? items.filter((s) => [s.bank_account_number, s.import_ref].some((v) => v?.toLowerCase?.().includes(search.trim().toLowerCase())))
    : items

  const columns = [
    { key: 'statement_date', header: 'Statement Date' },
    { key: 'bank_account_number', header: 'Bank A/C', render: (r) => r.bank_account_number || '—' },
    { key: 'period', header: 'Period', render: (r) => `${r.period_start || '—'} → ${r.period_end || '—'}` },
    { key: 'opening_balance', header: 'Opening', render: (r) => formatAmount(r.opening_balance) },
    { key: 'closing_balance', header: 'Closing', render: (r) => formatAmount(r.closing_balance) },
    { key: 'line_count', header: 'Lines', render: (r) => <Badge bg="info">{r.line_count}</Badge> },
    { key: 'status', header: 'Status', render: (r) => <Badge bg={STATEMENT_STATUS_COLORS[r.status] || 'secondary'}>{r.status}</Badge> },
    {
      key: 'actions', header: 'Actions', style: { width: 120 },
      render: (r) => (
        <Button variant="soft-primary" size="sm" onClick={() => setDetailId(r.id)}>
          <IconifyIcon icon="solar:tuning-square-broken" className="me-1" />Match
        </Button>
      ),
    },
  ]

  return (
    <>
      <div className="px-3 pt-3">
        <select className="form-select form-select-sm w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {STATEMENT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>
      <DataTablePanel
        loading={loading}
        items={filtered}
        columns={columns}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search by bank A/C or import ref…"
        canCreate={uiPermissions.canCreate}
        onCreate={() => setShowImport(true)}
        createLabel="Import Statement"
        emptyIcon="solar:document-text-broken"
        emptyTitle="No bank statements"
        emptySubtitle="Import a bank statement file (CSV / Excel / OFX) to start reconciling."
        footerNote={`Showing ${filtered.length} statement(s)`}
      />

      <ImportStatementModal
        show={showImport}
        bankAccounts={bankAccounts}
        defaultBankAccount={bankAccount}
        onHide={() => setShowImport(false)}
        onSaved={() => { setShowImport(false); fetchData() }}
        showAlert={showAlert}
      />

      <StatementDetailModal
        statementId={detailId}
        onHide={() => setDetailId(null)}
        onChanged={fetchData}
        showAlert={showAlert}
      />
    </>
  )
}

export default StatementTableSection
