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
import { openPdfPreview } from '@/utils/openPdfPreview'
import { qcApi, qcBulkApi, QC_BULK_SPEC } from '../utils/qcApi'
import QcFilters from './QcFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useQcTableConfig } from '../hooks/useQcTableConfig'
import useUrlFilter from '@/hooks/useUrlFilter'
import CreateQcModal from '../modals/CreateQcModal'
import AppButton from '@/components/ui/AppButton'
import BulkUploadModal from '@/components/bulk/BulkUploadModal'
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal'
import BulkSubmitModal from '@/components/bulk/BulkSubmitModal'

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
  const [searchText, setSearchText] = useState(searchTextFromUrl)

  const [selectedQc, setSelectedQc] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [exportingId, setExportingId] = useState(null)

  // Modals
  const createModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()
  const bulkUploadModal = useModal()
  const bulkHistoryModal = useModal()
  const bulkSubmitModal = useModal()

  // Selection, for bulk submit. Only DRAFT inspections can be submitted, so the
  // checkbox column and the selection toggle are both restricted to those.
  const [selectedIds, setSelectedIds] = useState([])
  const [isSelectionMode, setIsSelectionMode] = useState(false)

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
      return
    }

    try {
      const utils = await qcApi.getUtils({ static: 'true' })
      setQcStatuses(utils?.qc_inspection_status || {})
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
        patchUrl({ search: searchText, page: '1' })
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
      patchUrl({ [key]: value, page: '1' })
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
      // Refresh first: the new row shows at once, even while the detail page is still loading.
      fetchQcList(company, page, pageSize, activeFilters)
      if (qcData && qcData.id) {
        router.push(`/inventory-management/qc-inspection/${qcData.id}?company=${company}`)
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
    bulkUploadExcel: uiPermissions?.canBulkUploadExcel,
    bulkUploadCsv: uiPermissions?.canBulkUploadCsv,
    bulkUploadJson: uiPermissions?.canBulkUploadJson,
    bulkSubmit: uiPermissions?.canBulkSubmit,
    export: uiPermissions?.canExport,
  }), [uiPermissions])

  // Open the report PDF in a new tab, via the same proxy the details page uses so
  // the tab has a real URL and the download keeps the backend's filename.
  const handleExportPdf = useCallback((row) => {
    if (!row?.id) return
    setExportingId(row.id)
    try {
      openPdfPreview({ source: qcApi.pdfPreviewSource, id: row.id })
      showAlert('QC inspection report opened in a new tab.', 'success')
    } catch (err) {
      showAlert(err.message || 'Failed to export the QC inspection report to PDF.', 'danger')
    } finally {
      setExportingId(null)
    }
  }, [showAlert])

  const statusOptions = useMemo(() => {
    return Object.entries(qcStatuses || {}).map(([key, value]) => ({
      value: key,
      label: value,
    }))
  }, [qcStatuses])

  // Approved GRNs: paginated + server-searchable (qc/utils `grn`)
  const grnField = useUtilsOptions(qcApi.getUtils, 'grn', {
    params: { company_id: company },
    enabled: !!company,
    labelKey: (g) => (g.grn_no ? `${g.grn_no} (Challan: ${g.challan_no || 'N/A'})` : 'N/A'),
  })
  const grnOptions = grnField.options

  // ── Bulk submit selection ────────────────────────────────────────────────
  const isDraft = useCallback((row) => String(row?.status || '').toUpperCase() === 'DRAFT', [])
  const selectableRows = useMemo(() => qcList.filter(isDraft), [qcList, isDraft])

  const handleSelectRow = useCallback((id, checked) => {
    setSelectedIds((prev) => (checked ? [...prev, id] : prev.filter((value) => value !== id)))
  }, [])

  const handleSelectAll = useCallback((checked) => {
    setSelectedIds(checked ? selectableRows.map((row) => row.id) : [])
  }, [selectableRows])

  const handleToggleSelectionMode = useCallback(() => {
    setIsSelectionMode((prev) => !prev)
    setSelectedIds([])
  }, [])

  // Drop ids that scrolled off the page or stopped being drafts.
  const validSelectedIds = useMemo(
    () => selectedIds.filter((id) => selectableRows.some((row) => row.id === id)),
    [selectedIds, selectableRows],
  )

  const { columns, actions, searchPlaceholder } = useQcTableConfig({
    onView: (row) => {
      router.push(`/inventory-management/qc-inspection/${row.id}?company=${company}`)
    },
    onHistory: (row) => {
      setSelectedQc(row)
      recordHistoryModal.show()
    },
    onExportPdf: handleExportPdf,
    canExport: resolvedCan.export,
    exportingId,
    selectedIds,
    onSelectRow: handleSelectRow,
    isAllSelected: selectableRows.length > 0 && validSelectedIds.length === selectableRows.length,
    onSelectAll: handleSelectAll,
    isSelectable: isDraft,
  })

  const filteredColumns = useMemo(
    () => (isSelectionMode ? columns : columns.filter((column) => column.key !== 'checkbox')),
    [columns, isSelectionMode],
  )

  const refreshList = useCallback(() => {
    fetchQcList(company, page, pageSize, activeFilters)
  }, [fetchQcList, company, page, pageSize, activeFilters])

  return (
    <div>
      <QcFilters
        companyOptions={companyOptions}
        company={company}
        onCompanyChange={handleCompanyChange}
        statusOptions={statusOptions}
        grnOptions={grnOptions}
        grnDropdown={grnField.dropdownProps}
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
        can={resolvedCan}
        onBulkUpload={bulkUploadModal.show}
        onBulkHistory={bulkHistoryModal.show}
        onBulkSubmit={bulkSubmitModal.show}
        selectedCount={validSelectedIds.length}
      />

      <SmartTableSection
        data={qcList}
        columns={filteredColumns}
        actions={actions}
        can={resolvedCan}
        searchPlaceholder={searchPlaceholder}
        pagination={pagination}
        tableLoading={tableLoading}
        searchText={searchText}
        onSearchChange={setSearchText}
        pageSize={pageSize}
        onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        company={company}
        onRowClick={(row) => router.push(`/inventory-management/qc-inspection/${row.id}?company=${company}`)}
        emptyText="No Quality Control Inspection Records Found."
        selectCompanyText="Select A Company To Load Quality Control Inspection Records."
        searchActions={
          company && resolvedCan.bulkSubmit ? (
            <AppButton
              variant={isSelectionMode ? 'danger' : 'outline-primary'}
              size="sm"
              onClick={handleToggleSelectionMode}
              style={{ height: 32 }}
              className="d-inline-flex align-items-center gap-1">
              <IconifyIcon
                icon={isSelectionMode ? 'solar:close-circle-broken' : 'solar:checklist-minimalistic-broken'}
                className="fs-16" />
              {isSelectionMode ? 'Cancel Selection' : 'Select Drafts'}
            </AppButton>
          ) : null
        }
        bulkActionsSection={
          isSelectionMode ? (
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <span className="fs-13 text-muted">
                {validSelectedIds.length} draft{validSelectedIds.length === 1 ? '' : 's'} selected
              </span>
              <AppButton
                variant="success"
                size="sm"
                onClick={bulkSubmitModal.show}
                disabled={!validSelectedIds.length}
                className="d-inline-flex align-items-center gap-1"
                style={{ height: 32 }}>
                <IconifyIcon icon="solar:file-send-broken" className="fs-16" />
                Submit for Approval
              </AppButton>
            </div>
          ) : null
        }
      />

      <CreateQcModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreateQc}
        grnOptions={grnOptions}
        grnDropdown={grnField.dropdownProps}
        submitting={submitting}
        initialGrnId={grn}
      />

      {/* The template arrives pre-filled with every receipt line awaiting
          inspection, so a completed upload changes the list — refresh it. */}
      <BulkUploadModal
        show={bulkUploadModal.open}
        onHide={bulkUploadModal.hide}
        api={qcBulkApi}
        company={company}
        title="Bulk Upload Inspection Results"
        onCompleted={refreshList}
      />

      <BulkJobHistoryModal
        show={bulkHistoryModal.open}
        onHide={bulkHistoryModal.hide}
        api={qcBulkApi}
        company={company}
        title="QC Inspection Bulk Upload History"
      />

      <BulkSubmitModal
        show={bulkSubmitModal.open}
        onHide={bulkSubmitModal.hide}
        api={qcBulkApi}
        company={company}
        spec={QC_BULK_SPEC}
        ids={validSelectedIds}
        documentLabel="QC inspection"
        title="Submit QC Inspections for Approval"
        onCompleted={() => {
          setSelectedIds([])
          setIsSelectionMode(false)
          refreshList()
        }}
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
