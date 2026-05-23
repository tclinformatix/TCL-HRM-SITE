import { useState, useEffect, useRef, useCallback } from 'react'
import { Card, Table, Form, Button, Row, Col, Spinner, Badge, OverlayTrigger, Tooltip } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import { summarizerApi } from '../utils/summarizerApi'

const TopSheetTab = ({ companyId, projectId, date, search, permissions, showAlert }) => {
  const [headers, setHeaders] = useState([])
  const [totals, setTotals] = useState({
    grand_total: 0,
    grand_paid: 0,
    grand_due: 0,
  })

  // Table pagination/search states
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)

  // Status check states
  const [summarizeStatus, setSummarizeStatus] = useState('IDLE') // IDLE, PENDING, SUCCESS, ERROR
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [exportLoading, setExportLoading] = useState(false)

  // Inline editing row states
  const [editingRowId, setEditingRowId] = useState(null)
  const [editParticulars, setEditParticulars] = useState('')
  const [editRemarks, setEditRemarks] = useState('')
  const [rowUpdating, setRowUpdating] = useState(false)

  // Audit history modal states
  const [showHistoryModal, setShowHistoryModal] = useState(false)
  const [selectedHeaderId, setSelectedHeaderId] = useState(null)

  const pollingTimer = useRef(null)

  // Format currency helper
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-BD', {
      style: 'currency',
      currency: 'BDT',
      minimumFractionDigits: 2,
    }).format(amount || 0)
  }

  // Check status & load data
  const checkStatusAndLoad = useCallback(async () => {
    if (!companyId || !date) return
    setLoading(true)
    try {
      const statusData = await summarizerApi.getSummarizeStatus(date)
      setSummarizeStatus(statusData.status)

      if (statusData.status === 'PENDING') {
        startPolling()
      } else {
        await fetchHeaderList()
      }
    } catch (err) {
      setSummarizeStatus('ERROR')
      showAlert(err.message || 'Failed to fetch status', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, date, projectId, search, currentPage])

  useEffect(() => {
    checkStatusAndLoad()
    return () => stopPolling()
  }, [companyId, projectId, date, search, currentPage])

  const startPolling = () => {
    stopPolling()
    pollingTimer.current = setInterval(async () => {
      try {
        const statusData = await summarizerApi.getSummarizeStatus(date)
        if (statusData.status === 'SUCCESS') {
          stopPolling()
          setSummarizeStatus('SUCCESS')
          await fetchHeaderList()
        }
      } catch (err) {
        stopPolling()
        setSummarizeStatus('ERROR')
      }
    }, 5000)
  }

  const stopPolling = () => {
    if (pollingTimer.current) {
      clearInterval(pollingTimer.current)
      pollingTimer.current = null
    }
  }

  const fetchHeaderList = async () => {
    try {
      const data = await summarizerApi.getSummaryHeaders({
        company_id: companyId,
        project_id: projectId || undefined,
        date: date,
        search: search || undefined,
        page: currentPage,
      })

      setHeaders(data.results || [])
      setTotals({
        grand_total: data.grand_total_requisition_amount || 0,
        grand_paid: data.grand_already_paid_amount || 0,
        grand_due: data.grand_total_requisition_due_amount || 0,
      })
      setTotalPages(data.total_pages || 1)
      setTotalCount(data.count || 0)
    } catch (err) {
      showAlert(err.message || 'Failed to load summaries list', 'danger')
    }
  }

  // Trigger manual summary
  const handleSummarize = async () => {
    setSubmitting(true)
    try {
      const response = await summarizerApi.summarize(date)
      setSummarizeStatus('PENDING')
      showAlert(response.message || 'Summarization started', 'success')
      startPolling()
    } catch (err) {
      showAlert(err.message || 'Failed to trigger summarization', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Edit action
  const handleStartEdit = (row) => {
    setEditingRowId(row.id)
    setEditParticulars(row.particulars || '')
    setEditRemarks(row.remarks || '')
  }

  const handleCancelEdit = () => {
    setEditingRowId(null)
    setEditParticulars('')
    setEditRemarks('')
  }

  const handleSaveRow = async (id) => {
    setRowUpdating(true)
    try {
      await summarizerApi.updateHeader(id, {
        particulars: editParticulars,
        remarks: editRemarks,
      })
      showAlert('Header summary updated successfully', 'success')
      setEditingRowId(null)
      fetchHeaderList()
    } catch (err) {
      showAlert(err.message || 'Failed to update row details', 'danger')
    } finally {
      setRowUpdating(false)
    }
  }

  // Exports
  const handleExport = async (format) => {
    if (!companyId) return
    setExportLoading(true)
    try {
      const params = { company_id: companyId, date, project_id: projectId }
      const response = format === 'pdf' 
        ? await summarizerApi.exportHeaderPdf(params)
        : await summarizerApi.exportHeaderExcel(params)
      
      const blob = await response.blob()
      const downloadUrl = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = downloadUrl
      link.download = `Top_Sheet_${date}.${format === 'pdf' ? 'pdf' : 'xlsx'}`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(downloadUrl)
      showAlert(`${format.toUpperCase()} report downloaded successfully`, 'success')
    } catch (err) {
      showAlert(err.message || 'Export failed', 'danger')
    } finally {
      setExportLoading(false)
    }
  }

  return (
    <div>
      {/* Stat Cards */}
      <Row className="mb-4 g-3">
        <Col md={4}>
          <Card className="border-0 shadow-sm bg-primary bg-gradient text-white overflow-hidden">
            <Card.Body className="py-4 position-relative">
              <div className="position-absolute end-0 bottom-0 opacity-10 mb-n3 me-n3">
                <IconifyIcon icon="solar:wallet-bold" className="fs-120" />
              </div>
              <div className="small opacity-75 text-uppercase fw-semibold mb-1">Total Requisition Amount</div>
              <div className="fs-24 fw-bold">{formatCurrency(totals.grand_total)}</div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="border-0 shadow-sm bg-success bg-gradient text-white overflow-hidden">
            <Card.Body className="py-4 position-relative">
              <div className="position-absolute end-0 bottom-0 opacity-10 mb-n3 me-n3">
                <IconifyIcon icon="solar:card-transfer-bold" className="fs-120" />
              </div>
              <div className="small opacity-75 text-uppercase fw-semibold mb-1">Already Paid Amount</div>
              <div className="fs-24 fw-bold">{formatCurrency(totals.grand_paid)}</div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="border-0 shadow-sm bg-danger bg-gradient text-white overflow-hidden">
            <Card.Body className="py-4 position-relative">
              <div className="position-absolute end-0 bottom-0 opacity-10 mb-n3 me-n3">
                <IconifyIcon icon="solar:danger-triangle-bold" className="fs-120" />
              </div>
              <div className="small opacity-75 text-uppercase fw-semibold mb-1">Total Due Amount</div>
              <div className="fs-24 fw-bold">{formatCurrency(totals.grand_due)}</div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Main Table Card */}
      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-transparent border-bottom d-flex align-items-center justify-content-between py-3">
          <h5 className="mb-0 fw-semibold text-dark">Top Sheet List</h5>
          <div className="d-flex align-items-center gap-2">
            {permissions.canExport && (
              <>
                <Button
                  variant="soft-danger"
                  size="sm"
                  onClick={() => handleExport('pdf')}
                  disabled={exportLoading || headers.length === 0}
                  className="d-flex align-items-center gap-1"
                >
                  <IconifyIcon icon="solar:file-text-bold-duotone" />
                  PDF Export
                </Button>
                <Button
                  variant="soft-success"
                  size="sm"
                  onClick={() => handleExport('excel')}
                  disabled={exportLoading || headers.length === 0}
                  className="d-flex align-items-center gap-1"
                >
                  <IconifyIcon icon="solar:document-bold-duotone" />
                  Excel Export
                </Button>
              </>
            )}
          </div>
        </Card.Header>

        <Card.Body className="p-0">
          {loading && (
            <div className="text-center py-5">
              <Spinner animation="border" variant="primary" />
              <p className="mt-2 mb-0 small text-muted">Checking summary state...</p>
            </div>
          )}

          {!loading && summarizeStatus === 'PENDING' && (
            <div className="text-center py-5">
              <Spinner animation="grow" variant="primary" className="mb-3" />
              <h5 className="fw-semibold text-primary">AI Summarization In Progress</h5>
              <p className="text-muted mb-0 small max-w-400 mx-auto">
                We are generating the summary header and aggregating all financial metrics for this date. This screen will auto-refresh.
              </p>
            </div>
          )}

          {!loading && summarizeStatus === 'SUCCESS' && headers.length === 0 && (
            <div className="text-center py-5 px-3">
              <IconifyIcon icon="solar:document-broken" className="fs-60 text-muted mb-3" />
              <h5 className="fw-semibold text-dark">No summary has been generated yet</h5>
              <p className="text-muted small mb-4">
                Click the button below to generate a new top-sheet daily requisition summary for {date}.
              </p>
              {permissions.canCreate && (
                <Button
                  variant="primary"
                  onClick={handleSummarize}
                  disabled={submitting}
                  className="d-flex align-items-center gap-2 mx-auto"
                >
                  {submitting ? (
                    <Spinner animation="border" size="sm" />
                  ) : (
                    <IconifyIcon icon="solar:refresh-circle-bold-duotone" className="fs-18" />
                  )}
                  Summarize Requisition
                </Button>
              )}
            </div>
          )}

          {!loading && summarizeStatus === 'SUCCESS' && headers.length > 0 && (
            <div className="table-responsive">
              <Table hover className="align-middle mb-0 custom-table">
                <thead className="table-light text-uppercase fs-11 fw-semibold text-muted">
                  <tr>
                    <th className="ps-4">Project</th>
                    <th>Date</th>
                    <th style={{ width: '25%' }}>Particulars</th>
                    <th className="text-end">Req Amount</th>
                    <th className="text-end">Paid Amount</th>
                    <th className="text-end">Due Amount</th>
                    <th style={{ width: '20%' }}>Remarks</th>
                    <th className="text-center pe-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {headers.map((row) => {
                    const isEditing = editingRowId === row.id
                    return (
                      <tr key={row.id}>
                        <td className="ps-4 fw-semibold text-dark">
                          {row.project?.project_name}
                          <div className="small text-muted font-monospace">{row.project?.project_code}</div>
                        </td>
                        <td>{row.date}</td>
                        <td>
                          {isEditing ? (
                            <Form.Control
                              type="text"
                              value={editParticulars}
                              onChange={(e) => setEditParticulars(e.target.value)}
                              disabled={rowUpdating}
                              size="sm"
                              className="bg-light border-primary"
                            />
                          ) : (
                            <span className="text-dark">{row.particulars || '—'}</span>
                          )}
                        </td>
                        <td className="text-end fw-semibold text-primary">
                          {formatCurrency(row.total_requisition_amount)}
                        </td>
                        <td className="text-end fw-semibold text-success">
                          {formatCurrency(row.alread_paid_amount)}
                        </td>
                        <td className="text-end fw-semibold text-danger">
                          {formatCurrency(row.total_requisition_due_amount)}
                        </td>
                        <td>
                          {isEditing ? (
                            <Form.Control
                              type="text"
                              value={editRemarks}
                              onChange={(e) => setEditRemarks(e.target.value)}
                              disabled={rowUpdating}
                              size="sm"
                              className="bg-light border-primary"
                            />
                          ) : (
                            <span className="text-muted small">{row.remarks || '—'}</span>
                          )}
                        </td>
                        <td className="text-center pe-4">
                          <div className="d-flex align-items-center justify-content-center gap-2">
                            {isEditing ? (
                              <>
                                <Button
                                  variant="soft-success"
                                  size="sm"
                                  onClick={() => handleSaveRow(row.id)}
                                  disabled={rowUpdating}
                                >
                                  {rowUpdating ? (
                                    <Spinner animation="border" size="sm" />
                                  ) : (
                                    <IconifyIcon icon="solar:check-circle-bold" className="fs-16" />
                                  )}
                                </Button>
                                <Button
                                  variant="soft-secondary"
                                  size="sm"
                                  onClick={handleCancelEdit}
                                  disabled={rowUpdating}
                                >
                                  <IconifyIcon icon="solar:close-circle-bold" className="fs-16" />
                                </Button>
                              </>
                            ) : (
                              <>
                                {permissions.canUpdate && (
                                  <OverlayTrigger overlay={<Tooltip>Edit Row</Tooltip>}>
                                    <Button
                                      variant="soft-primary"
                                      size="sm"
                                      onClick={() => handleStartEdit(row)}
                                    >
                                      <IconifyIcon icon="solar:pen-bold" className="fs-14" />
                                    </Button>
                                  </OverlayTrigger>
                                )}
                                {permissions.canAuditView && (
                                  <OverlayTrigger overlay={<Tooltip>Audit Logs</Tooltip>}>
                                    <Button
                                      variant="soft-info"
                                      size="sm"
                                      onClick={() => {
                                        setSelectedHeaderId(row.id)
                                        setShowHistoryModal(true)
                                      }}
                                    >
                                      <IconifyIcon icon="solar:history-bold" className="fs-14" />
                                    </Button>
                                  </OverlayTrigger>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </Table>
            </div>
          )}
        </Card.Body>

        {/* Pagination footer (if multiple pages exist) */}
        {totalPages > 1 && (
          <Card.Footer className="bg-transparent border-top d-flex align-items-center justify-content-between py-3">
            <div className="small text-muted">
              Showing page <b>{currentPage}</b> of <b>{totalPages}</b> (<b>{totalCount}</b> entries)
            </div>
            <div className="d-flex gap-2">
              <Button
                variant="outline-secondary"
                size="sm"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              >
                Previous
              </Button>
              <Button
                variant="outline-secondary"
                size="sm"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              >
                Next
              </Button>
            </div>
          </Card.Footer>
        )}
      </Card>

      {/* Record Audit History Modal */}
      <RecordHistoryModal
        show={showHistoryModal}
        onHide={() => {
          setShowHistoryModal(false)
          setSelectedHeaderId(null)
        }}
        fetchData={() => summarizerApi.getHeaderHistory(selectedHeaderId)}
        modelName="Top Sheet Header"
      />
    </div>
  )
}

export default TopSheetTab
