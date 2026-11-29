'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useSearchParams, useRouter } from 'next/navigation'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useModulePermissions from '@/hooks/useModulePermissions'
import useOpt from '@/hooks/useOpt'
import useFetchList from '@/hooks/useFetchList'
import useModuleUtils from '@/hooks/useModuleUtils'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useModuleFilters from '@/hooks/useModuleFilters'
import { openPdfPreview } from '@/utils/openPdfPreview'
import { showToast } from '@/utils/toast'

import SmartTableSection from '@/components/table/SmartTableSection'
import {
  materialIssueApi,
  materialIssueBulkApi,
  MATERIAL_ISSUE_BULK_SPECS,
} from './utils/materialIssueApi'
import MaterialIssueFilters from './components/MaterialIssueFilters'
import { useMaterialIssueTable } from './hooks/useMaterialIssueTable'
import { CreateFreeFormModal, CreateFromRequisitionModal } from './components/MaterialIssueCreateModal'
import CreateFromGrnModal from './components/CreateFromGrnModal'
import BulkUploadModal from '@/components/bulk/BulkUploadModal'
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal'
import BulkSubmitModal from '@/components/bulk/BulkSubmitModal'

const MaterialIssuePage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()

  // Permission settings. A custom action list REPLACES the hook's defaults, so the
  // defaults are restated here rather than only the additions.
  const { loading: permissionsLoading, can } = useModulePermissions('material-issue', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model',
    'bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json', 'bulk-submit', 'export',
  ])

  const [selectedCompany, setSelectedCompany] = useState(() => searchParams.get('company') || '')

  // Only cheap, fixed-size reference data is preloaded here. Projects, warehouses,
  // requisitions, POs, GRNs and items are fetched on demand by the filter dropdowns
  // (paginated + server-searched) instead of being downloaded in full up front.
  const {
    initLoading,
    companies,
    statuses,
  } = useModuleUtils(
    materialIssueApi.getUtils,
    {
      companies: [],
      statuses: { default: {}, key: 'material_issue_status' },
    },
    { companyId: selectedCompany, setCompanyId: setSelectedCompany, useParamsObject: true }
  )

  // Filters and URL state using global hook
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    handleFilterChange,
    handleClearFilters,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany,
    setSelectedCompany,
    filterKeys: [
      'status', 'warehouse', 'project', 'requisition',
      // Source-document filters: "what was issued off this PO / GRN / item?"
      'purchase_order', 'grn', 'item',
      'date_from', 'date_to', 'is_reversed',
    ],
  })

  // Data List, Pagination, Loading & Fetch using global hook
  const {
    dataList,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList,
  } = useFetchList(materialIssueApi.list, {
    errorMessage: 'Failed to fetch material issue records.',
  })


  // Creation modals
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showCreateFromReqModal, setShowCreateFromReqModal] = useState(false)
  const [showCreateFromGrnModal, setShowCreateFromGrnModal] = useState(false)

  // Bulk modals. This page predates `useModal`, so it keeps its own useState style.
  const [showBulkUploadModal, setShowBulkUploadModal] = useState(false)
  const [showBulkHistoryModal, setShowBulkHistoryModal] = useState(false)
  const [showBulkSubmitModal, setShowBulkSubmitModal] = useState(false)

  // Selection, for bulk submit. Only DRAFT issues can be submitted, so the checkbox
  // column and the selection toggle are both restricted to those.
  const [selectedIds, setSelectedIds] = useState([])
  const [isSelectionMode, setIsSelectionMode] = useState(false)

  // Row actions using global hook
  const recordActions = useRecordActions({
    modelName: 'Material Issue',
    basePath: '/inventory-management/material-issue',
    selectedCompany,
    deleteApiFn: materialIssueApi.deleteIssue,
    historyApiFn: materialIssueApi.getHistory,
    modelHistoryApiFn: materialIssueApi.getModelHistory,
    onDeleteSuccess: () => fetchList(selectedCompany, pageNo, pageSize, activeFilters),
  })

  // Open the receipt PDF in a new tab, via the same proxy the details page uses
  // so the tab has a real URL and the download keeps the backend's filename.
  const [exportingId, setExportingId] = useState(null)
  const handleExportPdf = useCallback((row) => {
    if (!row?.id) return
    setExportingId(row.id)
    try {
      openPdfPreview({ source: materialIssueApi.pdfPreviewSource, id: row.id })
      showToast('Material issue receipt opened in a new tab.', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to export the material issue receipt to PDF.', 'danger')
    } finally {
      setExportingId(null)
    }
  }, [])

  useEffect(() => {
    if (selectedCompany) {
      fetchList(selectedCompany, pageNo, pageSize, activeFilters)
    }
  }, [selectedCompany, pageNo, pageSize, activeFilters, fetchList])


  // Mapping options for dropdown components
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const statusOptions = useOpt(statuses)

  // Open modals
  const handleCreateClick = (type) => {
    if (type === 'free-form') {
      setShowCreateModal(true)
    } else if (type === 'from-requisition') {
      setShowCreateFromReqModal(true)
    } else if (type === 'from-grn') {
      setShowCreateFromGrnModal(true)
    }
  }

  // ── Bulk submit selection ────────────────────────────────────────────────
  const isDraft = useCallback(
    (row) => String(row?.status || '').toUpperCase() === 'DRAFT', [],
  )
  const selectableRows = useMemo(() => dataList.filter(isDraft), [dataList, isDraft])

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

  const { columns, actions, searchPlaceholder } = useMaterialIssueTable({
    can: { auditView: can.auditView, delete: can.delete, export: can.export },
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
    onDelete: recordActions.deleteConfirmModal.show,
    onExportPdf: handleExportPdf,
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
    fetchList(selectedCompany, pageNo, pageSize, activeFilters)
  }, [fetchList, selectedCompany, pageNo, pageSize, activeFilters])

  return (
    <PageAccessGuard featureName="material-issue" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Inventory"
        title="Material Issue"
        message="Initializing module…"
      >
        <PageTitle title="Material Issue" />

      <Row>
        <Col xl={12}>
          <div className="d-flex flex-column gap-3">
            <MaterialIssueFilters
              filters={activeFilters}
              onFilterChange={handleFilterChange}
              onClearFilters={handleClearFilters}
              company={selectedCompany}
              companyOptions={companyOptions}
              onCompanyChange={handleCompanyChange}
              statusOptions={statusOptions}
              canCreate={can.create}
              onCreateClick={handleCreateClick}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
              can={can}
              onBulkUpload={() => setShowBulkUploadModal(true)}
              onBulkHistory={() => setShowBulkHistoryModal(true)}
              onBulkSubmit={() => setShowBulkSubmitModal(true)}
              selectedCount={validSelectedIds.length}
            />

            {!selectedCompany && (
              <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-1 small d-flex align-items-start">
                <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
                <span>Select a company to view and manage its material issues.</span>
              </div>
            )}

            <SmartTableSection
              data={dataList}
              columns={filteredColumns}
              actions={actions}
              searchPlaceholder={searchPlaceholder}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              company={selectedCompany}
              onRowClick={recordActions.handleView}
              emptyText="No material issues found matching filters."
              selectCompanyText="Select a company to load material issues."
              searchActions={
                selectedCompany && can.bulkSubmit ? (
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
                      onClick={() => setShowBulkSubmitModal(true)}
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
          </div>
        </Col>
      </Row>

      {/* Reusable Action Modals (Delete / History / Model History) */}
      <ModuleActionModals recordActions={recordActions} />

      {/* Create Free-Form Modal */}
      <CreateFreeFormModal
        show={showCreateModal}
        onHide={() => setShowCreateModal(false)}
        companyId={selectedCompany}
      />

      {/* Create From Requisition Modal */}
      <CreateFromRequisitionModal
        show={showCreateFromReqModal}
        onHide={() => setShowCreateFromReqModal(false)}
        companyId={selectedCompany}
      />

      {/* Create From GRN Modal — issue QC-released stock from a specific receipt */}
      <CreateFromGrnModal
        show={showCreateFromGrnModal}
        onHide={() => setShowCreateFromGrnModal(false)}
        companyId={selectedCompany}
      />

      {/* One modal for all three creation shapes — the spec chooser inside it picks
          between free-form, from-requisition and from-GRN. */}
      <BulkUploadModal
        show={showBulkUploadModal}
        onHide={() => setShowBulkUploadModal(false)}
        api={materialIssueBulkApi}
        company={selectedCompany}
        title="Bulk Upload Material Issues"
        onCompleted={refreshList}
      />

      <BulkJobHistoryModal
        show={showBulkHistoryModal}
        onHide={() => setShowBulkHistoryModal(false)}
        api={materialIssueBulkApi}
        company={selectedCompany}
        title="Material Issue Bulk Upload History"
      />

      {/* Any spec key works here — submission is source-independent and all three
          specs expose the same submittable set. */}
      <BulkSubmitModal
        show={showBulkSubmitModal}
        onHide={() => setShowBulkSubmitModal(false)}
        api={materialIssueBulkApi}
        company={selectedCompany}
        spec={MATERIAL_ISSUE_BULK_SPECS.freeform}
        ids={validSelectedIds}
        documentLabel="material issue"
        title="Submit Material Issues for Approval"
        onCompleted={() => {
          setSelectedIds([])
          setIsSelectionMode(false)
          refreshList()
        }}
      />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default MaterialIssuePage
