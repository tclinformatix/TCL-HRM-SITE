'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import BankTableSection from './BankTableSection'
import useUrlFilter from '@/hooks/useUrlFilter'
import { useModal } from '@/hooks/useModalView'
import BankFilters from './BankFilters'
import BankModal from '../modals/BankModal'
import BranchesModal from '../modals/BranchesModal'
import { bankApi } from '../utils/bankApi'
import { toArray, parsePagination, EMPTY_PAGINATION, BANK_STATUS_OPTIONS } from '../utils/helper'
import useOpt from '@/hooks/useOpt'
import { useBankTableConfig } from '../hooks/useBankTableConfig'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'

const BankTab = ({ companyId, companyOptions = [], onCompanyChange, uiPermissions, showAlert }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const company = companyId
  const pageNo = Number(searchParams.get('page') || '1')
  const pageSize = Number(searchParams.get('page_size') || '10')
  const searchParam = searchParams.get('search') || ''

  const [status, setStatus] = useState('')
  const [banks, setBanks] = useState([])
  const [page, setPage] = useState(EMPTY_PAGINATION)
  const [loading, setLoading] = useState(false)
  const [searchText, setSearchText] = useState(searchParam)
  const [selected, setSelected] = useState(null)
  const [mode, setMode] = useState('create')
  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useState('')
  const [statusOptions, setStatusOptions] = useState([])
  const [showModelHistory, setShowModelHistory] = useState(false)
  const [selectedHistoryBank, setSelectedHistoryBank] = useState(null)

  const bankModal = useModal()
  const branchesModal = useModal()

  useEffect(() => {
    if (!company) {
      setStatusOptions([])
      return
    }
    ;(async () => {
      try {
        const data = await bankApi.getBankUtils(company)
        if (data?.status) {
          setStatusOptions(
            Object.entries(data.status).map(([value, label]) => ({
              value,
              label: String(label),
            }))
          )
        }
      } catch {
        setStatusOptions([])
      }
    })()
  }, [company])

  const fetchBanks = useCallback(
    async (pNum = 1, pSize = 10) => {
      if (!company) {
        setBanks([])
        return
      }
      setLoading(true)
      try {
        const data = await bankApi.banks.fetch({ company, status, page: pNum, pageSize: pSize, search: searchParam })
        setBanks(toArray(data))
        setPage(parsePagination(data))
      } catch (err) {
        showAlert(err.message || 'Failed to fetch banks', 'danger')
      } finally {
        setLoading(false)
      }
    },
    [company, status, searchParam, showAlert],
  )

  useEffect(() => {
    fetchBanks(pageNo, pageSize)
  }, [fetchBanks, pageNo, pageSize])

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
    bankModal.show()
  }, [bankModal])

  const openEdit = useCallback(
    (row) => {
      setSelected(row)
      setMode('edit')
      setModalError('')
      bankModal.show()
    },
    [bankModal],
  )

  const handleSave = async (payload) => {
    setSubmitting(true)
    setModalError('')
    try {
      if (mode === 'create') {
        await bankApi.banks.create(payload)
        showAlert('Bank created', 'success')
      } else {
        await bankApi.banks.update(selected.id, payload)
        showAlert('Bank updated', 'success')
      }
      bankModal.hide()
      fetchBanks(page.currentPage)
    } catch (err) {
      setModalError(err.message || 'Failed to save bank')
    } finally {
      setSubmitting(false)
    }
  }

  const onManageBranches = useCallback(
    (row) => {
      setSelected(row)
      branchesModal.show()
    },
    [branchesModal],
  )

  const { columns, actions } = useBankTableConfig({
    openEdit,
    onManageBranches,
    openHistory: (row) => setSelectedHistoryBank(row),
    uiPermissions,
  })

  return (
    <div className="p-3">
      <BankFilters
        companyOptions={companyOptions}
        company={company}
        onCompanyChange={(id) => { setStatus(''); setSearchText(''); onCompanyChange(id) }}
        statusOptions={statusOptions}
        status={status}
        onStatusChange={(val) => { setStatus(val); patchUrl({ page: '1' }) }}
        createLabel="Add Bank"
        onCreate={openCreate}
        canCreate={uiPermissions.canCreate}
        canAuditViewModel={uiPermissions.canAuditViewModel}
        onOpenHistory={() => setShowModelHistory(true)}
      />

      {!company && (
        <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-3 small d-flex align-items-start">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
          <span>Select a company to view and manage its banks.</span>
        </div>
      )}

      <BankTableSection
        data={banks}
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
        onRowClick={onManageBranches}
        rowClassName={() => 'entity-list-row cursor-pointer'}
      />

      <BankModal
        show={bankModal.open}
        mode={mode}
        bank={selected}
        companyId={company}
        onHide={bankModal.hide}
        onSave={handleSave}
        submitting={submitting}
        error={modalError}
      />
      <BranchesModal show={branchesModal.open} bank={selected} onHide={branchesModal.hide} showAlert={showAlert} />
      
      <HistoryViewModal
        show={showModelHistory}
        fetchData={() => bankApi.banks.getModelHistory()}
        onHide={() => setShowModelHistory(false)}
        modelName="Bank"
      />
      <RecordHistoryModal
        show={!!selectedHistoryBank}
        fetchData={() => bankApi.banks.getHistory(selectedHistoryBank?.id)}
        onHide={() => setSelectedHistoryBank(null)}
        modelName="Bank"
      />
    </div>
  )
}

export default BankTab
