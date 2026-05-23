import { useState, useEffect, useCallback } from 'react'
import { Card, Table, Form, Button, Row, Col, Spinner, Alert, OverlayTrigger, Tooltip, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import CreateLineItemModal from '../modals/CreateLineItemModal'
import EditLineItemModal from '../modals/EditLineItemModal'
import { summarizerApi } from '../utils/summarizerApi'

const DailySiteRequisitionsTab = ({ companyId, date, search, permissions, showAlert }) => {
  // Data list states
  const [groupedProjects, setGroupedProjects] = useState([])
  const [loading, setLoading] = useState(false)
  const [exportLoading, setExportLoading] = useState(false)

  // Filtering states
  const [localProjects, setLocalProjects] = useState([])
  const [headerTypeChoices, setHeaderTypeChoices] = useState({})
  const [selectedProjectFilter, setSelectedProjectFilter] = useState('')
  const [selectedHeaderTypeFilter, setSelectedHeaderTypeFilter] = useState('')

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showHistoryModal, setShowHistoryModal] = useState(false)

  // Active items for action
  const [selectedLineItem, setSelectedLineItem] = useState(null)
  const [deletingItem, setDeletingItem] = useState(null)
  const [submittingDelete, setSubmittingDelete] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  // Format currency helper
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-BD', {
      style: 'currency',
      currency: 'BDT',
      minimumFractionDigits: 2,
    }).format(amount || 0)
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
        search: search || undefined,
        project_id: selectedProjectFilter || undefined,
        header_type: selectedHeaderTypeFilter || undefined,
        page: currentPage,
      })

      setGroupedProjects(data.results || [])
      setTotalPages(data.total_pages || 1)
      setTotalCount(data.count || 0)
    } catch (err) {
      showAlert(err.message || 'Failed to fetch line items list', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, date, search, selectedProjectFilter, selectedHeaderTypeFilter, currentPage])

  useEffect(() => {
    loadFiltersData()
  }, [companyId])

  useEffect(() => {
    loadLineItemsList()
  }, [companyId, date, search, selectedProjectFilter, selectedHeaderTypeFilter, currentPage])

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

  return (
    <div>
      {/* Filters row inside tab */}
      <Card className="border-0 shadow-sm mb-4">
        <Card.Body className="p-3">
          <Row className="g-3 align-items-center">
            <Col md={3}>
              <Form.Group controlId="localProjectFilter">
                <Form.Label className="small fw-semibold text-muted mb-1">Filter Project</Form.Label>
                <Form.Select
                  size="sm"
                  value={selectedProjectFilter}
                  onChange={(e) => {
                    setSelectedProjectFilter(e.target.value)
                    setCurrentPage(1)
                  }}>
                  <option value="">All Projects</option>
                  {localProjects.map((proj) => (
                    <option key={proj.project_code} value={proj.project_code}>
                      {proj.project_name}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={3}>
              <Form.Group controlId="localHeaderFilter">
                <Form.Label className="small fw-semibold text-muted mb-1">Filter Header Type</Form.Label>
                <Form.Select
                  size="sm"
                  value={selectedHeaderTypeFilter}
                  onChange={(e) => {
                    setSelectedHeaderTypeFilter(e.target.value)
                    setCurrentPage(1)
                  }}>
                  <option value="">All Header Types</option>
                  {Object.entries(headerTypeChoices).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={6} className="d-flex justify-content-end align-items-end h-100 mt-auto">
              <div className="d-flex gap-2 w-100 justify-content-md-end mt-2 mt-md-0">
                {permissions.canExport && (
                  <>
                    <Button
                      variant="soft-danger"
                      size="sm"
                      onClick={() => handleExport('pdf')}
                      disabled={exportLoading || groupedProjects.length === 0}
                      className="d-flex align-items-center gap-1">
                      <IconifyIcon icon="solar:file-text-bold-duotone" />
                      PDF Export
                    </Button>
                    <Button
                      variant="soft-success"
                      size="sm"
                      onClick={() => handleExport('excel')}
                      disabled={exportLoading || groupedProjects.length === 0}
                      className="d-flex align-items-center gap-1">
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
              </div>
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

                    <div className="table-responsive">
                      <Table hover className="align-middle mb-0 custom-table bg-white border rounded">
                        <thead className="table-light text-uppercase fs-10 fw-semibold text-muted border-bottom">
                          <tr>
                            <th className="ps-3" style={{ width: '30%' }}>
                              Requisition Line
                            </th>
                            <th className="text-end">Req Amount</th>
                            <th className="text-end">Approved Amount</th>
                            <th className="text-end">Paid Amount</th>
                            <th className="text-end">Due Amount</th>
                            <th style={{ width: '20%' }}>Remarks</th>
                            <th className="text-center pe-3" style={{ width: '15%' }}>
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {headerGroup.line_items.map((line) => (
                            <tr key={line.id}>
                              <td className="ps-3">
                                <div className="small font-monospace text-muted">{line.requisition_line}</div>
                              </td>
                              <td className="text-end fw-semibold text-primary">{formatCurrency(line.amount)}</td>
                              <td className="text-end fw-semibold text-info">{formatCurrency(line.approved_amount)}</td>
                              <td className="text-end fw-semibold text-success">{formatCurrency(line.paid)}</td>
                              <td className="text-end fw-semibold text-danger">{formatCurrency(line.due)}</td>
                              <td>
                                <span className="small text-muted">{line.remarks || '—'}</span>
                              </td>
                              <td className="text-center pe-3">
                                <div className="d-flex align-items-center justify-content-center gap-1">
                                  {permissions.canUpdate && (
                                    <OverlayTrigger overlay={<Tooltip>Edit Requisition</Tooltip>}>
                                      <Button
                                        variant="soft-primary"
                                        size="xs"
                                        onClick={() => {
                                          setSelectedLineItem(line)
                                          setShowEditModal(true)
                                        }}>
                                        <IconifyIcon icon="solar:pen-bold" className="fs-12" />
                                      </Button>
                                    </OverlayTrigger>
                                  )}
                                  {permissions.canDelete && (
                                    <OverlayTrigger overlay={<Tooltip>Delete Requisition</Tooltip>}>
                                      <Button
                                        variant="soft-danger"
                                        size="xs"
                                        onClick={() => {
                                          setDeletingItem(line)
                                          setShowDeleteModal(true)
                                        }}>
                                        <IconifyIcon icon="solar:trash-bin-minimalistic-bold" className="fs-12" />
                                      </Button>
                                    </OverlayTrigger>
                                  )}
                                  {permissions.canAuditView && (
                                    <OverlayTrigger overlay={<Tooltip>Audit Logs</Tooltip>}>
                                      <Button
                                        variant="soft-info"
                                        size="xs"
                                        onClick={() => {
                                          setSelectedLineItem(line)
                                          setShowHistoryModal(true)
                                        }}>
                                        <IconifyIcon icon="solar:history-bold" className="fs-12" />
                                      </Button>
                                    </OverlayTrigger>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </div>
                  </div>
                ))}
              </Card.Body>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination Footer */}
      {!loading && totalPages > 1 && (
        <Card className="border-0 shadow-sm mt-4">
          <Card.Body className="d-flex align-items-center justify-content-between py-3">
            <div className="small text-muted">
              Showing page <b>{currentPage}</b> of <b>{totalPages}</b> (<b>{totalCount}</b> entries)
            </div>
            <div className="d-flex gap-2">
              <Button variant="outline-secondary" size="sm" disabled={currentPage === 1} onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}>
                Previous
              </Button>
              <Button
                variant="outline-secondary"
                size="sm"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}>
                Next
              </Button>
            </div>
          </Card.Body>
        </Card>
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
    </div>
  )
}

export default DailySiteRequisitionsTab
