import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { Card, Row, Col, InputGroup, Form } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { useSearchParams, useRouter } from 'next/navigation'
import useUrlFilter from '@/hooks/useUrlFilter'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { revalidateDashboard } from '@/hooks/useDashboardQuery'
import useRowSelection from '@/hooks/useRowSelection'
import { makeSelectionColumn } from '@/components/table/SelectionColumn'
import DailySiteReportTable, { buildTotalsFooter } from './DailySiteReportTable'
import BorderedTable from './BorderedTable'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import CreateLineItemModal from '../modals/CreateLineItemModal'
import ExportStudioModal from '../modals/ExportStudioModal'
import { summarizerApi, SUMMARIZER_ANALYTICS_ENDPOINT } from '../utils/summarizerApi'
import { unwrapMetadataPage } from '../../requisition-list/utils/requisitionApi'
import { formatTaka } from '../utils/formatters'
import { useDailySiteTableConfig } from '../hooks/useDailySiteTableConfig'
import BulkDeleteBar from './BulkDeleteBar'

const sumLines = (items) =>
  items.reduce(
    (acc, item) => ({
      total_amount: acc.total_amount + Number(item.amount || 0),
      total_paid: acc.total_paid + Number(item.paid || 0),
      total_due: acc.total_due + Number(item.due || 0),
      total_approved_amount: acc.total_approved_amount + Number(item.approved_amount || 0),
    }),
    { total_amount: 0, total_paid: 0, total_due: 0, total_approved_amount: 0 },
  )

/** A checkbox column whose header ticks only the rows of its own section. */
const sectionSelectionColumn = (selection, rows) => {
  const ids = rows.map((row) => row.id)
  const picked = new Set(selection.validIds)
  return makeSelectionColumn({
    selectedIds: selection.validIds,
    isAllSelected: ids.length > 0 && ids.every((id) => picked.has(id)),
    columnProps: {
      isSelectable: () => true,
      onSelectRow: selection.columnProps.onSelectRow,
      onSelectAll: (checked) => selection.setMany(ids, checked),
    },
  })
}

