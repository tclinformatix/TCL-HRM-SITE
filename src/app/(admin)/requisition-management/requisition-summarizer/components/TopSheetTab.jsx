import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { Card, Row, Col, Spinner, InputGroup, Form } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { useSearchParams } from 'next/navigation'
import useUrlFilter from '@/hooks/useUrlFilter'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import BorderedTable from './BorderedTable'
import formatDate from '@/utils/formatDate'
import { summarizerApi } from '../utils/summarizerApi'
import { useTopSheetTableConfig } from '../hooks/useTopSheetTableConfig'

const TopSheetTab = ({ companyId, date, permissions, showAlert }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const urlSearch = searchParams.get('ts_search') || ''

  const [headers, setHeaders] = useState([])
  const [totals, setTotals] = useState({
    grand_total: 0,
    grand_paid: 0,
    grand_due: 0,
  })

  // Local Search states
  const [searchText, setSearchText] = useState(urlSearch)

  // Sync state if URL changes externally
  useEffect(() => {
    setSearchText(urlSearch)
  }, [urlSearch])

  // Debouncing search locally to URL search parameter
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchText !== urlSearch) {
        patchUrl({ ts_search: searchText })
      }
    }, 450)
    return () => clearTimeout(timer)
  }, [searchText, urlSearch, patchUrl])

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

  // Model-level history modal states
  const [showModelHistoryModal, setShowModelHistoryModal] = useState(false)

  const pollingTimer = useRef(null)

  // Format currency helper
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-BD', {
      style: 'currency',
      currency: 'BDT',
      minimumFractionDigits: 2,
    }).format(amount || 0)
  }

  const formatAmount = (amount) => {
    return new Intl.NumberFormat('en-BD', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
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
  }, [companyId, date, urlSearch])

  useEffect(() => {
    checkStatusAndLoad()
    return () => stopPolling()
  }, [companyId, date, urlSearch])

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
      const response = await summarizerApi.getSummaryHeaders({
        company_id: companyId,
        date: date,
        search: urlSearch || undefined,
        page_size: 1000,
      })

      const listData = Array.isArray(response) ? response : response?.results || []
      setHeaders(listData)
      setTotals({
        grand_total: response?.grand_total_requisition_amount || 0,
        grand_paid: response?.grand_already_paid_amount || 0,
        grand_due: response?.grand_total_requisition_due_amount || 0,
      })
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

  // Inline editing events
  const handleStartEdit = async (row) => {
    if (editingRowId && editingRowId !== row.id) {
      const success = await handleSaveRow(editingRowId)
      if (!success) return
    }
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
      return true
    } catch (err) {
      showAlert(err.message || 'Failed to update row details', 'danger')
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
      const response = format === 'pdf' ? await summarizerApi.exportHeaderPdf(date) : await summarizerApi.exportHeaderExcel(date)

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

  // Obtain top sheet table configuration
  const { columns, actions } = useTopSheetTableConfig({
    editingRowId,
    editParticulars,
    setEditParticulars,
    editRemarks,
    setEditRemarks,
    rowUpdating,
    handleSaveRow,
    handleCancelEdit,
    handleStartEdit,
    permissions,
    setSelectedHeaderId,
    setShowHistoryModal,
  })

  const tableData = useMemo(() => headers.map((header, index) => ({ ...header, sl: index + 1 })), [headers])

  const footerCells = useMemo(() => {
    if (!tableData.length) return null

    return [
      { content: 'Total Amount', colSpan: 3, className: 'fw-semibold text-uppercase text-muted' },
      { content: formatAmount(totals.grand_total), align: 'end', className: 'fw-semibold rs-total-cell rs-total-cell--req' },
      { content: formatAmount(totals.grand_paid), align: 'end', className: 'fw-semibold rs-total-cell rs-total-cell--paid' },
      { content: formatAmount(totals.grand_due), align: 'end', className: 'fw-semibold rs-total-cell rs-total-cell--due' },
      { content: '—', className: 'text-muted' },
      ...(actions.length ? [{ content: null }] : []),
    ]
  }, [actions.length, formatAmount, tableData.length, totals.grand_due, totals.grand_paid, totals.grand_total])

  return (
    <div>
      {/* Stat Cards */}
      <Row className="mb-4 g-3">
        <Col md={4}>
          <Card className="rs-card rs-stat-card rs-stat-card--primary overflow-hidden">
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
          <Card className="rs-card rs-stat-card rs-stat-card--success overflow-hidden">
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
          <Card className="rs-card rs-stat-card rs-stat-card--danger overflow-hidden">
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
      <Card className="rs-card rs-table-card overflow-hidden">
        <Card.Header className="rs-top-sheet-header border-bottom-0 py-3 px-3 px-lg-4">
          <div className="d-flex align-items-start justify-content-between gap-3 flex-wrap">
            <div className="d-flex flex-column gap-1">
              <span className="rs-top-sheet-kicker">Top Sheet</span>
              <h5 className="mb-0 fw-bold rs-top-sheet-title">Daily Requisition Summary</h5>
            </div>

            <div className="d-flex flex-column align-items-center justify-content-center text-center flex-grow-1 rs-top-sheet-meta">
              <div className="fw-semibold rs-top-sheet-meta-date">{formatDate(date)}</div>
              <div className="small text-muted">
                {summarizeStatus === 'SUCCESS' && headers.length > 0 ? (
                  <>
                    <span className="fw-semibold text-body">{headers.length}</span> total record{headers.length !== 1 ? 's' : ''} in the current view
                  </>
                ) : (
                  'Summary records will appear here once the top sheet is generated.'
                )}
              </div>
            </div>

            <div className="d-flex align-items-center gap-2 flex-wrap justify-content-end">
              {summarizeStatus === 'SUCCESS' && headers.length > 0 && permissions.canCreate && (
                <AppButton variant="primary" size="sm" onClick={handleSummarize} disabled={submitting} className="d-flex align-items-center gap-1">
                  {submitting ? <Spinner animation="border" size="sm" /> : <IconifyIcon icon="solar:refresh-circle-bold-duotone" className="fs-18" />}
                  {submitting ? 'Regenerating...' : 'Re-generate'}
                </AppButton>
              )}
              {permissions.canExport && (
                <>
                  <AppButton
                    variant="soft-danger"
                    size="sm"
                    onClick={() => handleExport('pdf')}
                    disabled={exportLoading || headers.length === 0}
                    className="d-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:file-text-broken" />
                    PDF Export
                  </AppButton>
                  <AppButton
                    variant="soft-success"
                    size="sm"
                    onClick={() => handleExport('excel')}
                    disabled={exportLoading || headers.length === 0}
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
            </div>
          </div>

          <div className="d-flex justify-content-end mt-3">
            <div className="d-inline-flex align-items-center gap-2 flex-wrap rs-top-sheet-toolbar">
              <div className="rs-top-sheet-search-wrap">
                <InputGroup size="sm" className="rs-top-sheet-search">
                  <InputGroup.Text>
                    <IconifyIcon icon="solar:magnifer-broken" />
                  </InputGroup.Text>
                  <Form.Control
                    placeholder="search using particulars, remarks, project name, project code..."
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                  />
                  {searchText && (
                    <AppButton variant="outline-secondary" size="sm" onClick={() => setSearchText('')}>
                      <IconifyIcon icon="solar:close-circle-broken" />
                    </AppButton>
                  )}
                </InputGroup>
              </div>
            </div>
          </div>
        </Card.Header>

        <Card.Body className={summarizeStatus === 'SUCCESS' && headers.length > 0 ? 'p-3 pt-0' : 'p-0'}>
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
              <h5 className="fw-semibold text-body">No summary has been generated yet</h5>
              <p className="text-muted small mb-4">
                Click the button below to generate a new top-sheet daily requisition summary for {formatDate(date)}.
              </p>
              {permissions.canCreate && (
                <AppButton variant="primary" onClick={handleSummarize} disabled={submitting} className="d-flex align-items-center gap-2 mx-auto">
                  {submitting ? <Spinner animation="border" size="sm" /> : <IconifyIcon icon="solar:refresh-circle-bold-duotone" className="fs-18" />}
                  Summarize Requisition
                </AppButton>
              )}
            </div>
          )}

          {!loading && summarizeStatus === 'SUCCESS' && headers.length > 0 && (
            <BorderedTable
              data={tableData}
              columns={columns}
              actions={actions}
              loading={loading}
              emptyText="No daily summary records found."
              footerCells={footerCells}
              className="rs-table rs-grand-total rs-top-sheet-table mt-3"
            />
          )}
        </Card.Body>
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

      {/* Model Audit History Modal */}
      <HistoryViewModal
        show={showModelHistoryModal}
        onHide={() => setShowModelHistoryModal(false)}
        fetchData={summarizerApi.getHeaderModelHistory}
        modelName="Top Sheet Headers Model"
      />
    </div>
  )
}

export default TopSheetTab
