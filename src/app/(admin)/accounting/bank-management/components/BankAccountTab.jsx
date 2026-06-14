'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import { Badge, Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import PaginationBar from '@/components/PaginationBar'
import useUrlFilter from '@/hooks/useUrlFilter'
import { useModal } from '@/hooks/useModalView'
import BankFilters from './BankFilters'
import BankAccountModal from '../modals/BankAccountModal'
import ChangeStatusModal from '../modals/ChangeStatusModal'
import AccountDetailsModal from '../modals/AccountDetailsModal'
import { bankApi } from '../utils/bankApi'
import { toArray, parsePagination, EMPTY_PAGINATION, toOpt, ACCOUNT_STATUS_OPTIONS, STATUS_COLORS } from '../utils/helper'

const BankAccountTab = ({ companyOptions = [], uiPermissions, showAlert }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const company = searchParams.get('company') || ''
  const [bank, setBank] = useState('')
  const [status, setStatus] = useState('')
  const [bankOptions, setBankOptions] = useState([])
  const [accounts, setAccounts] = useState([])
  const [page, setPage] = useState(EMPTY_PAGINATION)
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const [mode, setMode] = useState('create')
  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useState('')

  const accountModal = useModal()
  const statusModal = useModal()
  const detailsModal = useModal()

  // Load banks (for the Bank filter + create modal) when company changes.
  useEffect(() => {
    if (!company) {
      setBankOptions([])
      return
    }
    ;(async () => {
      try {
        const data = await bankApi.banks.fetch({ company, pageSize: 100 })
        setBankOptions(toOpt(toArray(data), (b) => b.id, (b) => b.name))
      } catch {
        setBankOptions([])
      }
    })()
  }, [company])

  const fetchAccounts = useCallback(
    async (pageNo = 1) => {
      if (!company) {
        setAccounts([])
        return
      }
      setLoading(true)
      try {
        const data = await bankApi.accounts.fetch({ company, bank, status, page: pageNo })
        setAccounts(toArray(data))
        setPage(parsePagination(data))
      } catch (err) {
        showAlert(err.message || 'Failed to fetch bank accounts', 'danger')
      } finally {
        setLoading(false)
      }
    },
    [company, bank, status, showAlert],
  )

  useEffect(() => {
    fetchAccounts(1)
  }, [fetchAccounts])

  const openCreate = () => {
    setSelected(null)
    setMode('create')
    setModalError('')
    accountModal.show()
  }

  const openEdit = useCallback(
    async (row) => {
      setModalError('')
      setMode('edit')
      try {
        const detail = await bankApi.accounts.get(row.id) // list serializer lacks address/tagged account etc.
        setSelected(detail)
        accountModal.show()
      } catch (err) {
        showAlert(err.message || 'Failed to load account', 'danger')
      }
    },
    [accountModal, showAlert],
  )

  const handleSave = async (payload) => {
    setSubmitting(true)
    setModalError('')
    try {
      if (mode === 'create') {
        await bankApi.accounts.create(payload)
        showAlert('Bank account created', 'success')
      } else {
        await bankApi.accounts.update(selected.id, payload)
        showAlert('Bank account updated', 'success')
      }
      accountModal.hide()
      fetchAccounts(page.currentPage)
    } catch (err) {
      setModalError(err.message || 'Failed to save bank account')
    } finally {
      setSubmitting(false)
    }
  }

  const handleStatusChange = async ({ status: to, note }) => {
    setSubmitting(true)
    setModalError('')
    try {
      await bankApi.accounts.changeStatus(selected.id, { status: to, note })
      showAlert('Status updated', 'success')
      statusModal.hide()
      fetchAccounts(page.currentPage)
    } catch (err) {
      setModalError(err.message || 'Failed to change status')
    } finally {
      setSubmitting(false)
    }
  }

  const columns = useMemo(
    () => [
      { key: 'account_name', label: 'Account', render: (v, r) => <span className="fw-semibold">{v || r.account_number}</span> },
      { key: 'account_number', label: 'Number', render: (v) => <small className="text-muted">{v}</small> },
      { key: 'bank_name', label: 'Bank', render: (v) => v || '—' },
      { key: 'account_type_display', label: 'Type', render: (v) => <small>{v || '—'}</small> },
      { key: 'currency_code', label: 'Currency', render: (v) => v || '—' },
      { key: 'status', label: 'Status', render: (v) => <Badge bg={STATUS_COLORS[v] ?? 'secondary'}>{v}</Badge> },
    ],
    [],
  )

  const actions = useMemo(
    () =>
      [
        {
          key: 'details',
          label: 'GL Balance & History',
          icon: 'solar:eye-broken',
          variant: 'soft-secondary',
          onClick: (r) => {
            setSelected(r)
            detailsModal.show()
          },
        },
        {
          key: 'status',
          label: 'Change Status',
          icon: 'solar:shield-keyhole-broken',
          variant: 'soft-info',
          visible: uiPermissions.canUpdate,
          onClick: (r) => {
            setSelected(r)
            setModalError('')
            statusModal.show()
          },
        },
        {
          key: 'edit',
          label: 'Edit Account',
          icon: 'solar:pen-2-broken',
          variant: 'soft-warning',
          visible: uiPermissions.canUpdate,
          onClick: openEdit,
        },
      ].filter((a) => a.visible !== false),
    [uiPermissions, openEdit], // eslint-disable-line react-hooks/exhaustive-deps
  )

  return (
    <div className="p-3">
      <BankFilters
        companyOptions={companyOptions}
        company={company}
        onCompanyChange={(id) => { setBank(''); setStatus(''); patchUrl({ company: id }) }}
        bankOptions={bankOptions}
        bank={bank}
        onBankChange={setBank}
        statusOptions={toOpt(ACCOUNT_STATUS_OPTIONS, (o) => o.value, (o) => o.label)}
        status={status}
        onStatusChange={setStatus}
        createLabel="Add Bank Account"
        onCreate={openCreate}
        canCreate={uiPermissions.canCreate}
      />

      {!company && (
        <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-3 small d-flex align-items-start">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
          <span>Select a company to view and manage its bank accounts.</span>
        </div>
      )}

      <Card className="border mb-2">
        <CardBody className="p-0">
          <TableView
            data={accounts}
            columns={columns}
            actions={actions}
            loading={loading}
            bordered
            srStartsFrom={Number((page.currentPage - 1) * 10)}
            emptyText={company ? 'No bank accounts found for the selected filters.' : 'Select a company to load bank accounts.'}
          />
        </CardBody>
      </Card>

      <PaginationBar info={page} onPage={(p) => fetchAccounts(p)} />

      <BankAccountModal
        show={accountModal.open}
        mode={mode}
        account={selected}
        companyId={company}
        onHide={accountModal.hide}
        onSave={handleSave}
        submitting={submitting}
        error={modalError}
        showAlert={showAlert}
      />
      <ChangeStatusModal
        show={statusModal.open}
        account={selected}
        onHide={statusModal.hide}
        onConfirm={handleStatusChange}
        submitting={submitting}
        error={modalError}
      />
      <AccountDetailsModal show={detailsModal.open} account={selected} onHide={detailsModal.hide} showAlert={showAlert} />
    </div>
  )
}

export default BankAccountTab