const DailySiteRequisitionsTab = ({ companyId, date, permissions, showAlert }) => {
  const searchParams = useSearchParams()
  const router = useRouter()
  const patchUrl = useUrlFilter()

  const urlProject = searchParams.get('ds_project') || ''
  const urlHeaderType = searchParams.get('ds_header_type') || ''
  const urlSearch = searchParams.get('ds_search') || ''

  // Data list states
  const [groupedProjects, setGroupedProjects] = useState([])
  const [loading, setLoading] = useState(false)
  const [loadedOnce, setLoadedOnce] = useState(false)
  const [showExport, setShowExport] = useState(false)
  const requestSeq = useRef(0)

  // Filtering states
  const [localProjects, setLocalProjects] = useState([])
  const [headerTypeChoices, setHeaderTypeChoices] = useState({})

  const selectedProjectFilter = urlProject
  const selectedHeaderTypeFilter = urlHeaderType

  // Local search states
  const [searchText, setSearchText] = useState(urlSearch)

  // Sync state if URL changes externally
  useEffect(() => {
    setSearchText(urlSearch)
  }, [urlSearch])

  // Debouncing search locally to URL search parameter
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchText !== urlSearch) {
        patchUrl({ ds_search: searchText })
      }
    }, 450)
    return () => clearTimeout(timer)
  }, [searchText, urlSearch, patchUrl])

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showHistoryModal, setShowHistoryModal] = useState(false)
  const [showModelHistoryModal, setShowModelHistoryModal] = useState(false)

  // Active items for action
  const [selectedLineItem, setSelectedLineItem] = useState(null)
  const [deletingItem, setDeletingItem] = useState(null)
  const [submittingDelete, setSubmittingDelete] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  // Inline row editing state
  const [editingRowId, setEditingRowId] = useState(null)
  const [editStagedQty, setEditStagedQty] = useState('')
  const [editPaidAmount, setEditPaidAmount] = useState('')
  const [editApprovedAmount, setEditApprovedAmount] = useState('')
  const [editRemarks, setEditRemarks] = useState('')
  const [rowUpdating, setRowUpdating] = useState(false)

  // Bulk delete
  const allLines = useMemo(() => groupedProjects.flatMap((p) => p.header_types.flatMap((h) => h.line_items)), [groupedProjects])
  const rowSelection = useRowSelection(allLines)
  const [showBulkDelete, setShowBulkDelete] = useState(false)
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [bulkDeleteError, setBulkDeleteError] = useState('')
  const selectRow = rowSelection.columnProps.onSelectRow
  const selection = {
    ...rowSelection,
    // Untick first so a section's rows are never listed twice, then tick if asked.
    setMany: (ids, checked) =>
      ids.forEach((id) => {
        selectRow(id, false)
        if (checked) selectRow(id, true)
      }),
  }

  const resolveHeaderTotals = (headerGroup) => {
    const hasTotals = ['total_amount', 'total_paid', 'total_due', 'total_approved_amount'].some((key) => headerGroup?.[key] != null)

    if (hasTotals) {
      return {
        amount: Number(headerGroup?.total_amount || 0),
        paid: Number(headerGroup?.total_paid || 0),
        due: Number(headerGroup?.total_due || 0),
        approved: Number(headerGroup?.total_approved_amount || 0),
      }
    }

    return (headerGroup?.line_items || []).reduce(
      (acc, item) => {
        acc.amount += Number(item?.amount || 0)
        acc.paid += Number(item?.paid || 0)
        acc.due += Number(item?.due || 0)
        acc.approved += Number(item?.approved_amount || 0)
        return acc
      },
      { amount: 0, paid: 0, due: 0, approved: 0 },
    )
  }

  const resolveProjectTotals = (projectGroup) => {
    return (projectGroup?.header_types || []).reduce(
      (acc, headerGroup) => {
        const totals = resolveHeaderTotals(headerGroup)
        acc.amount += totals.amount
        acc.paid += totals.paid
        acc.due += totals.due
        acc.approved += totals.approved
        return acc
      },
      { amount: 0, paid: 0, due: 0, approved: 0 },
    )
  }

  // Load lookup options for filters via MetadataBuilder flags
  const loadFiltersData = useCallback(async () => {
    if (!companyId) return
    try {
      const data = await summarizerApi.getLineItemUtils({
        company_id: companyId,
        static: 'true',
        projects: 'true',
      })
      setLocalProjects(unwrapMetadataPage(data?.projects))
      setHeaderTypeChoices(data?.header_type || {})
    } catch (err) {
      console.error('Failed to load filter choices:', err)
    }
  }, [companyId])

  // Load main grouped list data
  const loadLineItemsList = useCallback(async () => {
    if (!companyId) return
    const seq = ++requestSeq.current
    setLoading(true)
    try {
      const data = await summarizerApi.getLineItems({
        company_id: companyId,
        date: date,
        search: urlSearch || undefined,
        project_id: urlProject || undefined,
        header_type: urlHeaderType || undefined,
        page_size: 1000,
      })

      const listData = Array.isArray(data) ? data : data?.data || data?.results || []
      // An older, slower response must not replace a newer one.
      if (seq === requestSeq.current) setGroupedProjects(listData)
    } catch (err) {
      showAlert(err.message || 'Failed to fetch line items list', 'danger')
    } finally {
      if (seq === requestSeq.current) {
        setLoading(false)
        setLoadedOnce(true)
      }
    }
  }, [companyId, date, urlSearch, urlProject, urlHeaderType])

  useEffect(() => {
    loadFiltersData()
  }, [companyId])

  useEffect(() => {
    if (!localProjects.length) return
    // No project means All Projects. Forcing the company's first project here hid every
    // other site's lines, and showed "nothing found" whenever that project had none that day.
    // Only a code that doesn't belong to this company (e.g. after switching company) is cleared.
    if (urlProject && !localProjects.some((p) => String(p.project_code) === String(urlProject))) {
      patchUrl({ ds_project: '' })
    }
  }, [localProjects, urlProject, patchUrl])

  useEffect(() => {
    loadLineItemsList()
  }, [companyId, date, urlSearch, urlProject, urlHeaderType])

  // Delete line item confirmed
  const handleDeleteConfirm = async () => {
    if (!deletingItem) return
    setSubmittingDelete(true)
    setDeleteError('')
    try {
      await summarizerApi.deleteLineItem(deletingItem.id)
      showAlert('Daily site requisition deleted successfully', 'success')
      setShowDeleteModal(false)
      setDeletingItem(null)
      loadLineItemsList()
      revalidateDashboard(SUMMARIZER_ANALYTICS_ENDPOINT)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete requisition line item')
    } finally {
      setSubmittingDelete(false)
    }
  }

  const selectedSummary = useMemo(() => {
    const rows = rowSelection.validRows
    const projects = new Set(
      groupedProjects.filter((p) => p.header_types.some((h) => h.line_items.some((item) => rowSelection.validIds.includes(item.id)))).map((p) => p.project_id),
    )
    return {
      count: rows.length,
      projects: projects.size,
      amount: rows.reduce((sum, row) => sum + Number(row.amount || 0), 0),
      paid: rows.reduce((sum, row) => sum + Number(row.paid || 0), 0),
    }
  }, [rowSelection.validRows, rowSelection.validIds, groupedProjects])

  const handleBulkDeleteConfirm = async () => {
    const ids = [...rowSelection.validIds]
    if (!ids.length) return
    setBulkDeleting(true)
    setBulkDeleteError('')
    try {
      const result = await summarizerApi.bulkDeleteLineItems(ids)
      const gone = new Set(result?.deleted_ids || ids)
      // Drop the rows straight away, then let the reload bring the server's totals.
      setGroupedProjects((projects) =>
        projects
          .map((project) => ({
            ...project,
            header_types: project.header_types
              .map((group) => {
                const line_items = group.line_items.filter((item) => !gone.has(item.id))
                return line_items.length === group.line_items.length ? group : { ...group, line_items, ...sumLines(line_items) }
              })
              .filter((group) => group.line_items.length > 0),
          }))
          .filter((project) => project.header_types.length > 0),
      )
      if (gone.has(editingRowId)) handleCancelEdit()
      setShowBulkDelete(false)
      rowSelection.toggle()
      showAlert(`Deleted ${gone.size} line item${gone.size === 1 ? '' : 's'}. Top sheet totals are updated; re-generate to refresh the summaries.`, 'success')
      loadLineItemsList()
      revalidateDashboard(SUMMARIZER_ANALYTICS_ENDPOINT)
    } catch (err) {
      setBulkDeleteError(err.message || 'Failed to delete the selected line items')
    } finally {
      setBulkDeleting(false)
    }
  }

  const handleStartEdit = async (row) => {
    if (editingRowId && editingRowId !== row.id) {
      const success = await handleSaveRow(editingRowId)
      if (!success) return
    }
    setEditingRowId(row.id)
    setEditStagedQty(String(Number(row.effective_staged_quantity ?? row.requisition_quantity ?? 0)))
    setEditPaidAmount(row.paid != null ? String(row.paid) : '')
    setEditApprovedAmount(row.approved_amount != null ? String(row.approved_amount) : '')
    setEditRemarks(row.remarks || '')
  }

  const handleCancelEdit = () => {
    setEditingRowId(null)
    setEditStagedQty('')
    setEditPaidAmount('')
    setEditApprovedAmount('')
    setEditRemarks('')
  }

  const handleSaveRow = async (rowId) => {
    if (!rowId) return false

    const numericPaid = parseFloat(editPaidAmount)
    if (editPaidAmount === '' || Number.isNaN(numericPaid)) {
      showAlert('Paid amount is required', 'danger')
      return false
    }

    const row = groupedProjects.flatMap((p) => p.header_types.flatMap((h) => h.line_items)).find((item) => item.id === rowId)
    const requested = Number(row?.requisition_quantity || 0)
    const numericStaged = parseFloat(editStagedQty)
    if (Number.isNaN(numericStaged) || numericStaged <= 0) {
      showAlert('Staged quantity must be greater than zero', 'danger')
      return false
    }
    if (requested > 0 && numericStaged > requested + 0.0005) {
      showAlert(`Staged quantity cannot exceed the requisitioned ${requested}`, 'danger')
      return false
    }

    const payload = {
      staged_quantity: Math.round(numericStaged * 1000) / 1000,
      paid: numericPaid,
      remarks: editRemarks.trim(),
    }

    if (editApprovedAmount !== '') {
      const numericApproved = parseFloat(editApprovedAmount)
      if (Number.isNaN(numericApproved)) {
        showAlert('Approved amount must be a valid number', 'danger')
        return false
      }
      payload.approved_amount = numericApproved
    }

    setRowUpdating(true)
    try {
      const updated = await summarizerApi.updateLineItem(rowId, payload)
      // Patch the row and its section in place instead of reloading every project.
      setGroupedProjects((projects) =>
        projects.map((project) => ({
          ...project,
          header_types: project.header_types.map((group) => {
            if (!group.line_items.some((item) => item.id === rowId)) return group
            const line_items = group.line_items.map((item) => (item.id === rowId ? { ...item, ...updated } : item))
            return { ...group, line_items, ...sumLines(line_items) }
          }),
        })),
      )
      handleCancelEdit()
      revalidateDashboard(SUMMARIZER_ANALYTICS_ENDPOINT)
      return true
    } catch (err) {
      showAlert(err.message || 'Failed to update requisition line item', 'danger')
      return false
    } finally {
      setRowUpdating(false)
    }
  }

  // Fetch Table View configuration props
  const { columns, actions } = useDailySiteTableConfig({
    permissions,
    editingRowId,
    editStagedQty,
    setEditStagedQty,
    editPaidAmount,
    setEditPaidAmount,
    editApprovedAmount,
    setEditApprovedAmount,
    editRemarks,
    setEditRemarks,
    rowUpdating,
    handleStartEdit,
    handleCancelEdit,
    handleSaveRow,
    setSelectedLineItem,
    setDeletingItem,
    setShowDeleteModal,
    setShowHistoryModal,
  })

  const selecting = rowSelection.active
  const selectedIds = rowSelection.validIds
  const handleRowClick = useCallback(
    (row) => {
      // While selecting, a row click ticks the row instead of leaving the page.
      if (selecting) {
        selectRow(row.id, !selectedIds.includes(row.id))
        return
      }
      const pk = row?.requisition_pk
      if (pk) {
        router.push(`/requisition-management/requisition-details/${pk}`)
      }
    },
    [router, selecting, selectedIds, selectRow],
  )

  // Format filter lists for Searchable Dropdowns
  const projectDropdownOptions = localProjects.map((p) => ({
    label: p.project_name,
    value: p.project_code,
  }))

  const headerDropdownOptions = Object.entries(headerTypeChoices).map(([key, label]) => ({
    label,
    value: key,
  }))

  return (
    <div>
      {/* --- Filter & Action Toolbar --- */}
      <Card className="rs-card mb-3">
        <Card.Body className="p-3">
          <Row className="g-3 align-items-end">
            {/* Project Filter */}
            <Col xs={12} md={6} lg={3}>
              <UniversalSearchableDropdown
                options={projectDropdownOptions}
                value={selectedProjectFilter}
                onChange={(e) => {
                  patchUrl({ ds_project: e.target.value })
                }}
                placeholder="All Projects"
                label={<span className="small fw-semibold text-muted mb-1 d-block">Filter Project</span>}
                showIcon={false}
                compact
              />
            </Col>

            {/* Header Type Filter */}
            <Col xs={12} md={6} lg={3}>
              <UniversalSearchableDropdown
                options={headerDropdownOptions}
                value={selectedHeaderTypeFilter}
                onChange={(e) => {
                  patchUrl({ ds_header_type: e.target.value })
                }}
                placeholder="All Header Types"
                label={<span className="small fw-semibold text-muted mb-1 d-block">Filter Header Type</span>}
                showIcon={false}
                compact
              />
            </Col>

            {/* Search Input */}
            <Col xs={12} md={6} lg={3}>
              <Form.Group controlId="dailySiteSearch">
                <Form.Label className="small fw-semibold text-muted mb-1 d-block">Search Requisitions</Form.Label>
                <InputGroup size="sm">
                  <InputGroup.Text>
                    <IconifyIcon icon="solar:magnifer-broken" />
                  </InputGroup.Text>
                  <Form.Control
                    placeholder="Search header, req no, remarks..."
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                  />
                  {searchText && (
                    <AppButton
                      variant="outline-secondary"
                      size="sm"
                      onClick={() => setSearchText('')}
                      className="px-2"
                    >
                      <IconifyIcon icon="solar:close-circle-broken" />
                    </AppButton>
                  )}
                </InputGroup>
              </Form.Group>
            </Col>

            {/* Action Buttons */}
            <Col xs={12} md={6} lg={3} className="d-flex justify-content-lg-end align-items-end flex-wrap gap-2">
              {permissions.canAuditViewModel && (
                <AppButton variant="soft-secondary" size="sm" icon="solar:history-bold-duotone" onClick={() => setShowModelHistoryModal(true)}>
                  History
                </AppButton>
              )}
              {permissions.canDelete && (
                <AppButton
                  variant={rowSelection.active ? 'danger' : 'soft-danger'}
                  size="sm"
                  icon={rowSelection.active ? 'solar:close-circle-bold-duotone' : 'solar:checklist-minimalistic-bold-duotone'}
                  onClick={rowSelection.toggle}
                  disabled={groupedProjects.length === 0 && !rowSelection.active}
                  title={rowSelection.active ? 'Leave selection mode' : 'Select line items to delete in bulk'}
                >
                  {rowSelection.active ? 'Done' : 'Select'}
                </AppButton>
              )}
              {permissions.canExport && (
                <AppButton
                  variant="soft-primary"
                  size="sm"
                  icon="solar:printer-2-bold-duotone"
                  onClick={() => setShowExport(true)}
                  disabled={groupedProjects.length === 0}
                >
                  Export
                </AppButton>
              )}
              {permissions.canCreate && (
                <AppButton variant="primary" size="sm" icon="solar:add-circle-bold-duotone" onClick={() => setShowCreateModal(true)}>
                  Add Item
                </AppButton>
              )}
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* --- Main List Area --- */}
      {loading && !loadedOnce ? (
        <Card className="rs-card">
          <Card.Body className="p-3">
            <div className="rs-forge__skeleton rs-forge__skeleton--standalone" aria-label="Loading daily site requisitions">
              {[0, 1, 2, 3, 4].map((row) => (
                <div key={row} className="rs-forge__skeleton-row">
                  <span style={{ width: '10%' }} />
                  <span style={{ width: '12%' }} />
                  <span style={{ width: `${34 - row * 4}%` }} />
                  <span style={{ width: '9%' }} />
                  <span style={{ width: '10%' }} />
                  <span style={{ width: '10%' }} />
                </div>
              ))}
            </div>
          </Card.Body>
        </Card>
      ) : groupedProjects.length === 0 ? (
        <Card className="rs-card">
          <Card.Body>
            <div className="rs-state-box">
              <div className="rs-state-icon-container">
                <IconifyIcon icon="solar:box-minimalistic-bold-duotone" className="fs-36" />
              </div>
              <h5 className="rs-state-title">No Daily Site Requisitions Found</h5>
              <p className="rs-state-desc">
                No requisition line items have been added for {date} or matching your current filters.
              </p>
              {permissions.canCreate && (
                <AppButton
                  variant="primary"
                  size="sm"
                  onClick={() => setShowCreateModal(true)}
                  className="d-inline-flex align-items-center gap-1.5"
                >
                  <IconifyIcon icon="solar:add-circle-bold-duotone" className="fs-18" />
                  Add First Requisition Item
                </AppButton>
              )}
            </div>
          </Card.Body>
        </Card>
      ) : (
        <div className={`d-flex flex-column gap-3 ${loading ? 'rs-refreshing' : ''}`}>
          {groupedProjects.map((projectGroup) => {
            const projectTotals = resolveProjectTotals(projectGroup)
            const projectLines = projectGroup.header_types.flatMap((group) => group.line_items)
            const tableColumns = rowSelection.active ? [sectionSelectionColumn(selection, projectLines), ...columns] : columns
            const footerCells = buildTotalsFooter(tableColumns, projectTotals, 'Grand Total', actions.length > 0)
            const partialLines = projectGroup.header_types.reduce((n, group) => n + group.line_items.filter((item) => item.is_partial).length, 0)

            return (
              <Card key={projectGroup.project_id} className={`rs-card rs-project-card overflow-hidden ${rowSelection.active ? 'rs-selecting' : ''}`}>
                {/* Project Card Header */}
                <div className="rs-project-header d-flex align-items-center justify-content-between flex-wrap gap-2">
                  <div className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:buildings-bold-duotone" className="text-primary fs-20" />
                    <h6 className="mb-0 fw-bold fs-15 text-body">{projectGroup.project_name || 'Project'}</h6>
                    {projectGroup.project_code && (
                      <span className="badge bg-secondary-subtle text-body border border-secondary-subtle font-monospace">
                        {projectGroup.project_code}
                      </span>
                    )}
                  </div>
                  <div className="d-flex align-items-center gap-2 small">
                    <span className="text-muted">Total:</span>
                    <span className="fw-bold text-primary rs-num">{formatTaka(projectTotals.amount)}</span>
                    <span className="text-muted ms-2">Paid:</span>
                    <span className="fw-bold text-success rs-num">{formatTaka(projectTotals.paid)}</span>
                    <span className="text-muted ms-2">Due:</span>
                    <span className="fw-bold text-danger rs-num">{formatTaka(projectTotals.due)}</span>
                    {partialLines > 0 && (
                      <span className="rs-partial-badge ms-2" title="Lines staged below the requisitioned quantity">
                        <IconifyIcon icon="solar:scissors-linear" />
                        {partialLines} partially staged
                      </span>
                    )}
                  </div>
                </div>

                <Card.Body className="p-3">
                  {projectGroup.header_types.map((headerGroup, idx) => (
                    <div key={headerGroup.header_type} className={idx > 0 ? 'mt-3 pt-3 border-top' : ''}>
                      <DailySiteReportTable
                        title={headerGroup.header_type_display}
                        data={headerGroup.line_items.map((item) => ({
                          ...item,
                          project_name: projectGroup.project_name,
                          project_id: projectGroup.project_id,
                        }))}
                        columns={rowSelection.active ? [sectionSelectionColumn(selection, headerGroup.line_items), ...columns] : columns}
                        actions={actions}
                        loading={false}
                        onRowClick={handleRowClick}
                        emptyText="No daily site requisition items found in this section."
                      />
                    </div>
                  ))}

                  <div className="mt-3">
                    <BorderedTable
                      columns={tableColumns}
                      data={[]}
                      actions={actions}
                      loading={false}
                      footerCells={footerCells}
                      className="rs-table rs-grand-total"
                      showHeader={false}
                      showEmpty={false}
                    />
                  </div>
                </Card.Body>
              </Card>
            )
          })}
        </div>
      )}

      {rowSelection.active && (
        <BulkDeleteBar
          count={selectedSummary.count}
          projects={selectedSummary.projects}
          amount={selectedSummary.amount}
          total={allLines.length}
          onSelectAll={() => rowSelection.columnProps.onSelectAll(true)}
          onClear={rowSelection.clear}
          onExit={rowSelection.toggle}
          onDelete={() => setShowBulkDelete(true)}
        />
      )}

      <DeleteConfirmModal
        show={showBulkDelete}
        onHide={() => {
          if (bulkDeleting) return
          setShowBulkDelete(false)
          setBulkDeleteError('')
        }}
        onConfirm={handleBulkDeleteConfirm}
        title={`Delete ${selectedSummary.count} line item${selectedSummary.count === 1 ? '' : 's'}`}
        message={`These lines come off the ${date} sheet for ${selectedSummary.projects} project${selectedSummary.projects === 1 ? '' : 's'}. Top sheet totals are recalculated and their summaries marked out of date.`}
        itemName={`Amount ${formatTaka(selectedSummary.amount)}${selectedSummary.paid > 0 ? ` · already paid ${formatTaka(selectedSummary.paid)}` : ''}`}
        submitting={bulkDeleting}
        error={bulkDeleteError}
      />

      {/* CREATE MODAL */}
      <CreateLineItemModal
        show={showCreateModal}
        onHide={() => setShowCreateModal(false)}
        onSave={() => {
          loadLineItemsList()
          revalidateDashboard(SUMMARIZER_ANALYTICS_ENDPOINT)
        }}
        companyId={companyId}
        headerTypeChoices={headerTypeChoices}
      />

      <ExportStudioModal
        show={showExport}
        onHide={() => setShowExport(false)}
        kind="daily-site"
        date={date}
        projectCode={selectedProjectFilter}
        title={`Daily Site Requisitions${localProjects.find((p) => String(p.project_code) === String(selectedProjectFilter))?.project_name ? ` · ${localProjects.find((p) => String(p.project_code) === String(selectedProjectFilter)).project_name}` : ''}`}
        permissions={permissions}
      />

      {/* DELETE MODAL */}
      <DeleteConfirmModal
        show={showDeleteModal}
        onHide={() => {
          setShowDeleteModal(false)
          setDeletingItem(null)
          setDeleteError('')
        }}
        onConfirm={handleDeleteConfirm}
        title="Delete Site Requisition Line Item"
        message="Are you sure you want to delete this daily site requisition line item? It will recalculate the top sheet totals."
        itemName={deletingItem ? `Header Type: ${deletingItem.header_type} | Requisition Line: ${deletingItem.requisition_line}` : ''}
        submitting={submittingDelete}
        error={deleteError}
      />

      {/* AUDIT LOGS MODAL */}
      <RecordHistoryModal
        show={showHistoryModal}
        onHide={() => {
          setShowHistoryModal(false)
          setSelectedLineItem(null)
        }}
        fetchData={() => summarizerApi.getLineItemHistory(selectedLineItem?.id)}
        modelName="Daily Site Requisition Line"
      />

      {/* MODEL AUDIT LOGS MODAL */}
      <HistoryViewModal
        show={showModelHistoryModal}
        onHide={() => setShowModelHistoryModal(false)}
        fetchData={summarizerApi.getLineItemModelHistory}
        modelName="Daily Site Requisition Lines Model"
      />
    </div>
  )
}

export default DailySiteRequisitionsTab
