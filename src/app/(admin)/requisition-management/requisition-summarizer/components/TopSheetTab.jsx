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
      {/* --- Executive KPI Stat Cards --- */}
      <Row className="mb-3 g-3">
        {/* Total Requisition Card */}
        <Col xs={12} md={4}>
          <Card className="rs-card rs-stat-card rs-stat-card--primary h-100">
            <Card.Body className="p-3 d-flex align-items-center justify-content-between">
              <div>
                <div className="rs-stat-label mb-1">Total Requisition</div>
                <div className="rs-stat-amount">{formatCurrency(totals.grand_total)}</div>
                <div className="mt-1 d-flex align-items-center gap-1 small text-muted">
                  <span className="fw-semibold text-body">{headers.length}</span>
                  <span>project item{headers.length !== 1 ? 's' : ''} summarized</span>
                </div>
              </div>
              <div className="rs-stat-icon-wrap">
                <IconifyIcon icon="solar:wallet-money-bold-duotone" className="fs-24" />
              </div>
            </Card.Body>
          </Card>
        </Col>

        {/* Already Paid Card */}
        <Col xs={12} md={4}>
          <Card className="rs-card rs-stat-card rs-stat-card--success h-100">
            <Card.Body className="p-3 d-flex align-items-center justify-content-between">
              <div>
                <div className="rs-stat-label mb-1">Already Paid</div>
                <div className="rs-stat-amount">{formatCurrency(totals.grand_paid)}</div>
                <div className="mt-1 d-flex align-items-center gap-1 small text-muted">
                  {totals.grand_total > 0 ? (
                    <span className="badge bg-success-subtle text-success border border-success-subtle px-1.5 py-0.5">
                      {((totals.grand_paid / totals.grand_total) * 100).toFixed(1)}% settled
                    </span>
                  ) : (
                    <span>0.0% settled</span>
                  )}
                </div>
              </div>
              <div className="rs-stat-icon-wrap">
                <IconifyIcon icon="solar:check-circle-bold-duotone" className="fs-24" />
              </div>
            </Card.Body>
          </Card>
        </Col>

        {/* Total Due Card */}
        <Col xs={12} md={4}>
          <Card className="rs-card rs-stat-card rs-stat-card--danger h-100">
            <Card.Body className="p-3 d-flex align-items-center justify-content-between">
              <div>
                <div className="rs-stat-label mb-1">Total Due Amount</div>
                <div className="rs-stat-amount">{formatCurrency(totals.grand_due)}</div>
                <div className="mt-1 d-flex align-items-center gap-1 small text-muted">
                  {totals.grand_total > 0 ? (
                    <span className="badge bg-danger-subtle text-danger border border-danger-subtle px-1.5 py-0.5">
                      {((totals.grand_due / totals.grand_total) * 100).toFixed(1)}% remaining
                    </span>
                  ) : (
                    <span>0.0% remaining</span>
                  )}
                </div>
              </div>
              <div className="rs-stat-icon-wrap">
                <IconifyIcon icon="solar:danger-triangle-bold-duotone" className="fs-24" />
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* --- Main Table Dashboard Card --- */}
      <Card className="rs-card overflow-hidden">
        {/* Unified Card Header & Toolbar */}
        <div className="rs-top-sheet-header">
          <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
            {/* Title & Metadata */}
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <span className="rs-kicker-badge">
                <IconifyIcon icon="solar:document-text-bold-duotone" className="fs-14" />
                Top Sheet
              </span>
              <h5 className="mb-0 fw-bold fs-16 text-body">Daily Requisition Summary</h5>
              <div className="d-inline-flex align-items-center gap-2 ms-md-2">
                <span className="rs-meta-pill">
                  <IconifyIcon icon="solar:calendar-bold-duotone" className="text-primary fs-14" />
                  {formatDate(date)}
                </span>
                {summarizeStatus === 'SUCCESS' && headers.length > 0 && (
                  <span className="badge bg-primary-subtle text-primary border border-primary-subtle fw-semibold">
                    {headers.length} Records
                  </span>
                )}
              </div>
            </div>

            {/* Actions & Tools */}
            <div className="d-flex align-items-center gap-2 flex-wrap ms-auto">
              {/* Search Box */}
              <div className="rs-search-input">
                <InputGroup size="sm">
                  <InputGroup.Text>
                    <IconifyIcon icon="solar:magnifer-broken" />
                  </InputGroup.Text>
                  <Form.Control
                    placeholder="Search particulars, remarks, project..."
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
              </div>

              {/* Regenerate Action */}
              {summarizeStatus === 'SUCCESS' && headers.length > 0 && permissions.canCreate && (
                <AppButton
                  variant="primary"
                  size="sm"
                  onClick={handleSummarize}
                  disabled={submitting}
                  className="d-flex align-items-center gap-1"
                >
                  {submitting ? (
                    <Spinner animation="border" size="sm" />
                  ) : (
                    <IconifyIcon icon="solar:refresh-circle-bold-duotone" className="fs-16" />
                  )}
                  {submitting ? 'Regenerating...' : 'Re-generate'}
                </AppButton>
              )}

              {/* Exports */}
              {permissions.canExport && (
                <>
                  <AppButton
                    variant="soft-danger"
                    size="sm"
                    onClick={() => handleExport('pdf')}
                    disabled={exportLoading || headers.length === 0}
                    className="d-flex align-items-center gap-1"
                  >
                    <IconifyIcon icon="solar:file-text-bold-duotone" className="fs-16" />
                    PDF
                  </AppButton>
                  <AppButton
                    variant="soft-success"
                    size="sm"
                    onClick={() => handleExport('excel')}
                    disabled={exportLoading || headers.length === 0}
                    className="d-flex align-items-center gap-1"
                  >
                    <IconifyIcon icon="solar:document-bold-duotone" className="fs-16" />
                    Excel
                  </AppButton>
                </>
              )}

              {/* Audit Model History */}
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
            </div>
          </div>
        </div>

        <Card.Body className="p-3">
          {/* Loading state */}
          {loading && (
            <div className="rs-state-box">
              <Spinner animation="border" variant="primary" className="mb-2" />
              <div className="rs-state-desc mb-0">Loading daily top sheet summary records...</div>
            </div>
          )}

          {/* AI Summarization in progress */}
          {!loading && summarizeStatus === 'PENDING' && (
            <div className="rs-state-box">
              <div className="rs-state-icon-container rs-pulse-glow">
                <IconifyIcon icon="solar:refresh-circle-bold-duotone" className="fs-36" />
              </div>
              <h5 className="rs-state-title">AI Summarization In Progress</h5>
              <p className="rs-state-desc">
                Generating top-sheet summary headers and aggregating financial metrics for {formatDate(date)}. This view will refresh automatically.
              </p>
              <div className="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill bg-primary-subtle text-primary small">
                <Spinner animation="grow" size="sm" />
                <span>Processing requisitions...</span>
              </div>
            </div>
          )}

          {/* Empty state */}
          {!loading && summarizeStatus === 'SUCCESS' && headers.length === 0 && (
            <div className="rs-state-box">
              <div className="rs-state-icon-container">
                <IconifyIcon icon="solar:document-text-bold-duotone" className="fs-36" />
              </div>
              <h5 className="rs-state-title">No Summary Generated Yet</h5>
              <p className="rs-state-desc">
                There is no top-sheet daily requisition summary available for {formatDate(date)}. Click below to generate one now.
              </p>
              {permissions.canCreate && (
                <AppButton
                  variant="primary"
                  onClick={handleSummarize}
                  disabled={submitting}
                  className="d-inline-flex align-items-center gap-2"
                >
                  {submitting ? (
                    <Spinner animation="border" size="sm" />
                  ) : (
                    <IconifyIcon icon="solar:refresh-circle-bold-duotone" className="fs-18" />
                  )}
                  {submitting ? 'Generating...' : 'Summarize Requisition'}
                </AppButton>
              )}
            </div>
          )}

          {/* Records Table */}
          {!loading && summarizeStatus === 'SUCCESS' && headers.length > 0 && (
            <div className="rs-table-wrapper">
              <BorderedTable
                data={tableData}
                columns={columns}
                actions={actions}
                loading={loading}
                emptyText="No daily summary records found."
                footerCells={footerCells}
                className="rs-table rs-grand-total"
              />
            </div>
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
