import { useState, useEffect, useCallback } from 'react'
import { Card, Row, Col, Spinner, InputGroup, Form } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { useSearchParams, useRouter } from 'next/navigation'
import useUrlFilter from '@/hooks/useUrlFilter'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import DailySiteReportTable from './DailySiteReportTable'
import BorderedTable from './BorderedTable'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import CreateLineItemModal from '../modals/CreateLineItemModal'
import { summarizerApi } from '../utils/summarizerApi'
import { useDailySiteTableConfig } from '../hooks/useDailySiteTableConfig'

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
  const [exportLoading, setExportLoading] = useState(false)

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
  const [editPaidAmount, setEditPaidAmount] = useState('')
  const [editApprovedAmount, setEditApprovedAmount] = useState('')
  const [editRemarks, setEditRemarks] = useState('')
  const [rowUpdating, setRowUpdating] = useState(false)

  const formatAmount = (amount) => {
    return new Intl.NumberFormat('en-BD', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount || 0)
  }

  const getLineAmount = (item) => {
    const amount = item?.amount ?? item?.requisition_amount ?? item?.req_amount ?? item?.line_amount ?? item?.total_amount
    return Number(amount || 0)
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
        acc.amount += getLineAmount(item)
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

  // Load lookup options for filters
  const loadFiltersData = useCallback(async () => {
    if (!companyId) return
    try {
      const data = await summarizerApi.getLineItemUtils(companyId)
      setLocalProjects(data.projects || [])
      setHeaderTypeChoices(data.header_type || {})
    } catch (err) {
      console.error('Failed to load filter choices:', err)
    }
  }, [companyId])

  // Load main grouped list data
  const loadLineItemsList = useCallback(async () => {
    if (!companyId) return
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
      setGroupedProjects(listData)
    } catch (err) {
      showAlert(err.message || 'Failed to fetch line items list', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, date, urlSearch, urlProject, urlHeaderType])

  useEffect(() => {
    loadFiltersData()
  }, [companyId])

  useEffect(() => {
    if (!localProjects.length) return
    const isValid = localProjects.some((p) => String(p.project_code) === String(urlProject))
    if (!urlProject || !isValid) {
      patchUrl({ ds_project: localProjects[0].project_code })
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
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete requisition line item')
    } finally {
      setSubmittingDelete(false)
    }
  }

  const handleStartEdit = async (row) => {
    if (editingRowId && editingRowId !== row.id) {
      const success = await handleSaveRow(editingRowId)
      if (!success) return
    }
    setEditingRowId(row.id)
    setEditPaidAmount(row.paid != null ? String(row.paid) : '')
    setEditApprovedAmount(row.approved_amount != null ? String(row.approved_amount) : '')
    setEditRemarks(row.remarks || '')
  }

  const handleCancelEdit = () => {
    setEditingRowId(null)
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

    const payload = {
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
      await summarizerApi.updateLineItem(rowId, payload)
      showAlert('Daily site requisition updated successfully', 'success')
      handleCancelEdit()
      loadLineItemsList()
      return true
    } catch (err) {
      showAlert(err.message || 'Failed to update requisition line item', 'danger')
      return false
    } finally {
      setRowUpdating(false)
    }
  }

  // Exports
  const handleExport = async (format) => {
    if (!companyId) return
    setExportLoading(true)
    try {
      const response =
        format === 'pdf'
          ? await summarizerApi.exportLineItemPdf(date, selectedProjectFilter)
          : await summarizerApi.exportLineItemExcel(date, selectedProjectFilter)

      const blob = await response.blob()
      const downloadUrl = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = downloadUrl
      link.download = `Daily_Site_Requisitions_${date}.${format === 'pdf' ? 'pdf' : 'xlsx'}`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(downloadUrl)
      showAlert(`${format.toUpperCase()} report exported successfully`, 'success')
    } catch (err) {
      showAlert(err.message || 'Failed to export reports', 'danger')
    } finally {
      setExportLoading(false)
    }
  }

  // Fetch Table View configuration props
  const { columns, actions } = useDailySiteTableConfig({
    permissions,
    editingRowId,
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

  const handleRowClick = useCallback(
    (row) => {
      const pk = row?.requisition_pk
      if (pk) {
        router.push(`/requisition-management/requisition-details/${pk}`)
      }
    },
    [router],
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
      {/* Filters row inside tab */}
      <Card className="rs-card rs-filter-card mb-4">
        <Card.Body className="p-3">
          <Row className="g-3 align-items-end">
            {/* Project Filter with UniversalSearchableDropdown */}
            <Col md={3}>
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

            {/* Header Type Filter with UniversalSearchableDropdown */}
            <Col md={3}>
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

            {/* Local Search Input Consistent with Asset Management styling */}
            <Col md={3}>
              <Form.Group controlId="dailySiteSearch">
                <Form.Label className="small fw-semibold text-muted mb-1 d-block">Search Requisition</Form.Label>
                <InputGroup size="sm">
                  <InputGroup.Text className="bg-light border-end-0">
                    <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                  </InputGroup.Text>
                  <Form.Control
                    className="border-start-0 bg-light"
                    placeholder="search using header type, requiistio no, project name..."
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                  />
                  {searchText && (
                    <AppButton variant="outline-secondary" size="sm" onClick={() => setSearchText('')}>
                      <IconifyIcon icon="solar:close-circle-broken" />
                    </AppButton>
                  )}
                </InputGroup>
              </Form.Group>
            </Col>

            <Col md={3} className="d-flex justify-content-end mt-2 mt-md-0 flex-wrap gap-2">
              {permissions.canExport && (
                <>
                  <AppButton
                    variant="soft-danger"
                    size="sm"
                    onClick={() => handleExport('pdf')}
                    disabled={exportLoading || groupedProjects.length === 0}
                    className="d-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:file-text-broken" />
                    PDF Export
                  </AppButton>
                  <AppButton
                    variant="soft-success"
                    size="sm"
                    onClick={() => handleExport('excel')}
                    disabled={exportLoading || groupedProjects.length === 0}
                    className="d-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:document-broken" />
                    Excel Export
                  </AppButton>
                </>
              )}
              {permissions.canAuditViewModel && (
                <AppButton variant="secondary" size="sm" onClick={() => setShowModelHistoryModal(true)} className="d-flex align-items-center gap-1">
                  <IconifyIcon icon="solar:history-broken" />
                  Model History
                </AppButton>
              )}
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {permissions.canCreate && (
        <div className="d-flex justify-content-end mb-3">
          <AppButton variant="primary" size="sm" onClick={() => setShowCreateModal(true)} className="d-flex align-items-center gap-1">
            <IconifyIcon icon="solar:add-circle-broken" />
            Add Requisition
          </AppButton>
        </div>
      )}

      {/* Main List Area */}
      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <p className="mt-2 text-muted small">Loading daily site requisitions...</p>
        </div>
      ) : groupedProjects.length === 0 ? (
        <Card className="rs-card rs-empty-card py-5 text-center">
          <Card.Body className="px-3">
            <IconifyIcon icon="solar:box-broken" className="fs-60 text-muted mb-3" />
            <h5 className="fw-semibold text-body">No daily site requisitions found</h5>
            <p className="text-muted small mb-0">There are no line items added for this date or matching your filter parameters.</p>
          </Card.Body>
        </Card>
      ) : (
        <div className="d-flex flex-column gap-4">
          {groupedProjects.map((projectGroup) => (
            <Card key={projectGroup.project_id} className="rs-card rs-project-card overflow-hidden">
              <Card.Body className="p-0">
                {projectGroup.header_types.map((headerGroup, idx) => (
                  <div key={headerGroup.header_type} className={`p-3 ${idx > 0 ? 'border-top' : ''}`}>
                    <DailySiteReportTable
                      title={headerGroup.header_type_display}
                      data={headerGroup.line_items.map((item) => ({
                        ...item,
                        project_name: projectGroup.project_name,
                        project_id: projectGroup.project_id,
                      }))}
                      columns={columns}
                      actions={actions}
                      loading={false}
                      onRowClick={handleRowClick}
                      emptyText="No daily site requisition items found in this section."
                    />
                  </div>
                ))}
                <div className="px-3 pb-3">
                  {(() => {
                    const projectTotals = resolveProjectTotals(projectGroup)
                    const hasActions = actions.length > 0
                    const footerCells = [
                      { content: 'Grand Total', colSpan: 3, className: 'fw-semibold text-uppercase text-muted' },
                      { content: formatAmount(projectTotals.amount), align: 'end', className: 'fw-semibold' },
                      { content: formatAmount(projectTotals.paid), align: 'end', className: 'fw-semibold' },
                      { content: formatAmount(projectTotals.due), align: 'end', className: 'fw-semibold rs-grand-total-due' },
                      { content: formatAmount(projectTotals.approved), align: 'end', className: 'fw-semibold' },
                      { content: '—', className: 'text-muted' },
                      ...(hasActions ? [{ content: null }] : []),
                    ]

                    return (
                      <BorderedTable
                        columns={columns}
                        data={[]}
                        actions={actions}
                        loading={false}
                        footerCells={footerCells}
                        className="rs-table rs-grand-total"
                        showHeader={false}
                        showEmpty={false}
                      />
                    )
                  })()}
                </div>
              </Card.Body>
            </Card>
          ))}
        </div>
      )}

      {/* CREATE MODAL */}
      <CreateLineItemModal
        show={showCreateModal}
        onHide={() => setShowCreateModal(false)}
        onSave={loadLineItemsList}
        companyId={companyId}
        headerTypeChoices={headerTypeChoices}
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
