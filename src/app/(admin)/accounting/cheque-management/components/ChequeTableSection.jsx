import { useState, useEffect, useMemo, useCallback } from 'react'
import { Badge, Button, Dropdown } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import DataTablePanel from '../../accounting-configuration/shared/DataTablePanel'
import ChequeModal from '../modals/ChequeModal'
import ChequeActionModal from '../modals/ChequeActionModal'
import ChequeDetailModal from '../modals/ChequeDetailModal'
import ChequePrintModal from '../modals/ChequePrintModal'
import ChequeReprintModal from '../modals/ChequeReprintModal'
import { chequeApi } from '../utils/chequeApi'
import { chequePrintApi } from '../utils/chequePrintApi'
import { toArray, parsePagination, fmt, STATUS_COLORS, allowedActions, DIRECTIONS, CHEQUE_STATUSES } from '../utils/helper'

/**
 * Cheque register (mode="register") and post-dated-cheque register (mode="pdc").
 * Owns create, lifecycle transitions, and a detail drill-down with cross-links.
 */
const ChequeTableSection = ({ mode = 'register', companyId, bankAccount, bankAccounts, uiPermissions, showAlert }) => {
  const isPdc = mode === 'pdc'

  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState({ currentPage: 1, totalPage: 1, totalRecords: 0 })
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const [direction, setDirection] = useState('')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')

  const [showModal, setShowModal] = useState(false)
  const [createDirection, setCreateDirection] = useState('ISSUED')
  const [editCheque, setEditCheque] = useState(null)

  const [action, setAction] = useState(null) // { cheque, key, needs, label }
  const [detailId, setDetailId] = useState(null)
  const [printCheque, setPrintCheque] = useState(null)
  const [reprintCheque, setReprintCheque] = useState(null)
  const [templates, setTemplates] = useState([])
  const [busy, setBusy] = useState(false)

  const fetchData = useCallback(async () => {
    if (!companyId) return
    try {
      setLoading(true)
      if (isPdc) {
        const res = await chequeApi.cheques.pdcRegister({ company: companyId, direction })
        setItems(toArray(res?.results ?? res?.data ?? res))
        setPagination({ currentPage: 1, totalPage: 1, totalRecords: 0 })
      } else {
        const res = await chequeApi.cheques.fetch({ company: companyId, direction, status, bankAccount, page, pageSize })
        setItems(toArray(res?.results ?? res?.data ?? res))
        setPagination(parsePagination(res))
      }
    } catch (e) {
      showAlert(`Failed to load cheques: ${e.message}`, 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, bankAccount, direction, status, page, pageSize, isPdc]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { setPage(1) }, [companyId, bankAccount, direction, status])
  useEffect(() => { if (uiPermissions.canView) fetchData() }, [fetchData, uiPermissions.canView])

  // Templates power the print/reprint dialogs (loaded once per company).
  useEffect(() => {
    if (!companyId) return
    chequePrintApi.templates.fetch(companyId)
      .then((res) => setTemplates(toArray(res?.data ?? res?.results ?? res)))
      .catch(() => setTemplates([]))
  }, [companyId])

  const openPrint = (cheque) => {
    if ((cheque.print_count || 0) > 0) setReprintCheque(cheque)
    else setPrintCheque(cheque)
  }

  // Unposted cheques (DRAFT issued / RECEIVED incoming) can be edited.
  const isEditable = (r) => (r.direction === 'ISSUED' && r.status === 'DRAFT') || (r.direction === 'RECEIVED' && r.status === 'RECEIVED')

  const openEdit = async (r) => {
    if (!uiPermissions.canUpdate) return showAlert('You do not have permission to edit cheques', 'warning')
    try {
      setBusy(true)
      const detail = await chequeApi.cheques.get(r.id)
      setEditCheque(detail?.data ?? detail)
    } catch (e) {
      showAlert(e.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return items
    return items.filter((c) =>
      [c.cheque_number, c.payee_name, c.drawer_name, c.bank_account_number].some((v) => v?.toLowerCase?.().includes(q)),
    )
  }, [items, search])

  const openCreate = (dir) => {
    if (!uiPermissions.canCreate) return showAlert('You do not have permission to create cheques', 'warning')
    setCreateDirection(dir); setShowModal(true)
  }

  const runSimpleAction = async (cheque, key) => {
    try {
      setBusy(true)
      await chequeApi.cheques[key](cheque.id)
      showAlert('Done', 'success')
      await fetchData()
    } catch (e) {
      showAlert(e.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const handleAction = (cheque, act) => {
    if (act.needs) setAction({ cheque, ...act })
    else runSimpleAction(cheque, act.key)
  }

  const columns = [
    { key: 'cheque_number', header: 'Cheque No', render: (r) => <strong>{r.cheque_number}</strong> },
    {
      key: 'direction', header: 'Direction',
      render: (r) => <Badge bg={r.direction === 'ISSUED' ? 'primary' : 'info'}>{r.direction_display || r.direction}</Badge>,
    },
    { key: 'bank_account_number', header: 'Bank A/C', render: (r) => r.bank_account_number || '—' },
    { key: 'party', header: 'Payee / Drawer', render: (r) => r.payee_name || r.drawer_name || '—' },
    { key: 'amount', header: 'Amount', render: (r) => <span className="fw-semibold">{fmt(r.amount)}</span> },
    { key: 'cheque_date', header: 'Cheque Date' },
    {
      key: 'status', header: 'Status',
      render: (r) => (
        <Badge bg={STATUS_COLORS[r.status] || 'secondary'}>
          {r.status_display || r.status}{r.is_post_dated ? ' · PDC' : ''}
        </Badge>
      ),
    },
    {
      key: 'actions', header: 'Actions', style: { width: 220 },
      render: (r) => {
        const acts = uiPermissions.canUpdate ? allowedActions(r) : []
        return (
          <div className="d-flex gap-1 flex-wrap">
            <Button variant="soft-secondary" size="sm" title="View" onClick={() => setDetailId(r.id)}>
              <IconifyIcon icon="solar:eye-broken" />
            </Button>
            {r.direction === 'ISSUED' && r.status !== 'CANCELLED' && (
              <Button variant="soft-info" size="sm" title={(r.print_count || 0) > 0 ? 'Reprint' : 'Print'} onClick={() => openPrint(r)}>
                <IconifyIcon icon="solar:printer-broken" />
              </Button>
            )}
            {uiPermissions.canUpdate && isEditable(r) && (
              <Button variant="soft-primary" size="sm" title="Edit" disabled={busy} onClick={() => openEdit(r)}>
                <IconifyIcon icon="solar:pen-2-broken" />
              </Button>
            )}
            {acts.slice(0, 3).map((a) => (
              <Button key={a.key} variant={a.variant} size="sm" title={a.label} disabled={busy}
                onClick={() => handleAction(r, a)}>
                <IconifyIcon icon={a.icon} />
              </Button>
            ))}
            {acts.length > 3 && (
              <Dropdown>
                <Dropdown.Toggle variant="soft-secondary" size="sm" className="btn-icon" />
                <Dropdown.Menu align="end">
                  {acts.slice(3).map((a) => (
                    <Dropdown.Item key={a.key} disabled={busy} onClick={() => handleAction(r, a)}>
                      <IconifyIcon icon={a.icon} className="me-2" />{a.label}
                    </Dropdown.Item>
                  ))}
                </Dropdown.Menu>
              </Dropdown>
            )}
          </div>
        )
      },
    },
  ]

  return (
    <>
      {/* secondary filter row */}
      <div className="px-3 pt-3 d-flex gap-2 flex-wrap align-items-center">
        <select className="form-select form-select-sm w-auto" value={direction} onChange={(e) => setDirection(e.target.value)}>
          <option value="">All directions</option>
          {DIRECTIONS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
        </select>
        {!isPdc && (
          <select className="form-select form-select-sm w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {CHEQUE_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        )}
        {isPdc && <Badge bg="info" className="ms-1">Showing un-cleared post-dated cheques</Badge>}
      </div>

      <DataTablePanel
        loading={loading}
        items={filtered}
        columns={columns}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search by cheque no, party or bank A/C…"
        canCreate={uiPermissions.canCreate && !isPdc}
        emptyIcon="solar:bill-list-broken"
        emptyTitle={isPdc ? 'No post-dated cheques' : 'No cheques'}
        emptySubtitle={isPdc ? 'Post-dated cheques awaiting their due date appear here.' : 'Record issued or received cheques to track them through clearing.'}
        footerNote={`Showing ${filtered.length}${isPdc ? '' : ` of ${pagination.totalRecords}`} cheque(s)`}
        pagination={isPdc ? null : pagination}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        rightActions={!isPdc && uiPermissions.canCreate ? (
          <Dropdown>
            <Dropdown.Toggle variant="primary">
              <IconifyIcon icon="solar:plus-broken" className="me-1" /> New Cheque
            </Dropdown.Toggle>
            <Dropdown.Menu align="end">
              <Dropdown.Item onClick={() => openCreate('ISSUED')}>
                <IconifyIcon icon="solar:arrow-right-up-broken" className="me-2" />Issued (outgoing)
              </Dropdown.Item>
              <Dropdown.Item onClick={() => openCreate('RECEIVED')}>
                <IconifyIcon icon="solar:arrow-left-down-broken" className="me-2" />Received (incoming)
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>
        ) : null}
      />

      <ChequeModal
        show={showModal || !!editCheque}
        direction={editCheque ? editCheque.direction : createDirection}
        cheque={editCheque}
        companyId={companyId}
        bankAccounts={bankAccounts}
        defaultBankAccount={bankAccount}
        onHide={() => { setShowModal(false); setEditCheque(null) }}
        onSaved={() => { setShowModal(false); setEditCheque(null); fetchData() }}
        showAlert={showAlert}
      />

      <ChequeActionModal
        action={action}
        onHide={() => setAction(null)}
        onDone={() => { setAction(null); fetchData() }}
        showAlert={showAlert}
      />

      <ChequeDetailModal
        chequeId={detailId}
        onHide={() => setDetailId(null)}
        showAlert={showAlert}
      />

      <ChequePrintModal
        cheque={printCheque}
        templates={templates}
        onHide={() => setPrintCheque(null)}
        onPrinted={() => { setPrintCheque(null); fetchData() }}
        showAlert={showAlert}
      />

      <ChequeReprintModal
        cheque={reprintCheque}
        templates={templates}
        onHide={() => setReprintCheque(null)}
        onReprinted={() => { setReprintCheque(null); fetchData() }}
        showAlert={showAlert}
      />
    </>
  )
}

export default ChequeTableSection
