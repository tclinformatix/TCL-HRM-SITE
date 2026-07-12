'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { toPositiveInt } from '@/utils/query'
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { useModal } from '@/hooks/useModalView'
import { qcApi } from '../utils/qcApi'
import QcFilters from './QcFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useQcTableConfig } from '../hooks/useQcTableConfig'
import useUrlFilter from '@/hooks/useUrlFilter'
import CreateQcModal from '../modals/CreateQcModal'

const QcTab = ({ companyId, companyOptions = [], onCompanyChange, uiPermissions, showAlert }) => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const company = companyId
  const can = uiPermissions

  // URL States
  const status = searchParams.get('status') || ''
  const grn = searchParams.get('grn') || ''
  const dateFrom = searchParams.get('date_from') || ''
  const dateTo = searchParams.get('date_to') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  // Data States
  const [qcList, setQcList] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)

  // Filter Dropdowns
  const [qcStatuses, setQcStatuses] = useState({})
  const [grns, setGrns] = useState([])
  const [searchText, setSearchText] = useState(searchTextFromUrl)

  const [selectedQc, setSelectedQc] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  // Modals
  const createModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()

  const fetchQcList = useCallback(async (companyId, pageNum, size, filters = {}) => {
    if (!companyId) return
    setTableLoading(true)
    try {
      const data = await qcApi.list(companyId, size, pageNum, filters)
      setQcList(data.results || [])
      setPagination({
        currentPage: data.pagination?.current_page ?? 1,
        totalPage: data.pagination?.total_pages ?? 1,
        previousPage: data.pagination?.has_previous ? pageNum - 1 : null,
        nextPage: data.pagination?.has_next ? pageNum + 1 : null,
        totalRecords: data.pagination?.total_count ?? 0,
      })
    } catch (err) {
      showAlert(err.message || 'Failed to fetch QC Inspection records.', 'danger')
    } finally {
      setTableLoading(false)
    }
  }, [showAlert])

  const loadOptions = useCallback(async (companyId) => {
    if (!companyId) {
      setQcStatuses({})
      setGrns([])
      return
    }

    try {
      const utils = await qcApi.getUtils(companyId)
      setQcStatuses(utils?.qc_inspection_status || {})
      setGrns(Array.isArray(utils?.grn) ? utils.grn : [])
    } catch (err) {
      showAlert(err.message || 'Failed to load options.', 'danger')
    }
  }, [showAlert])

  // Load initial option dropdowns on company mount or change
  useEffect(() => {
    if (company) {
      loadOptions(company)
    }
  }, [company, loadOptions])

  const activeFilters = useMemo(() => {
    const filters = {}
    if (status) filters.status = status
    if (grn) filters.grn = grn
    if (dateFrom) filters.date_from = dateFrom
    if (dateTo) filters.date_to = dateTo
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [status, grn, dateFrom, dateTo, searchTextFromUrl])

  // Fetch list when parameters change
  useEffect(() => {
    if (!company) return

    const debounce = setTimeout(() => {
      fetchQcList(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchQcList])

  // Sync Search state with URL with debounce
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({
 search: searchText,
page: '1' 
})
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  const handleCompanyChange = useCallback(
    async (id) => {
      onCompanyChange(id)
      setQcList([])
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      await loadOptions(id)
    },
    [onCompanyChange, loadOptions],
  )

  const handleFilterChange = useCallback(
    (key, value) => {
      patchUrl({
 [key]: value,
page: '1' 
})
    },
    [patchUrl],
  )

  const handleResetFilter = useCallback(async () => {
    setSearchText('')
    patchUrl({}, ['status', 'grn', 'date_from', 'date_to', 'search', 'page'])
  }, [patchUrl])

  // Form Submission for Create QC Inspection
  const handleCreateQc = async (grnId) => {
    setSubmitting(true)
    try {
      const res = await qcApi.create(grnId)
      const qcData = res?.data || res
      showAlert('QC Inspection record created successfully.', 'success')
      createModal.hide()
      if (qcData && qcData.id) {
        router.push(`/inventory-management/qc-inspection/${qcData.id}?company=${company}`)
      } else {
        fetchQcList(company, page, pageSize, activeFilters)
      }
    } catch (err) {
      showAlert(err.message || 'Failed to create QC Inspection record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const resolvedCan = useMemo(() => ({
    view: uiPermissions?.canView,
    create: uiPermissions?.canCreate,
    update: uiPermissions?.canUpdate,
    delete: uiPermissions?.canDelete,
    auditView: uiPermissions?.canAuditView,
    auditViewModel: uiPermissions?.canAuditViewModel,
    submit: uiPermissions?.canSubmit,
  }), [uiPermissions])

  const statusOptions = useMemo(() => {
    return Object.entries(qcStatuses || {}).map(([key, value]) => ({
      value: key,
      label: value,
    }))
  }, [qcStatuses])

  const grnOptions = useMemo(() => {
    return grns.map((g) => ({
      value: g.id,
      label: g.grn_no ? `${g.grn_no} (Challan: ${g.challan_no || 'N/A'})` : 'N/A',
    }))
  }, [grns])

  const { columns, actions, searchPlaceholder } = useQcTableConfig({
    onView: (row) => {
      router.push(`/inventory-management/qc-inspection/${row.id}?company=${company}`)
    },
    onHistory: (row) => {
      setSelectedQc(row)
      recordHistoryModal.show()
    },
  })

  return (
    <div className="p-3">
      <QcFilters
        companyOptions={companyOptions}
        company={company}
        onCompanyChange={handleCompanyChange}
        statusOptions={statusOptions}
        grnOptions={grnOptions}
        filters={{
          status,
          grn,
          date_from: dateFrom,
          date_to: dateTo,
        }}
        onFilterChange={handleFilterChange}
        onClearFilters={handleResetFilter}
        canCreate={resolvedCan.create}
        onCreateClick={createModal.show}
        canAuditViewModel={resolvedCan.auditViewModel}
        onOpenHistory={modelHistoryModal.show}
      />

      <SmartTableSection
        data={qcList}
        columns={columns}
        actions={actions}
        can={resolvedCan}
        searchPlaceholder={searchPlaceholder}
        pagination={pagination}
        tableLoading={tableLoading}
        searchText={searchText}
        onSearchChange={setSearchText}
        pageSize={pageSize}
        onPageSizeChange={(size) => patchUrl({
 page_size: String(size),
page: '1' 
})}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        company={company}
        onRowClick={(row) => router.push(`/inventory-management/qc-inspection/${row.id}?company=${company}`)}
        emptyText="No Quality Control Inspection Records Found."
        selectCompanyText="Select A Company To Load Quality Control Inspection Records."
      />

      <CreateQcModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreateQc}
        grnOptions={grnOptions}
        submitting={submitting}
        initialGrnId={grn}
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={qcApi.getModelHistory}
        modelName="QC Inspection"
      />

      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={() => {
          recordHistoryModal.hide()
          setSelectedQc(null)
        }}
        fetchData={() => qcApi.getHistory(selectedQc?.id)}
        modelName={`QC Inspection: ${selectedQc?.qc_no}`}
      />
    </div>
  )
}

export default QcTab
