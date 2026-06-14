'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import BankAccountTableSection from './BankAccountTableSection'
import useUrlFilter from '@/hooks/useUrlFilter'
import { useModal } from '@/hooks/useModalView'
import BankFilters from './BankFilters'
import BankAccountModal from '../modals/BankAccountModal'
import ChangeStatusModal from '../modals/ChangeStatusModal'
import AccountDetailsModal from '../modals/AccountDetailsModal'
import { bankApi } from '../utils/bankApi'
import { toArray, parsePagination, EMPTY_PAGINATION, ACCOUNT_STATUS_OPTIONS } from '../utils/helper'
import useOpt from '@/hooks/useOpt'
import { useBankAccountTableConfig } from '../hooks/useBankAccountTableConfig'

const BankAccountTab = ({ companyId, companyOptions = [], onCompanyChange, uiPermissions, showAlert }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const company = companyId
  const pageNo = Number(searchParams.get('page') || '1')
  const pageSize = Number(searchParams.get('page_size') || '10')
  const searchParam = searchParams.get('search') || ''

  const [bank, setBank] = useState('')
  const [status, setStatus] = useState('')
  const [banks, setBanks] = useState([])
  const bankOptions = useOpt(banks, 'id', 'name')
  const [accounts, setAccounts] = useState([])
  const [page, setPage] = useState(EMPTY_PAGINATION)
  const [loading, setLoading] = useState(false)
  const [searchText, setSearchText] = useState(searchParam)
  const [selected, setSelected] = useState(null)
  const [mode, setMode] = useState('create')
  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useState('')
  const [statusOptions, setStatusOptions] = useState([])

  const accountModal = useModal()
  const statusModal = useModal()
  const detailsModal = useModal()

  useEffect(() => {
    if (!company) {
      setBanks([])
      setStatusOptions([])
      return
    }
    ;(async () => {
      try {
        const data = await bankApi.getBankAccountUtils(company)
        setBanks(toArray(data?.banks))
        if (data?.status) {
          setStatusOptions(
            Object.entries(data.status).map(([value, label]) => ({
              value,
              label: String(label),
            }))
          )
        }
      } catch {
        setBanks([])
        setStatusOptions([])
      }
    })()
  }, [company])

  const fetchAccounts = useCallback(
    async (pNum = 1, pSize = 10) => {
      if (!company) {
        setAccounts([])
        return
      }
      setLoading(true)
      try {
        const data = await bankApi.accounts.fetch({ company, bank, status, page: pNum, pageSize: pSize, search: searchParam })
        setAccounts(toArray(data))
        setPage(parsePagination(data))
      } catch (err) {
        showAlert(err.message || 'Failed to fetch bank accounts', 'danger')
      } finally {
        setLoading(false)
      }
    },
    [company, bank, status, searchParam, showAlert],
  )

  useEffect(() => {
    fetchAccounts(pageNo, pageSize)
  }, [fetchAccounts, pageNo, pageSize])

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  const openCreate = useCallback(() => {
    setSelected(null)
    setMode('create')
    setModalError('')
    accountModal.show()
  }, [accountModal])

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

  const onViewDetails = useCallback(
    (row) => {
      setSelected(row)
      detailsModal.show()
    },
    [detailsModal],
  )

  const onChangeStatus = useCallback(
    (row) => {
      setSelected(row)
      setModalError('')
      statusModal.show()
    },
    [statusModal],
  )

  const { columns, actions } = useBankAccountTableConfig({
    openEdit,
    onViewDetails,
    onChangeStatus,
    uiPermissions,
  })

  return (
    <div className="p-3">
      <BankFilters
        companyOptions={companyOptions}
        company={company}
        onCompanyChange={(id) => { setBank(''); setStatus(''); setSearchText(''); onCompanyChange(id) }}
        bankOptions={bankOptions}
        bank={bank}
        onBankChange={(val) => { setBank(val); patchUrl({ page: '1' }) }}
        statusOptions={statusOptions}
        status={status}
        onStatusChange={(val) => { setStatus(val); patchUrl({ page: '1' }) }}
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

      <BankAccountTableSection
        data={accounts}
        columns={columns}
        actions={actions}
        pagination={page}
        tableLoading={loading}
        searchText={searchText}
        onSearchChange={setSearchText}
        onClearSearch={() => setSearchText('')}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        pageSize={pageSize}
        onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
        company={company}
        onRowClick={onViewDetails}
        rowClassName={() => 'entity-list-row cursor-pointer'}
      />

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
