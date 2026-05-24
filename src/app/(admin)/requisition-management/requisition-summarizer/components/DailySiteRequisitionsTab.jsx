import { useState, useEffect, useCallback } from 'react'
import { Card, Button, Row, Col, Spinner, Badge, InputGroup, Form } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import useUrlFilter from '@/hooks/useUrlFilter'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import TableView from '@/components/TableView'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import CreateLineItemModal from '../modals/CreateLineItemModal'
import EditLineItemModal from '../modals/EditLineItemModal'
import { summarizerApi } from '../utils/summarizerApi'
import { useDailySiteTableConfig } from '../hooks/useDailySiteTableConfig'

const DailySiteRequisitionsTab = ({ companyId, date, permissions, showAlert }) => {
  const searchParams = useSearchParams()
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
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showHistoryModal, setShowHistoryModal] = useState(false)
  const [showModelHistoryModal, setShowModelHistoryModal] = useState(false)

  // Active items for action
  const [selectedLineItem, setSelectedLineItem] = useState(null)
  const [deletingItem, setDeletingItem] = useState(null)
  const [submittingDelete, setSubmittingDelete] = useState(false)
  const [deleteError, setDeleteError] = useState('')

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

      const listData = Array.isArray(data) ? data : (data.results || [])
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

  // Exports
  const handleExport = async (format) => {
    if (!companyId) return
    setExportLoading(true)
    try {
      const params = {
        company_id: companyId,
        date,
        project_id: selectedProjectFilter || undefined,
      }
      const response = format === 'pdf' ? await summarizerApi.exportLineItemPdf(params) : await summarizerApi.exportLineItemExcel(params)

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
    setSelectedLineItem,
    setShowEditModal,
    setDeletingItem,
    setShowDeleteModal,
    setShowHistoryModal,
  })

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
      <Card className="border-0 shadow-sm mb-4 bg-light bg-opacity-50">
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
                    placeholder="Search by text..."
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                  />
                  {searchText && (
                    <Button variant="outline-secondary" size="sm" onClick={() => setSearchText('')}>
                      <IconifyIcon icon="solar:close-circle-broken" />
                    </Button>
                  )}
                </InputGroup>
              </Form.Group>
            </Col>
            
            <Col md={3} className="d-flex justify-content-end mt-2 mt-md-0 flex-wrap gap-2">
              {permissions.canAuditViewModel && (
                <Button
                  variant="soft-secondary"
                  size="sm"
                  onClick={() => setShowModelHistoryModal(true)}
                  className="d-flex align-items-center gap-1"
                >
                  <IconifyIcon icon="solar:history-bold-duotone" />
                  Model History
                </Button>
              )}
              {permissions.canExport && (
                <>
                  <Button
                    variant="soft-danger"
                    size="sm"
                    onClick={() => handleExport('pdf')}
                    disabled={exportLoading || groupedProjects.length === 0}
                    className="d-flex align-items-center gap-1"
                  >
                    <IconifyIcon icon="solar:file-text-bold-duotone" />
                    PDF Export
                  </Button>
                  <Button
                    variant="soft-success"
                    size="sm"
                    onClick={() => handleExport('excel')}
                    disabled={exportLoading || groupedProjects.length === 0}
                    className="d-flex align-items-center gap-1"
                  >
                    <IconifyIcon icon="solar:document-bold-duotone" />
                    Excel Export
                  </Button>
                </>
              )}
              {permissions.canCreate && (
                <Button variant="primary" size="sm" onClick={() => setShowCreateModal(true)} className="d-flex align-items-center gap-1">
                  <IconifyIcon icon="solar:add-circle-bold" />
                  Add Requisition
                </Button>
              )}
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Main List Area */}
      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <p className="mt-2 text-muted small">Loading daily site requisitions...</p>
        </div>
      ) : groupedProjects.length === 0 ? (
        <Card className="border-0 shadow-sm py-5 text-center">
          <Card.Body className="px-3">
            <IconifyIcon icon="solar:box-broken" className="fs-60 text-muted mb-3" />
            <h5 className="fw-semibold text-dark">No daily site requisitions found</h5>
            <p className="text-muted small mb-0">There are no line items added for this date or matching your filter parameters.</p>
          </Card.Body>
        </Card>
      ) : (
        <div className="d-flex flex-column gap-4">
          {groupedProjects.map((projectGroup) => (
            <Card key={projectGroup.project_id} className="border-0 shadow-sm overflow-hidden">
              <Card.Header className="bg-light bg-gradient border-bottom py-3">
                <div className="d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:structure-bold" className="text-primary fs-20" />
                  <h6 className="mb-0 fw-bold text-dark">{projectGroup.project_name}</h6>
                  <Badge bg="soft-primary" className="ms-2">
                    Project ID: {projectGroup.project_id}
                  </Badge>
                </div>
              </Card.Header>

              <Card.Body className="p-0">
                {projectGroup.header_types.map((headerGroup, idx) => (
                  <div key={headerGroup.header_type} className={`p-3 ${idx > 0 ? 'border-top' : ''}`}>
                    <div className="d-flex align-items-center gap-2 mb-3">
                      <div className="bg-soft-success p-1 rounded-circle d-inline-flex">
                        <IconifyIcon icon="solar:flag-bold" className="text-success fs-14" />
                      </div>
                      <span className="fw-semibold text-success fs-13">{headerGroup.header_type_display}</span>
                    </div>

                    <TableView
                      data={headerGroup.line_items}
                      columns={columns}
                      actions={actions}
                      loading={false}
                      emptyText="No daily site requisition items found in this section."
                      bordered={true}
                    />
                  </div>
                ))}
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

      {/* EDIT MODAL */}
      <EditLineItemModal
        show={showEditModal}
        onHide={() => {
          setShowEditModal(false)
          setSelectedLineItem(null)
        }}
        onSave={loadLineItemsList}
        lineItem={selectedLineItem}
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
      <RecordHistoryModal
        show={showModelHistoryModal}
        onHide={() => setShowModelHistoryModal(false)}
        fetchData={() => summarizerApi.getLineItemModelHistory()}
        modelName="Daily Site Requisition Lines Model"
      />
    </div>
  )
}

export default DailySiteRequisitionsTab
