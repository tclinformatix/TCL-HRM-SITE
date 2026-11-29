'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import { toPositiveInt } from '@/utils/query'
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { grnApi, grnBulkApi, GRN_BULK_SPECS } from './utils/grnApi'
import GrnFilters from './components/GrnFilters'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import BulkUploadModal from '@/components/bulk/BulkUploadModal'
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal'
import useBulkJobFocus from '@/hooks/useBulkJobFocus'
import BulkSubmitModal from '@/components/bulk/BulkSubmitModal'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useGrnTableConfig } from './hooks/useGrnTableConfig'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'
import { openPdfPreview } from '@/utils/openPdfPreview'
import useOpt from '@/hooks/useOpt'
import CreateGrnModal from './modals/CreateGrnModal'
import CreateGeneralGrnModal from './modals/CreateGeneralGrnModal'

const GrnPage = () => {
  const [apiError, setApiError] = useState(null)
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, can } = useModulePermissions('manage-meterials-received', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'submit', 'export',
    'bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json', 'bulk-submit'
  ])

  // URL States
  const status = searchParams.get('status') || ''
  const purchaseOrder = searchParams.get('purchase_order') || ''
  const requisition = searchParams.get('requisition') || ''
  const warehouse = searchParams.get('warehouse') || ''
  const supplier = searchParams.get('supplier') || ''
  const challan = searchParams.get('challan') || ''
  const dateFrom = searchParams.get('date_from') || ''
  const dateTo = searchParams.get('date_to') || ''
  const isReversed = searchParams.get('is_reversed') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  // Data States
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [grnList, setGrnList] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)

  // Filter Dropdowns
  const [grnStatuses, setGrnStatuses] = useState({})
  const [optionsCompany, setOptionsCompany] = useState('')
  const [baseCurrencyId, setBaseCurrencyId] = useState(null)
  const [searchText, setSearchText] = useState(searchTextFromUrl)

  const [selectedGrn, setSelectedGrn] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [exportingId, setExportingId] = useState(null)

  // Modals
  const createModal = useModal()
  const createGeneralModal = useModal()
  const deleteConfirmModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()
  const bulkUploadModal = useModal()
  const bulkHistoryModal = useModal()
  // A multi-supplier receipt file usually fails a few rows, not the whole upload,
  // so the review stage can hand those rows straight to the fix form.
  const [fixJobId, setFixJobId] = useState(null)
  // `?bulk_job=` opens the history straight on one job (Nexora AI links to it).
  const bulkJobFocus = useBulkJobFocus()
  const bulkSubmitModal = useModal()

  // Selection, for bulk submit. Only DRAFT receipts can be submitted, so the
  // checkbox is suppressed on anything else and the selection is filtered again
  // before the modal opens.
  const [selectedIds, setSelectedIds] = useState([])
  const [isSelectionMode, setIsSelectionMode] = useState(false)

  const fetchGrnList = useCallback(async (companyId, pageNum, size, filters = {}) => {
    if (!companyId) return
    setTableLoading(true)
    try {
      const data = await grnApi.list(companyId, size, pageNum, filters)
      // A GRN has either a purchase_order or a requisition, never both, so the "PO /
      // Requisition No" column can key off `po_no` alone once it falls back here —
      // this also makes the column's copy-to-clipboard button copy the right number
      // for a requisition-sourced receipt instead of copying nothing.
      setGrnList((data.results || []).map((row) => ({ ...row, po_no: row.po_no || row.requisition_no })))
      setPagination({
        currentPage: data.pagination?.current_page ?? 1,
        totalPage: data.pagination?.total_pages ?? 1,
        previousPage: data.pagination?.has_previous ? pageNum - 1 : null,
        nextPage: data.pagination?.has_next ? pageNum + 1 : null,
        totalRecords: data.pagination?.total_count ?? 0,
      })
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to fetch Materials Received records.', 'danger')
      }
    } finally {
      setTableLoading(false)
    }
  }, [])

  const loadOptions = useCallback(async (companyId) => {
    if (!companyId) {
      setGrnStatuses({})
      setOptionsCompany('')
      return
    }

    try {
      const utils = await grnApi.getUtils({ static: 'true', base_currency_id: 'true', company_id: companyId })
      setGrnStatuses(utils?.goods_receipt_note_status || {})
      setBaseCurrencyId(utils?.base_currency_id ?? null)
      setOptionsCompany(companyId)
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load options.', 'danger')
      }
    }
  }, [])

  // Load companies and initial state
  useEffect(() => {
    ; (async () => {
      try {
        const data = await grnApi.getUtils({ static: 'true' })
        const companyList = data.companies || []
        setCompanies(companyList)

        if (companyList.length > 0) {
          const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
          let targetCompanyId = urlCompanyId

          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = companyList[0].id.toString()
          }

          setCompany(targetCompanyId)
          await loadOptions(targetCompanyId)

          if (!urlCompanyId) {
            patchUrl('company', targetCompanyId)
          }
        }
      } catch (err) {
        if (err.status === 404 || err.status === 500) {
          setApiError(err)
        } else {
          showToast(err.message || 'Failed to load companies.', 'danger')
        }
      } finally {
        setInitLoading(false)
      }
    })()
  }, [])

  const activeFilters = useMemo(() => {
    const filters = {}
    if (status) filters.status = status
    if (purchaseOrder) filters.purchase_order = purchaseOrder
    if (requisition) filters.requisition = requisition
    if (warehouse) filters.warehouse = warehouse
    if (supplier) filters.supplier = supplier
    if (challan) filters.challan = challan
    if (dateFrom) filters.date_from = dateFrom
    if (dateTo) filters.date_to = dateTo
    if (isReversed) filters.is_reversed = isReversed
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [status, purchaseOrder, requisition, warehouse, supplier, challan, dateFrom, dateTo, isReversed, searchTextFromUrl])

  // Fetch list with debouncing when parameters change
  useEffect(() => {
    if (!company || initLoading) return

    const debounce = setTimeout(() => {
      fetchGrnList(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchGrnList, initLoading])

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
      setCompany(id)
      setGrnList([])
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      await loadOptions(id)
      patchUrl({ company: id }, ['status', 'purchase_order', 'requisition', 'warehouse', 'supplier', 'challan', 'date_from', 'date_to', 'is_reversed', 'search', 'page'])
    },
    [patchUrl, loadOptions],
  )

  const handleFilterChange = useCallback(
    (key, value) => {
      patchUrl({ [key]: value, page: '1' })
    },
    [patchUrl],
  )

  const handleResetFilter = useCallback(async () => {
    setSearchText('')
    patchUrl({}, ['status', 'purchase_order', 'requisition', 'warehouse', 'supplier', 'challan', 'date_from', 'date_to', 'is_reversed', 'search', 'page'])
  }, [patchUrl])

  // Form Submission for Create GRN
  const handleCreateGrn = async (data) => {
    setSubmitting(true)
    try {
      const res = await grnApi.create(data)
      const grnData = res?.data || res
      showToast('Materials Received record created successfully.', 'success')
      createModal.hide()
      if (grnData && grnData.id) {
        router.push(`/inventory-management/manage-meterials-received/${grnData.id}?company=${company}`)
      } else {
        fetchGrnList(company, page, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create Materials Received record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Form Submission for Receive General Items from Requisition
  const handleCreateFromRequisition = async (data) => {
    setSubmitting(true)
    try {
      const res = await grnApi.createFromRequisition(data)
      const grnData = res?.data || res
      showToast('General items receipt created successfully.', 'success')
      createGeneralModal.hide()
      if (grnData && grnData.id) {
        router.push(`/inventory-management/manage-meterials-received/${grnData.id}?company=${company}`)
      } else {
        fetchGrnList(company, page, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create general items receipt.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Delete GRN confirmation
  const handleDeleteGrn = async () => {
    if (!selectedGrn?.id) return
    setSubmitting(true)
    try {
      await grnApi.delete(selectedGrn.id)
      showToast('Materials Received record deleted successfully.', 'success')
      deleteConfirmModal.hide()
      setSelectedGrn(null)
      fetchGrnList(company, page, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to delete record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Open the receipt PDF in a new tab, via the same proxy the details page uses
  // so the tab has a real URL and the download keeps the backend's filename.
  const handleExportPdf = useCallback((row) => {
    if (!row?.id) return
    setExportingId(row.id)
    try {
      openPdfPreview({ source: grnApi.pdfPreviewSource, id: row.id })
      showToast('Materials Received receipt opened in a new tab.', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to export the receipt to PDF.', 'danger')
    } finally {
      setExportingId(null)
    }
  }, [])

  // Options arrays constructed via useOpt or useMemo
  const companyOptions = useOpt(companies, 'id', 'company_name')

  const statusOptions = useMemo(() => {
    return Object.entries(grnStatuses || {}).map(([key, value]) => ({
      value: key,
      label: value,
    }))
  }, [grnStatuses])

  // Paginated, server-searchable pickers (grn/utils `warehouse` / `currency`)
  const warehouseField = useUtilsOptions(grnApi.getUtils, 'warehouse', {
    params: { company_id: optionsCompany },
    enabled: !!optionsCompany,
    labelKey: (w) => `${w.code || ''} - ${w.name || ''}`,
  })
  const currencyField = useUtilsOptions(grnApi.getUtils, 'currency', {
    params: { company_id: optionsCompany },
    enabled: !!optionsCompany,
    labelKey: (cur) => `${cur.code} - ${cur.name}`,
    searchParam: 'currency_search',
  })
  const warehouseOptions = warehouseField.options
  const currencyOptions = currencyField.options

  // ── Bulk submit selection ────────────────────────────────────────────────
  const isDraft = useCallback((row) => String(row?.status || '').toUpperCase() === 'DRAFT', [])
  const selectableRows = useMemo(() => grnList.filter(isDraft), [grnList, isDraft])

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

  const { columns, actions, searchPlaceholder } = useGrnTableConfig({
    onView: (row) => {
      router.push(`/inventory-management/manage-meterials-received/${row.id}?company=${company}`)
    },
    onHistory: (row) => {
      setSelectedGrn(row)
      recordHistoryModal.show()
    },
    onDelete: (row) => {
      setSelectedGrn(row)
      deleteConfirmModal.show()
    },
    onExportPdf: handleExportPdf,
    canExport: can.export,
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
    fetchGrnList(company, page, pageSize, activeFilters)
  }, [fetchGrnList, company, page, pageSize, activeFilters])

  return (
    <PageAccessGuard featureName="manage-meterials-received" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Inventory Management"
        title="Materials Received"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Materials Received Management" />
      <Row>
        <Col xl={12}>
          <GrnFilters
            companyOptions={companyOptions}
            company={company}
            onCompanyChange={handleCompanyChange}
            statusOptions={statusOptions}
            warehouseOptions={warehouseOptions}
            warehouseDropdown={warehouseField.dropdownProps}
            filters={{
              status,
              purchase_order: purchaseOrder,
              requisition,
              warehouse,
              supplier,
              challan,
              date_from: dateFrom,
              date_to: dateTo,
              is_reversed: isReversed,
            }}
            onFilterChange={handleFilterChange}
            onClearFilters={handleResetFilter}
            canCreate={can.create}
            onCreateClick={createModal.show}
            onCreateGeneralClick={createGeneralModal.show}
            canAuditViewModel={can.auditViewModel}
            onOpenHistory={modelHistoryModal.show}
            can={can}
            onBulkUpload={bulkUploadModal.show}
            onBulkHistory={bulkHistoryModal.show}
            onBulkSubmit={bulkSubmitModal.show}
            selectedCount={validSelectedIds.length}
          />

          <SmartTableSection
            data={grnList}
            columns={filteredColumns}
            actions={actions}
            can={can}
            searchPlaceholder={searchPlaceholder}
            pagination={pagination}
            tableLoading={tableLoading}
            searchText={searchText}
            onSearchChange={setSearchText}
            pageSize={pageSize}
            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
            onPageChange={(p) => patchUrl({ page: String(p) })}
            company={company}
            onRowClick={(row) => router.push(`/inventory-management/manage-meterials-received/${row.id}?company=${company}`)}
            emptyText="No Materials Received Records Found."
            selectCompanyText="Select A Company To Load Materials Received Records."
            searchActions={
              company && can.bulkSubmit ? (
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
        </Col>
      </Row>

      <CreateGrnModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreateGrn}
        companyId={company}
        warehouseOptions={warehouseOptions}
        warehouseDropdown={warehouseField.dropdownProps}
        currencyOptions={currencyOptions}
        currencyDropdown={currencyField.dropdownProps}
        baseCurrencyId={baseCurrencyId}
        submitting={submitting}
      />

      <CreateGeneralGrnModal
        show={createGeneralModal.open}
        onHide={createGeneralModal.hide}
        onSubmit={handleCreateFromRequisition}
        companyId={company}
        submitting={submitting}
      />

      <BulkUploadModal
        show={bulkUploadModal.open}
        onHide={bulkUploadModal.hide}
        api={grnBulkApi}
        company={company}
        title="Bulk Upload Goods Receipts"
        onCompleted={refreshList}
        onFixRows={(job) => {
          bulkUploadModal.hide()
          setFixJobId(job?.id ? String(job.id) : null)
        }}
      />

      <BulkJobHistoryModal
        show={bulkHistoryModal.open || Boolean(bulkJobFocus.jobId) || Boolean(fixJobId)}
        onHide={() => {
          bulkHistoryModal.hide()
          bulkJobFocus.clear()
          setFixJobId(null)
        }}
        focusJobId={fixJobId || bulkJobFocus.jobId}
        api={grnBulkApi}
        company={company}
        title="Goods Receipt Bulk Upload History"
        onCompleted={refreshList}
      />

      {/* Either spec key works here — submission is source-independent and both
          specs expose the same submittable set. */}
      <BulkSubmitModal
        show={bulkSubmitModal.open}
        onHide={bulkSubmitModal.hide}
        api={grnBulkApi}
        company={company}
        spec={GRN_BULK_SPECS.purchaseOrder}
        ids={validSelectedIds}
        documentLabel="goods receipt"
        title="Submit Goods Receipts for Approval"
        onCompleted={() => {
          setSelectedIds([])
          setIsSelectionMode(false)
          refreshList()
        }}
      />

      <ActionConfirmModal
        show={deleteConfirmModal.open}
        onHide={() => {
          deleteConfirmModal.hide()
          setSelectedGrn(null)
        }}
        onConfirm={handleDeleteGrn}
        actionName="Delete"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message="Are you sure you want to delete this Materials Received record?"
        itemName={selectedGrn?.grn_no}
        submitting={submitting}
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={grnApi.getModelHistory}
      />

      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={() => {
          recordHistoryModal.hide()
          setSelectedGrn(null)
        }}
        fetchData={() => grnApi.getHistory(selectedGrn?.id)}
        modelName={`Materials Received: ${selectedGrn?.grn_no}`}
      />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default GrnPage
