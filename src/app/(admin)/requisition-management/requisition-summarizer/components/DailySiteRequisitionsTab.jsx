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
            <Col xs={12} md={6} lg={3} className="d-flex justify-content-lg-end flex-wrap gap-2">
              {permissions.canExport && (
                <>
                  <AppButton
                    variant="soft-danger"
                    size="sm"
                    onClick={() => handleExport('pdf')}
                    disabled={exportLoading || groupedProjects.length === 0}
                    className="d-flex align-items-center gap-1"
                  >
                    <IconifyIcon icon="solar:file-text-bold-duotone" className="fs-16" />
                    PDF
                  </AppButton>
                  <AppButton
                    variant="soft-success"
                    size="sm"
                    onClick={() => handleExport('excel')}
                    disabled={exportLoading || groupedProjects.length === 0}
                    className="d-flex align-items-center gap-1"
                  >
                    <IconifyIcon icon="solar:document-bold-duotone" className="fs-16" />
                    Excel
                  </AppButton>
                </>
              )}
              {permissions.canAuditViewModel && (
                <AppButton
                  variant="soft-secondary"
                  size="sm"
                  onClick={() => setShowModelHistoryModal(true)}
                  className="d-flex align-items-center gap-1"
                >
                  <IconifyIcon icon="solar:history-bold-duotone" className="fs-16" />
                  History
                </AppButton>
              )}
              {permissions.canCreate && (
                <AppButton
                  variant="primary"
                  size="sm"
                  onClick={() => setShowCreateModal(true)}
                  className="d-flex align-items-center gap-1"
                >
                  <IconifyIcon icon="solar:add-circle-bold-duotone" className="fs-16" />
                  Add Item
                </AppButton>
              )}
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* --- Main List Area --- */}
      {loading ? (
        <Card className="rs-card">
          <Card.Body>
            <div className="rs-state-box">
              <Spinner animation="border" variant="primary" className="mb-2" />
              <div className="rs-state-desc mb-0">Loading daily site requisitions...</div>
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
        <div className="d-flex flex-column gap-3">
          {groupedProjects.map((projectGroup) => {
            const projectTotals = resolveProjectTotals(projectGroup)
            const hasActions = actions.length > 0
            const footerCells = [
              { content: 'Grand Total', colSpan: 3, className: 'fw-semibold text-uppercase text-muted' },
              { content: formatAmount(projectTotals.amount), align: 'end', className: 'fw-semibold rs-total-cell rs-total-cell--req' },
              { content: formatAmount(projectTotals.paid), align: 'end', className: 'fw-semibold rs-total-cell rs-total-cell--paid' },
              { content: formatAmount(projectTotals.due), align: 'end', className: 'fw-semibold rs-total-cell rs-total-cell--due' },
              { content: formatAmount(projectTotals.approved), align: 'end', className: 'fw-semibold' },
              { content: '—', className: 'text-muted' },
              ...(hasActions ? [{ content: null }] : []),
            ]

            return (
              <Card key={projectGroup.project_id} className="rs-card rs-project-card overflow-hidden">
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
                    <span className="fw-bold text-primary font-monospace">৳{formatAmount(projectTotals.amount)}</span>
                    <span className="text-muted ms-2">Paid:</span>
                    <span className="fw-bold text-success font-monospace">৳{formatAmount(projectTotals.paid)}</span>
                    <span className="text-muted ms-2">Due:</span>
                    <span className="fw-bold text-danger font-monospace">৳{formatAmount(projectTotals.due)}</span>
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
                        columns={columns}
                        actions={actions}
                        loading={false}
                        onRowClick={handleRowClick}
                        emptyText="No daily site requisition items found in this section."
                      />
                    </div>
                  ))}

                  <div className="mt-3">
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
                  </div>
                </Card.Body>
              </Card>
            )
          })}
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
