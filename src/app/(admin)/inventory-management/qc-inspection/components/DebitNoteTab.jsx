'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useModal } from '@/hooks/useModalView'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import { toPositiveInt } from '@/utils/query'
import { EMPTY_PAGINATION } from '@/utils/pagination'
import { debitNoteApi } from '../utils/debitNoteApi'
import DebitNoteFilters from './DebitNoteFilters'
import DebitNoteTable from './DebitNoteTable'

const DebitNoteTab = ({ companyId, companyOptions = [], onCompanyChange, showAlert, uiPermissions = {} }) => {
  const searchParams = useSearchParams()
  const router = useRouter()
  const patchUrl = useUrlFilter()

  const company = companyId
  const status = searchParams.get('status') || ''
  const grn = searchParams.get('grn') || ''
  const supplier = searchParams.get('supplier') || ''
  const reasonType = searchParams.get('reason_type') || ''
  const pageNo = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), 10), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  // Dropdown options states loaded from utils
  const [statuses, setStatuses] = useState({})
  const [reasons, setReasons] = useState({})
  const [grns, setGrns] = useState([])
  const [suppliers, setSuppliers] = useState([])

  const [dataList, setDataList] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [loading, setLoading] = useState(false)
  const [searchText, setSearchText] = useState(searchTextFromUrl)

  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()
  const [selectedDebitNote, setSelectedDebitNote] = useState(null)

  const can = useMemo(
    () => ({
      canAuditView: uiPermissions.canAuditView ?? false,
      canAuditViewModel: uiPermissions.canAuditViewModel ?? false,
    }),
    [uiPermissions]
  )

  // Sync Search state with URL with debounce
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  // Load dropdown utility options
  const loadOptions = useCallback(async (companyId) => {
    if (!companyId) {
      setStatuses({})
      setReasons({})
      setGrns([])
      setSuppliers([])
      return
    }

    try {
      const utils = await debitNoteApi.getUtils(companyId)
      setStatuses(utils?.debit_note_status || {})
      setReasons(utils?.debit_note_reason_type || {})
      setGrns(Array.isArray(utils?.grn) ? utils.grn : [])
      setSuppliers(Array.isArray(utils?.suppliers) ? utils.suppliers : [])
    } catch (err) {
      if (showAlert) showAlert(err.message || 'Failed to load options.', 'danger')
    }
  }, [showAlert])

  useEffect(() => {
    loadOptions(company)
  }, [company, loadOptions])

  // Fetch the debit notes list
  const fetchList = useCallback(async (companyId, pageNum, size, filters = {}) => {
    if (!companyId) {
      setDataList([])
      setPagination(EMPTY_PAGINATION)
      return
    }
    setLoading(true)
    try {
      const data = await debitNoteApi.list(companyId, size, pageNum, filters)
      setDataList(data.results || [])
      setPagination({
        currentPage: data.pagination?.current_page ?? 1,
        totalPage: data.pagination?.total_pages ?? 1,
        previousPage: data.pagination?.has_previous ? pageNum - 1 : null,
        nextPage: data.pagination?.has_next ? pageNum + 1 : null,
        totalRecords: data.pagination?.total_count ?? 0,
      })
    } catch (err) {
      if (showAlert) showAlert(err.message || 'Failed to fetch debit note records.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [showAlert])

  const activeFilters = useMemo(() => {
    const filters = {}
    if (status) filters.status = status
    if (grn) filters.grn = grn
    if (supplier) filters.supplier = supplier
    if (reasonType) filters.reason_type = reasonType
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [status, grn, supplier, reasonType, searchTextFromUrl])

  // Fetch list on filter or pagination change
  useEffect(() => {
    if (!company) return
    const debounce = setTimeout(() => {
      fetchList(company, pageNo, pageSize, activeFilters)
    }, 350)
    return () => clearTimeout(debounce)
  }, [company, pageNo, pageSize, activeFilters, fetchList])

  const handleFilterChange = useCallback((key, value) => {
    patchUrl({ [key]: value, page: '1' })
  }, [patchUrl])

  const handleResetFilters = useCallback(() => {
    setSearchText('')
    patchUrl({}, ['status', 'grn', 'supplier', 'reason_type', 'search', 'page'])
  }, [patchUrl])

  const handleRowClick = useCallback((row) => {
    if (!row || !row.id) return
    router.push(`/inventory-management/debit-note/${row.id}?company_id=${company}`)
  }, [router, company])

  // Map dropdown values using useOpt hook
  const statusOptions = useOpt(statuses)
  const reasonOptions = useOpt(reasons)
  const grnOptions = useOpt(grns, 'id', (g) => g.grn_no ? `${g.grn_no} (Challan: ${g.challan_no || 'N/A'})` : 'N/A')
  const supplierOptions = useOpt(suppliers, 'id', 'supplier_name')

  const activeFilterCount = useMemo(() => {
    return [status, grn, supplier, reasonType].filter(Boolean).length
  }, [status, grn, supplier, reasonType])

  return (
    <div className="p-3">
      <DebitNoteFilters
        company={company}
        companyOptions={companyOptions}
        onCompanyChange={onCompanyChange}
        grn={grn}
        grnOptions={grnOptions}
        supplier={supplier}
        supplierOptions={supplierOptions}
        reasonType={reasonType}
        reasonOptions={reasonOptions}
        status={status}
        statusOptions={statusOptions}
        handleFilterChange={handleFilterChange}
        handleResetFilters={handleResetFilters}
        activeFilterCount={activeFilterCount}
        canAuditViewModel={can.canAuditViewModel}
        onOpenHistory={modelHistoryModal.show}
      />

      {!company && (
        <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-3 small d-flex align-items-start">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
          <span>Select a company to view and manage its debit notes.</span>
        </div>
      )}

      <DebitNoteTable
        dataList={dataList}
        loading={loading}
        emptyText={company ? 'No debit notes found matching filters.' : 'Select a company to load debit notes.'}
        onView={handleRowClick}
        onHistory={(row) => {
          setSelectedDebitNote(row)
          recordHistoryModal.show()
        }}
        can={{ auditView: can.canAuditView }}
        pagination={pagination}
        pageNo={pageNo}
        pageSize={pageSize}
        patchUrl={patchUrl}
        searchText={searchText}
        setSearchText={setSearchText}
        company={company}
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={debitNoteApi.getModelHistory}
        modelName="Procurement Debit Note"
      />

      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={() => {
          recordHistoryModal.hide()
          setSelectedDebitNote(null)
        }}
        fetchData={() => debitNoteApi.getHistory(selectedDebitNote?.id)}
        modelName={`Procurement Debit Note: ${selectedDebitNote?.debit_note_no || ''}`}
      />
    </div>
  )
}

export default DebitNoteTab
