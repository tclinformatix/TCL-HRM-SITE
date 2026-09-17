import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { Card, InputGroup, Form, Dropdown, ButtonGroup } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import useUrlFilter from '@/hooks/useUrlFilter'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { revalidateDashboard } from '@/hooks/useDashboardQuery'
import BorderedTable from './BorderedTable'
import SummaryForge from './generation/SummaryForge'
import ExportStudioModal from '../modals/ExportStudioModal'
import formatDate from '@/utils/formatDate'
import { summarizerApi, SUMMARIZER_ANALYTICS_ENDPOINT } from '../utils/summarizerApi'
import { formatAmount } from '../utils/formatters'
import useSummarizeJob from '../hooks/useSummarizeJob'
import { useTopSheetTableConfig } from '../hooks/useTopSheetTableConfig'

const LIST_REFRESH_DEBOUNCE_MS = 700

const TopSheetTab = ({ companyId, date, permissions, showAlert, dailySiteHref = null }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const urlSearch = searchParams.get('ts_search') || ''

  const [list, setList] = useState(null)
  const [loading, setLoading] = useState(false)
  const [searchText, setSearchText] = useState(urlSearch)
  // Rows whose particulars arrived during this visit type themselves in once.
  const [freshIds, setFreshIds] = useState(() => new Set())

  const [editingRowId, setEditingRowId] = useState(null)
  const [editParticulars, setEditParticulars] = useState('')
  const [editRemarks, setEditRemarks] = useState('')
  const [rowUpdating, setRowUpdating] = useState(false)

  const [showHistoryModal, setShowHistoryModal] = useState(false)
  const [selectedHeaderId, setSelectedHeaderId] = useState(null)
  const [showModelHistoryModal, setShowModelHistoryModal] = useState(false)
  const [showExport, setShowExport] = useState(false)
  // A hand-edited row asks before its text is replaced.
  const [confirmRegenerate, setConfirmRegenerate] = useState(null)

  const refreshTimer = useRef(null)
  const requestSeq = useRef(0)

  useEffect(() => {
    setSearchText(urlSearch)
  }, [urlSearch])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchText !== urlSearch) patchUrl({ ts_search: searchText })
    }, 450)
    return () => clearTimeout(timer)
  }, [searchText, urlSearch, patchUrl])

  const fetchHeaderList = useCallback(
    async ({ quiet = false } = {}) => {
      if (!companyId || !date) return
      const seq = ++requestSeq.current
      if (!quiet) setLoading(true)
      try {
        const response = await summarizerApi.getSummaryHeaders({
          company_id: companyId,
          date,
          search: urlSearch || undefined,
          page_size: 1000,
        })
        // A slower, older response must not overwrite a newer one.
        if (seq === requestSeq.current) setList(response)
      } catch (err) {
        showAlert(err.message || 'Failed to load summaries list', 'danger')
      } finally {
        if (seq === requestSeq.current) setLoading(false)
      }
    },
    [companyId, date, urlSearch, showAlert],
  )

  useEffect(() => {
    setFreshIds(new Set())
    fetchHeaderList()
  }, [fetchHeaderList])

  // Coalesce bursts of completed projects into one list request.
  const scheduleRefresh = useCallback(() => {
    clearTimeout(refreshTimer.current)
    refreshTimer.current = setTimeout(() => fetchHeaderList({ quiet: true }), LIST_REFRESH_DEBOUNCE_MS)
  }, [fetchHeaderList])

  useEffect(() => () => clearTimeout(refreshTimer.current), [])

  const { job, isRunning, starting, start } = useSummarizeJob({
    date,
    enabled: Boolean(companyId),
    onProgress: (ids) => {
      setFreshIds((prev) => new Set([...prev, ...ids]))
      scheduleRefresh()
    },
    onFinished: (finished) => {
      scheduleRefresh()
      revalidateDashboard(SUMMARIZER_ANALYTICS_ENDPOINT)
      const parts = [
        finished.done ? `${finished.done} written` : null,
        finished.skipped ? `${finished.skipped} unchanged` : null,
        finished.kept ? `${finished.kept} manual edit${finished.kept === 1 ? '' : 's'} kept` : null,
        finished.fallback ? `${finished.fallback} kept exact figures` : null,
        finished.failed ? `${finished.failed} failed` : null,
      ].filter(Boolean)
      const tone = finished.state === 'FAILED' ? 'danger' : finished.state === 'PARTIAL' ? 'warning' : 'success'
      showAlert(`Top sheet ready: ${parts.join(', ') || 'nothing to do'}`, tone)
    },
  })

  const handleGenerate = async ({ force = false, headerIds = null } = {}) => {
    try {
      await start({ force, headerIds })
    } catch (err) {
      showAlert(err.message || 'Failed to start summarization', 'danger')
    }
  }

  const handleRegenerate = (row) => {
    if (row.summary_status === 'MANUAL') {
      setConfirmRegenerate(row)
      return
    }
    handleGenerate({ force: true, headerIds: [row.id] })
  }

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
      const updated = await summarizerApi.updateHeader(id, { particulars: editParticulars, remarks: editRemarks })
      setList((prev) =>
        prev
          ? {
              ...prev,
              results: prev.results.map((row) =>
                row.id === id ? { ...row, particulars: updated.particulars, remarks: updated.remarks, summary_status: updated.summary_status } : row,
              ),
            }
          : prev,
      )
      setEditingRowId(null)
      // Editing the text clears the row's stale flag and the count on the Generate button.
      fetchHeaderList({ quiet: true })
      return true
    } catch (err) {
      showAlert(err.message || 'Failed to update row details', 'danger')
      return false
    } finally {
      setRowUpdating(false)
    }
  }

  const headers = list?.results || []
  const staleCount = list?.stale_count || 0
  const unsummarizedCount = list?.unsummarized_count || 0
  const needsWork = staleCount + unsummarizedCount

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
    freshIds,
    isRunning,
    onRegenerate: handleRegenerate,
  })

  const tableData = useMemo(() => headers.map((header, index) => ({ ...header, sl: index + 1 })), [headers])

  const footerCells = useMemo(() => {
    if (!tableData.length) return null
    return [
      { content: 'Total Amount', colSpan: 3, className: 'fw-semibold text-uppercase text-muted' },
      { content: formatAmount(list?.grand_total_requisition_amount), align: 'end', className: 'fw-semibold rs-total-cell rs-total-cell--req' },
      { content: formatAmount(list?.grand_already_paid_amount), align: 'end', className: 'fw-semibold rs-total-cell rs-total-cell--paid' },
      { content: formatAmount(list?.grand_total_requisition_due_amount), align: 'end', className: 'fw-semibold rs-total-cell rs-total-cell--due' },
      { content: '—', className: 'text-muted' },
      ...(actions.length ? [{ content: null }] : []),
    ]
  }, [actions.length, list, tableData.length])

  const generateLabel = headers.length ? (needsWork ? `Update ${needsWork} summar${needsWork === 1 ? 'y' : 'ies'}` : 'Re-generate') : 'Generate summaries'
  const firstLoad = loading && !list

  return (
    <div>
      <Card className="rs-card overflow-hidden">
        <div className="rs-top-sheet-header">
          <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <span className="rs-kicker-badge">
                <IconifyIcon icon="solar:document-text-bold-duotone" className="fs-14" />
                Top Sheet
              </span>
              <h5 className="mb-0 fw-bold fs-16 text-body">Daily Requisition Summary</h5>
              <div className="d-inline-flex align-items-center gap-2 ms-md-2 flex-wrap">
                <span className="rs-meta-pill">
                  <IconifyIcon icon="solar:calendar-bold-duotone" className="text-primary fs-14" />
                  {formatDate(date)}
                </span>
                {headers.length > 0 && (
                  <span className="badge bg-primary-subtle text-primary border border-primary-subtle fw-semibold">{headers.length} Projects</span>
                )}
                {!isRunning && needsWork > 0 && (
                  <span className="badge bg-warning-subtle text-warning border border-warning-subtle fw-semibold d-inline-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:refresh-circle-linear" className="fs-14" />
                    {unsummarizedCount ? `${unsummarizedCount} new` : ''}
                    {unsummarizedCount && staleCount ? ' · ' : ''}
                    {staleCount ? `${staleCount} changed` : ''}
                  </span>
                )}
              </div>
            </div>

            <div className="d-flex align-items-center gap-2 flex-wrap ms-auto">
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
                    <AppButton variant="outline-secondary" size="sm" onClick={() => setSearchText('')} className="px-2">
                      <IconifyIcon icon="solar:close-circle-broken" />
                    </AppButton>
                  )}
                </InputGroup>
              </div>

              {permissions.canAuditViewModel && (
                <AppButton variant="soft-secondary" size="sm" icon="solar:history-bold-duotone" onClick={() => setShowModelHistoryModal(true)}>
                  History
                </AppButton>
              )}

              {permissions.canExport && (
                <AppButton
                  variant="soft-primary"
                  size="sm"
                  icon="solar:printer-2-bold-duotone"
                  onClick={() => setShowExport(true)}
                  disabled={headers.length === 0 || isRunning}
                >
                  Export
                </AppButton>
              )}

              {permissions.canCreate && (
                <Dropdown as={ButtonGroup} align="end">
                  <AppButton
                    variant="primary"
                    size="sm"
                    icon="solar:magic-stick-3-bold-duotone"
                    loading={starting}
                    disabled={isRunning || starting}
                    onClick={() => handleGenerate()}
                    title="Writes only projects whose lines changed; unchanged summaries are reused"
                  >
                    {isRunning ? 'Generating…' : generateLabel}
                  </AppButton>
                  {headers.length > 0 && (
                    <>
                      <Dropdown.Toggle split variant="primary" size="sm" disabled={isRunning || starting} className="rs-split-toggle" />
                      <Dropdown.Menu>
                        <Dropdown.Item onClick={() => handleGenerate()}>
                          <IconifyIcon icon="solar:bolt-circle-broken" className="me-2" />
                          Update changed projects only
                        </Dropdown.Item>
                        <Dropdown.Item onClick={() => handleGenerate({ force: true })}>
                          <IconifyIcon icon="solar:restart-broken" className="me-2" />
                          Rewrite every project
                        </Dropdown.Item>
                      </Dropdown.Menu>
                    </>
                  )}
                </Dropdown>
              )}
            </div>
          </div>
        </div>

        <Card.Body className="p-3">
          {isRunning && <SummaryForge job={job} dateLabel={formatDate(date)} />}

          {firstLoad && !isRunning && (
            <div className="rs-forge__skeleton rs-forge__skeleton--standalone" aria-label="Loading top sheet">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="rs-forge__skeleton-row">
                  <span style={{ width: '4%' }} />
                  <span style={{ width: '16%' }} />
                  <span style={{ width: `${48 - row * 6}%` }} />
                  <span style={{ width: '10%' }} />
                  <span style={{ width: '10%' }} />
                </div>
              ))}
            </div>
          )}

          {!firstLoad && !isRunning && headers.length === 0 && (
            <div className="rs-state-box">
              <div className="rs-state-icon-container">
                <IconifyIcon icon="solar:magic-stick-3-bold-duotone" className="fs-36" />
              </div>
              <h5 className="rs-state-title">{unsummarizedCount ? 'Ready to write the top sheet' : 'No Summary Generated Yet'}</h5>
              <p className="rs-state-desc">
                {unsummarizedCount
                  ? `${unsummarizedCount} project${unsummarizedCount === 1 ? ' has' : 's have'} site requisitions staged for ${formatDate(date)}. Generate a one-line summary for each, with every quantity, rate and amount kept exact.`
                  : `There are no daily site requisitions staged for ${formatDate(date)} yet. Stage lines on the Daily Site Requisitions page first.`}
              </p>
              {!unsummarizedCount && dailySiteHref && (
                <AppButton as={Link} href={dailySiteHref} variant="soft-primary" icon="solar:buildings-bold-duotone">
                  Open Daily Site Requisitions
                </AppButton>
              )}
              {permissions.canCreate && unsummarizedCount > 0 && (
                <AppButton variant="primary" icon="solar:magic-stick-3-bold-duotone" loading={starting} onClick={() => handleGenerate()}>
                  Generate summaries
                </AppButton>
              )}
            </div>
          )}

          {headers.length > 0 && (
            <div className={['rs-table-wrapper', isRunning ? 'mt-3' : '', loading ? 'rs-refreshing' : ''].filter(Boolean).join(' ')}>
              <BorderedTable
                data={tableData}
                columns={columns}
                actions={actions}
                emptyText="No daily summary records found."
                footerCells={footerCells}
                className="rs-table rs-grand-total"
              />
            </div>
          )}
        </Card.Body>
      </Card>

      <ExportStudioModal
        show={showExport}
        onHide={() => setShowExport(false)}
        kind="top-sheet"
        date={date}
        title="Top Sheet · Daily Site Requisition Summary"
        permissions={permissions}
      />

      <ActionConfirmModal
        show={Boolean(confirmRegenerate)}
        onHide={() => setConfirmRegenerate(null)}
        onConfirm={() => {
          const row = confirmRegenerate
          setConfirmRegenerate(null)
          handleGenerate({ force: true, headerIds: [row.id] })
        }}
        icon="solar:magic-stick-3-broken"
        actionName="Regenerate"
        actionTimeName="Regenerating"
        variant="warning"
        message="This summary was edited by hand. Regenerating replaces the edited text with a new AI summary. The edited text stays in the row's history."
        itemName={confirmRegenerate?.project_name}
        irreversible={false}
      />

      <RecordHistoryModal
        show={showHistoryModal}
        onHide={() => {
          setShowHistoryModal(false)
          setSelectedHeaderId(null)
        }}
        fetchData={() => summarizerApi.getHeaderHistory(selectedHeaderId)}
        modelName="Top Sheet Header"
      />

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
