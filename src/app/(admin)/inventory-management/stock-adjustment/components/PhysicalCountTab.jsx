'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { toPositiveInt } from '@/utils/query'
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { useModal } from '@/hooks/useModalView'
import { physicalCountApi } from '../utils/physicalCountApi'
import PhysicalCountFilters from './PhysicalCountFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { usePhysicalCountTableConfig } from '../hooks/usePhysicalCountTableConfig'
import useUrlFilter from '@/hooks/useUrlFilter'
import PhysicalCountCreateModal from './PhysicalCountCreateModal'

const PhysicalCountTab = ({ companyId, companyOptions = [], onCompanyChange, uiPermissions, showAlert }) => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const company = companyId
  const can = uiPermissions

  // URL States
  const status = searchParams.get('status') || ''
  const warehouse = searchParams.get('warehouse') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  // Data States
  const [pcList, setPcList] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)

  // Filter Dropdowns
  const [pcStatuses, setPcStatuses] = useState({})
  const [searchText, setSearchText] = useState(searchTextFromUrl)

  const [selectedPc, setSelectedPc] = useState(null)

  // Modals
  const createModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()

  const fetchPcList = useCallback(async (companyId, pageNum, size, filters = {}) => {
    if (!companyId) return
    setTableLoading(true)
    try {
      const data = await physicalCountApi.list(companyId, size, pageNum, filters)
      setPcList(data.results || [])
      setPagination({
        currentPage: data.pagination?.current_page ?? 1,
        totalPage: data.pagination?.total_pages ?? 1,
        previousPage: data.pagination?.has_previous ? pageNum - 1 : null,
        nextPage: data.pagination?.has_next ? pageNum + 1 : null,
        totalRecords: data.pagination?.total_count ?? 0,
      })
    } catch (err) {
      showAlert(err.message || 'Failed to fetch Physical Count records.', 'danger')
    } finally {
      setTableLoading(false)
    }
  }, [showAlert])

  const loadOptions = useCallback(async (companyId) => {
    if (!companyId) {
      setPcStatuses({})
      return
    }

    try {
      const utils = await physicalCountApi.getUtils({ static: 'true' })
      setPcStatuses(utils?.physical_count_status || {})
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
    if (warehouse) filters.warehouse = warehouse
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [status, warehouse, searchTextFromUrl])

  // Fetch list when parameters change
  useEffect(() => {
    if (!company) return

    const debounce = setTimeout(() => {
      fetchPcList(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchPcList])

  // Sync Search state with URL with debounce
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  const handleCompanyChange = useCallback(
    async (id) => {
      onCompanyChange(id)
      setPcList([])
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      await loadOptions(id)
    },
    [onCompanyChange, loadOptions],
  )

  const handleFilterChange = useCallback(
    (key, value) => {
      patchUrl({ [key]: value, page: '1' })
    },
    [patchUrl],
  )

  const handleResetFilter = useCallback(async () => {
    setSearchText('')
    patchUrl({}, ['status', 'warehouse', 'search', 'page'])
  }, [patchUrl])

  const handleCreateSuccess = (newId) => {
    router.push(`/inventory-management/physical-count/${newId}?company=${company}`)
  }

  const statusOptions = useMemo(() => {
    return Object.entries(pcStatuses || {}).map(([key, value]) => ({
      value: key,
      label: value,
    }))
  }, [pcStatuses])

  const warehouseField = useUtilsOptions(physicalCountApi.getUtils, 'warehouses', {
    params: { company_id: company },
    enabled: !!company,
    labelKey: (w) => (w.code ? `${w.code} - ${w.name}` : w.name),
  })
  const warehouseOptions = warehouseField.options

  const { columns, actions, searchPlaceholder } = usePhysicalCountTableConfig({
    can,
    onView: (row) => {
      router.push(`/inventory-management/physical-count/${row.id}?company=${company}`)
    },
    onHistory: (row) => {
      setSelectedPc(row)
      recordHistoryModal.show()
    },
  })

  return (
    <div>
      <PhysicalCountFilters
        companyOptions={companyOptions}
        company={company}
        onCompanyChange={handleCompanyChange}
        statusOptions={statusOptions}
        warehouseOptions={warehouseOptions}
        warehouseDropdown={warehouseField.dropdownProps}
        filters={{
          status,
          warehouse,
        }}
        onFilterChange={handleFilterChange}
        onClearFilters={handleResetFilter}
        canCreate={can.canCreate}
        onCreateClick={createModal.show}
        canAuditViewModel={can.canAuditViewModel}
        onOpenHistory={modelHistoryModal.show}
      />

      <SmartTableSection
        data={pcList}
        columns={columns}
        actions={actions}
        searchPlaceholder={searchPlaceholder}
        pagination={pagination}
        tableLoading={tableLoading}
        searchText={searchText}
        onSearchChange={setSearchText}
        pageSize={pageSize}
        onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        company={company}
        onRowClick={(row) => router.push(`/inventory-management/physical-count/${row.id}?company=${company}`)}
        emptyText="No Physical Count Records Found."
        selectCompanyText="Select A Company To Load Physical Count Records."
      />

      <PhysicalCountCreateModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={company}
        onSubmitSuccess={handleCreateSuccess}
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={physicalCountApi.getModelHistory}
        modelName="Physical Count"
      />

      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={() => {
          recordHistoryModal.hide()
          setSelectedPc(null)
        }}
        fetchData={() => physicalCountApi.getHistory(selectedPc?.id)}
        modelName={`Physical Count: ${selectedPc?.count_no || ''}`}
      />
    </div>
  )
}

export default PhysicalCountTab
