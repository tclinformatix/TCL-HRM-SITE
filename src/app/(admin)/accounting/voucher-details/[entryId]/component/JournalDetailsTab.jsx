'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Row, Col, Card, CardBody, CardHeader, Badge, Table, Form, InputGroup, Spinner, Modal, Alert } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import BackButton from '@/components/ui/BackButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { voucherApi, voucherLineApi } from '../../../voucher-management/utils/voucherApi'
import LoadingComponent from '@/components/ui/LoadingComponent'
import { fmt } from '../../../voucher-management/utils/helper'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import WorkflowActionPanel from '@/components/signatory/WorkflowActionPanel'
import EntryInfoSection from './EntryInfoSection'
import LineRow from './LineRow'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'

// ─── Module-level config ──────────────────────────────────────────────────────

const EMPTY_LINE = { account: '', cost_center: '', subsidiary_entity: '', description: '', debit: '0.00', credit: '0.00' }

const ENTRY_ACTIONS = {
  submit: { icon: 'solar:check-circle-broken', actionName: 'Submit', variant: 'success', label: 'posted' },
  resubmit: { icon: 'solar:restart-circle-broken', actionName: 'Resubmit', variant: 'primary', label: 'resubmitted' },
  reverse: { icon: 'solar:arrow-to-down-left-broken', actionName: 'Reverse', variant: 'info', label: 'reversed' },
}

const BASE_TABLE_COLS = [
  ['#', 'center'],
  ['Account', 'start'],
  ['Cost Center', 'start'],
  ['Subsidiary / Party', 'start'],
  ['Description', 'start'],
  ['Debit', 'end'],
  ['Credit', 'end'],
]

// ─── Component ────────────────────────────────────────────────────────────────

const JournalDetailsTab = ({ uiPermissions, entryId, compId = null, onBack, showAlert }) => {
  // ── Data ───────────────────────────────────────────────────────────────
  const [entry, setEntry] = useState(null)
  const [resubmitable, setResubmitable] = useState(false)

  // ── Line editing ───────────────────────────────────────────────────────
  const [newLine, setNewLine] = useState(EMPTY_LINE)
  const [editingEntry, setEditingEntry] = useState(false)
  const [editingLineId, setEditingLineId] = useState(null)
  const [editingData, setEditingData] = useState(null)
  const [lineSearch, setLineSearch] = useState('')

  // ── Loading ────────────────────────────────────────────────────────────
  const [loading, setLoading] = useState({
    entry: false,
    utils: false,
    action: false,
    adding: false,
    export: false,
    downloadTemplate: false,
    bulkUpload: false,
  })
  const [lineOp, setLineOp] = useState({ saving: null, deleting: null })

  // ── Modal state ────────────────────────────────────────────────────────
  const [activeModal, setActiveModal] = useState(null)
  const [lineToDelete, setLineToDelete] = useState(null)
  const [modalError, setModalError] = useState('')
  const [reversalReason, setReversalReason] = useState('')

  // ── Bulk Upload States ─────────────────────────────────────────────────
  const [showBulkModal, setShowBulkModal] = useState(false)
  const [bulkFile, setBulkFile] = useState(null)
  const [bulkError, setBulkError] = useState('')

  // ── Helpers ────────────────────────────────────────────────────────────
  const setLoad = (key, val) => setLoading((p) => ({ ...p, [key]: val }))
  const closeModal = () => {
    setActiveModal(null)
    setModalError('')
  }

  const refreshLines = useCallback(async () => {
    const data = await voucherLineApi.get(entryId)
    if (data?.journal_lines) setEntry((prev) => ({ ...prev, lines: data.journal_lines }))
  }, [entryId])

  const handleDownloadTemplate = async () => {
    if (!entryId) return
    setLoad('downloadTemplate', true)
    try {
      const blob = await voucherLineApi.downloadTemplate(entryId)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.style.display = 'none'
      a.href = url
      a.download = `journal_line_template_${entryId}.xlsx`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      showAlert('Template downloaded successfully', 'success')
    } catch (err) {
      showAlert(err.message || 'Failed to download template', 'danger')
    } finally {
      setLoad('downloadTemplate', false)
    }
  }

  const handleBulkUpload = async (e) => {
    e.preventDefault()
    if (!bulkFile) {
      showAlert('Please select a file first', 'warning')
      return
    }

    setLoad('bulkUpload', true)
    setBulkError('')
    try {
      const formData = new FormData()
      formData.append('journal_entry_id', entryId)
      formData.append('file', bulkFile)

      await voucherLineApi.bulkUpload(formData)

      showAlert('Voucher lines uploaded successfully', 'success')
      setBulkFile(null)
      setShowBulkModal(false)
      await loadEntry()
      await refreshLines()
    } catch (err) {
      setBulkError(err.message || 'Failed to upload voucher lines')
      showAlert(err.message || 'Failed to upload voucher lines', 'danger')
    } finally {
      setLoad('bulkUpload', false)
    }
  }

  // ── Fetchers ───────────────────────────────────────────────────────────

  const loadEntry = useCallback(async () => {
    setLoad('entry', true)
    try {
      const data = await voucherApi.get(entryId)
      setEntry(data)
      setResubmitable(Boolean(data?.can_resubmit))
    } catch (err) {
      showAlert(err.message || 'Failed to load entry', 'danger')
    } finally {
      setLoad('entry', false)
    }
  }, [entryId, showAlert])



  useEffect(() => {
    loadEntry()
  }, [loadEntry])

  // ── Line CRUD ──────────────────────────────────────────────────────────

  const startEdit = (line) => {
    if (!uiPermissions.canUpdate) {
      showAlert('You do not have permission to edit voucher lines.', 'danger')
      return
    }

    setEditingLineId(line.id)
    setEditingData({
      account: String(line.account ?? ''),
      cost_center: String(line.cost_center ?? ''),
      subsidiary_entity: String(line.subsidiary_entity ?? ''),
      description: line.description || '',
      debit: line.debit,
      credit: line.credit,
    })
  }
  const cancelEdit = () => {
    setEditingLineId(null)
    setEditingData(null)
  }

  const handleAddLine = async () => {
    if (!uiPermissions.canCreate) {
      showAlert('You do not have permission to add voucher lines.', 'danger')
      return
    }

    setLoad('adding', true)
    try {
      await voucherLineApi.create({
        entry_id: entryId,
        account_id: newLine.account,
        cost_center_id: newLine.cost_center,
        subsidiary_entity_id: newLine.subsidiary_entity || null,
        description: newLine.description || '',
        debit: newLine.debit,
        credit: newLine.credit,
      })
      showAlert('Line added successfully', 'success')
      setNewLine(EMPTY_LINE)
      await refreshLines()
    } catch (err) {
      showAlert(err.message || 'Failed to add line', 'danger')
    } finally {
      setLoad('adding', false)
    }
  }

  const handleSaveLine = async (line) => {
    if (!uiPermissions.canUpdate) {
      showAlert('You do not have permission to edit voucher lines.', 'danger')
      return
    }

    const d = { ...editingData, debit: editingData.debit || '0', credit: editingData.credit || '0' }
    if (Number(d.debit) === 0 && Number(d.credit) === 0) {
      showAlert('Either Debit or Credit must be greater than zero', 'warning')
      return
    }
    setLineOp((p) => ({ ...p, saving: line.id }))
    try {
      await voucherLineApi.update(line.id, {
        account_id: d.account,
        cost_center_id: d.cost_center,
        subsidiary_entity_id: d.subsidiary_entity || null,
        description: d.description || '',
        debit: d.debit,
        credit: d.credit,
      })
      showAlert('Line updated successfully', 'success')
      cancelEdit()
      await refreshLines()
    } catch (err) {
      showAlert(err.message || 'Failed to update line', 'danger')
    } finally {
      setLineOp((p) => ({ ...p, saving: null }))
    }
  }

  const handleDeleteLine = async () => {
    if (!uiPermissions.canDelete) {
      showAlert('You do not have permission to delete voucher lines.', 'danger')
      return
    }

    setLineOp((p) => ({ ...p, deleting: lineToDelete.id }))
    try {
      await voucherLineApi.delete(lineToDelete.id)
      showAlert('Line deleted successfully', 'success')
      cancelEdit()
      await refreshLines()
    } catch (err) {
      showAlert(err.message || 'Failed to delete line', 'danger')
    } finally {
      setLineOp((p) => ({ ...p, deleting: null }))
      setLineToDelete(null)
      closeModal()
    }
  }

  // ── Entry lifecycle (submit / resubmit / reverse) ─────────────────────

  const handleEntryAction = useCallback(
    async (action) => {
      const canPerformAction = {
        submit: uiPermissions.canSubmit,
        resubmit: uiPermissions.canResubmit,
        reverse: uiPermissions.canOverride,
      }

      if (!canPerformAction[action]) {
        showAlert(`You do not have permission to ${action} this voucher.`, 'danger')
        closeModal()
        return
      }

      if (action === 'reverse' && !reversalReason.trim()) {
        setModalError('Reversal reason is required.')
        return
      }

      const apiMap = {
        submit: () => voucherApi.submitJournal(entry.id),
        resubmit: () => voucherApi.resubmit(entry.id),
        reverse: () => voucherApi.reverse(entry.id, { reversal_date: new Date().toLocaleDateString('en-CA'), reason: reversalReason }),
      }

      setLoad('action', true)
      try {
        await apiMap[action]()
        showAlert(`Voucher entry ${ENTRY_ACTIONS[action].label} successfully`)
        setReversalReason('')
        closeModal()
        loadEntry()
      } catch (err) {
        setModalError(err.message || `Failed to ${action} entry`)
      } finally {
        setLoad('action', false)
      }
    },
    [entry, reversalReason, showAlert, loadEntry, uiPermissions],
  )

  const handleExport = async () => {
    if (!entry?.id) return
    try {
      setLoad('export', true)
      const blob = await voucherApi.getExport(entry.id)
      const url = window.URL.createObjectURL(blob)
      window.open(url, '_blank')
      showAlert('Voucher report opened in a new tab', 'success')
    } catch (error) {
      showAlert(error?.message || 'Failed to export voucher', 'danger')
    } finally {
      setLoad('export', false)
    }
  }

  // ── Derived values ─────────────────────────────────────────────────────

  const filteredLines = useMemo(() => {
    const lines = Array.isArray(entry?.lines) ? entry.lines : []
    const q = lineSearch.toLowerCase().trim()
    if (!q) return lines
    return lines.filter(
      (l) =>
        l.account_name?.toLowerCase().includes(q) ||
        l.cost_center_name?.toLowerCase().includes(q) ||
        l.subsidiary_name?.toLowerCase().includes(q) ||
        l.description?.toLowerCase().includes(q),
    )
  }, [entry?.lines, lineSearch])

  const totals = useMemo(() => {
    const base = (Array.isArray(entry?.lines) ? entry.lines : []).reduce(
      (acc, l) => {
        const live = editingLineId === l.id && editingData
        return {
          debit: acc.debit + parseFloat(live ? editingData.debit || 0 : l.debit || 0),
          credit: acc.credit + parseFloat(live ? editingData.credit || 0 : l.credit || 0),
        }
      },
      { debit: 0, credit: 0 },
    )
    return { debit: base.debit + parseFloat(newLine.debit || 0), credit: base.credit + parseFloat(newLine.credit || 0) }
  }, [entry?.lines, editingLineId, editingData, newLine])

  const isBalanced = totals.debit.toFixed(2) === totals.credit.toFixed(2)
  const isDraft = entry?.status === 'DRAFT'
  const canCreateLines = uiPermissions.canCreate && isDraft
  const canRenderEditLines = uiPermissions.canUpdate
  const canRenderDeleteLines = uiPermissions.canDelete
  const canEditLines = canRenderEditLines && isDraft
  const canDeleteLines = canRenderDeleteLines && isDraft
  const canShowLineActions = canCreateLines || canRenderEditLines || canRenderDeleteLines
  const tableCols = canShowLineActions ? [...BASE_TABLE_COLS, ['Actions', 'center']] : BASE_TABLE_COLS
  const isEntryModal = activeModal && activeModal in ENTRY_ACTIONS
  const isDeleteModal = activeModal === 'deleteLine'

  // ── Guards ─────────────────────────────────────────────────────────────

  if (loading.entry || loading.utils) return <LoadingComponent subName="Accounting" title="Voucher Details" message="Loading entry details…" />
  if (!entry) return null

  const docNo = entry.doc_no || 'DRAFT'

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <>
      <div className="p-3">
        {/* ── Page Header ────────────────────────────────────────── */}
        <section className="d-flex align-items-center justify-content-between mb-3">
          <div className="d-flex align-items-center gap-3">
            <BackButton onClick={onBack} forceHistory={true} />
            <h5 className="mb-0 fw-bold">Voucher No: {docNo}</h5>
          </div>
          <div className="d-flex align-items-center gap-2">
            <WorkflowActionPanel
              status={entry.status}
              resubmitable={resubmitable}
              uiPermissions={uiPermissions}
              onAction={(action) => setActiveModal(action)}
              disableSubmit={!isBalanced || editingEntry}
              loadingAction={loading.action}
            >
              {uiPermissions.canExport && (
                <Button variant="info" onClick={handleExport} disabled={!entry || loading.export}>
                  {loading.export ? (
                    <span>
                      <Spinner size="sm" /> Exporting
                    </span>
                  ) : (
                    <span>
                      <IconifyIcon icon="solar:download-broken" /> Export
                    </span>
                  )}
                </Button>
              )}

              {(entry.status === 'POSTED' || entry.status === 'Approved' || entry.status === 'APPROVED') && uiPermissions.canOverride && (
                <Button variant="info" disabled={loading.action} onClick={() => setActiveModal('reverse')}>
                  <IconifyIcon icon="solar:restart-broken" className="" /> Reverse
                </Button>
              )}
            </WorkflowActionPanel>
          </div>
        </section>

        <Row className="g-3">
          {/* ── Voucher Information ──────────────────────────────── */}
          <Col xs={12}>
            <EntryInfoSection
              onEditingChange={setEditingEntry}
              entry={entry}
              uiPermissions={uiPermissions}
              onSaved={loadEntry}
              showAlert={showAlert}
            />
          </Col>

          {uiPermissions.canBulkUpload && isDraft && (
            <Col xs={12} className="d-flex justify-content-end gap-2 mb-n1">
              <Button
                variant="soft-secondary"
                size="sm"
                onClick={handleDownloadTemplate}
                disabled={loading.downloadTemplate}
                className="d-inline-flex align-items-center gap-1"
              >
                {loading.downloadTemplate ? (
                  <Spinner size="sm" />
                ) : (
                  <IconifyIcon icon="solar:download-broken" className="fs-16" />
                )}
                Download Template
              </Button>
              <Button
                variant="soft-primary"
                size="sm"
                onClick={() => setShowBulkModal(true)}
                className="d-inline-flex align-items-center gap-1"
              >
                <IconifyIcon icon="solar:upload-broken" className="fs-16" />
                Bulk Upload
              </Button>
            </Col>
          )}

          {/* ── Voucher Lines ──────────────────────────────────── */}
          <Col xs={12}>
            <Card className="border">
              <CardHeader className="py-2 border-bottom">
                <div className="d-flex align-items-center justify-content-between gap-2">
                  <span className="fw-medium d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:list-broken" className="fs-16 text-primary" />
                    Voucher Lines
                    <Badge bg="primary" pill>
                      {entry.lines?.length ?? 0}
                    </Badge>
                  </span>
                  <InputGroup size="sm" style={{ width: 240 }}>
                    <InputGroup.Text className="bg-light border-end-0">
                      <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                    </InputGroup.Text>
                    <Form.Control
                      className="border-start-0 bg-light"
                      placeholder="Account, cost centre, description…"
                      value={lineSearch}
                      onChange={(e) => setLineSearch(e.target.value)}
                    />
                    {lineSearch && (
                      <Button variant="outline-secondary" onClick={() => setLineSearch('')}>
                        <IconifyIcon icon="solar:close-circle-broken" />
                      </Button>
                    )}
                  </InputGroup>
                </div>
              </CardHeader>
              <CardBody className="p-0">
                <div className="table-responsive">
                  <Table className="align-middle mb-0 table-hover table-bordered">
                    <thead className="bg-light-subtle">
                      <tr>
                        {tableCols.map(([h, align]) => (
                          <th key={h} className="small fw-semibold text-muted py-2" style={{ whiteSpace: 'nowrap', textAlign: align }}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredLines.map((line, index) =>
                        editingLineId === line.id && canEditLines ? (
                          <LineRow
                            key={line.id}
                            mode="edit"
                            line={line}
                            compId={compId}
                            coaEntityId={entry?.coa_entity_id ?? null}
                            formData={editingData}
                            onChange={(f, v) => setEditingData((p) => ({ ...p, [f]: v }))}
                            onSubmit={() => handleSaveLine(line)}
                            onCancel={cancelEdit}
                            actionLoading={lineOp.saving === line.id}
                            serialNo={index + 1}
                          />
                        ) : (
                          <LineRow
                            key={line.id}
                            mode="read"
                            line={line}
                            entryStatus={entry.status}
                            onEdit={startEdit}
                            onDelete={(l) => {
                              if (!canDeleteLines) return
                              setLineToDelete(l)
                              setActiveModal('deleteLine')
                            }}
                            canEdit={canRenderEditLines}
                            canDelete={canRenderDeleteLines}
                            showActionCell={canShowLineActions}
                            isSaving={lineOp.saving === line.id}
                            isDeleting={lineOp.deleting === line.id}
                            serialNo={index + 1}
                          />
                        ),
                      )}

                      {canCreateLines && (
                        <LineRow
                          mode="new"
                          compId={compId}
                          coaEntityId={entry?.coa_entity_id ?? null}
                          formData={newLine}
                          onChange={(f, v) => setNewLine((p) => ({ ...p, [f]: v }))}
                          onSubmit={handleAddLine}
                          actionLoading={loading.adding}
                          serialNo={filteredLines.length + 1}
                        />
                      )}

                      <tr className="table-light fw-bold">
                        <td colSpan={5} className="text-end pe-3 text-muted small">
                          Totals
                        </td>
                        <td className="text-end text-success">{fmt(totals.debit)}</td>
                        <td className="text-end text-danger">{fmt(totals.credit)}</td>
                        {canShowLineActions && <td />}
                      </tr>
                    </tbody>
                  </Table>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* ── Signatory Section Header ───────────────────────── */}
          {entry.signatory_details?.['1'] && (
            <Col xs={12}>
              <h4 className="fw-bold px-1">Voucher Posting Signatory Layer</h4>
            </Col>
          )}

          {/* Signatories full row */}
          <Col xs={12}>
            <SignatoryCard
              signatory_details={entry.signatory_details ?? {}}
              signatory_history={entry.signatory_history ?? {}}
              objectId={entryId}
              modelName="journalentry"
              status={entry.status}
              uiPermissions={{ ...uiPermissions, canResubmit: resubmitable }}
              onActionSuccess={loadEntry}
            />
          </Col>
        </Row>
      </div>

      {/* ── Entry lifecycle modal (submit / resubmit / reverse) ───── */}
      {isEntryModal && (
        <ActionConfirmModal
          show
          onHide={() => {
            closeModal()
            setReversalReason('')
          }}
          icon={ENTRY_ACTIONS[activeModal].icon}
          actionName={ENTRY_ACTIONS[activeModal].actionName}
          variant={ENTRY_ACTIONS[activeModal].variant}
          message={
            activeModal === 'submit'
              ? `Post voucher "${docNo}" to the approval workflow?`
              : activeModal === 'resubmit'
                ? `Resubmit voucher "${docNo}" for re-approval?`
                : `Reverse voucher "${docNo}"? This will create a counter entry.`
          }
          onConfirm={() => handleEntryAction(activeModal)}
          submitting={loading.action}
          error={modalError}>
          {activeModal === 'reverse' && (
            <Form.Control
              as="textarea"
              placeholder="Reason for reversal *"
              value={reversalReason}
              onChange={(e) => {
                setReversalReason(e.target.value)
                setModalError('')
              }}
              isInvalid={!!modalError && !reversalReason.trim()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleEntryAction('reverse')
                }
              }}
            />
          )}
        </ActionConfirmModal>
      )}

      {/* ── Delete line confirm modal ──────────────────────────────── */}
      {isDeleteModal && lineToDelete && (
        <ActionConfirmModal
          show
          onHide={() => {
            closeModal()
            setLineToDelete(null)
          }}
          icon="solar:trash-bin-minimalistic-broken"
          actionName="Delete Line"
          variant="danger"
          message={`Delete Code #${lineToDelete.account_code} (${lineToDelete.account_name})? This cannot be undone.`}
          onConfirm={handleDeleteLine}
          submitting={lineOp.deleting === lineToDelete?.id}
        />
      )}

      {/* ── Bulk Upload Modal ────────────────────────────────────── */}
      <Modal
        show={showBulkModal}
        onHide={() => {
          if (!loading.bulkUpload) {
            setShowBulkModal(false)
            setBulkFile(null)
            setBulkError('')
          }
        }}
        centered
        backdrop="static"
      >
        <Form onSubmit={handleBulkUpload}>
          <Modal.Header closeButton={!loading.bulkUpload}>
            <Modal.Title className="d-flex align-items-center gap-2 fs-5">
              <IconifyIcon icon="solar:upload-broken" /> Bulk Upload Voucher Lines
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {bulkError && <Alert variant="danger" className="py-2">{bulkError}</Alert>}
            <div className="mb-3">
              <Form.Label>Excel File <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="file"
                accept=".xlsx, .xls"
                onChange={(e) => {
                  const file = e.target.files[0]
                  if (!file) {
                    setBulkFile(null)
                    return
                  }
                  // Basic validation
                  const maxSize = 10 * 1024 * 1024
                  if (file.size > maxSize) {
                    showAlert('File size should not exceed 10MB', 'danger')
                    e.target.value = ''
                    setBulkFile(null)
                    return
                  }
                  const allowedTypes = [
                    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                    'application/vnd.ms-excel',
                  ]
                  const fileExt = file.name.split('.').pop().toLowerCase()
                  if (!allowedTypes.includes(file.type) && fileExt !== 'xlsx' && fileExt !== 'xls') {
                    showAlert('Please select a valid Excel file (.xlsx or .xls)', 'danger')
                    e.target.value = ''
                    setBulkFile(null)
                    return
                  }
                  setBulkFile(file)
                }}
                required
                disabled={loading.bulkUpload}
              />
              <Form.Text className="text-muted">
                Only Excel files (.xlsx, .xls) up to 10MB are supported.
              </Form.Text>
            </div>
          </Modal.Body>
          <Modal.Footer>
            <Button
              variant="light"
              onClick={() => {
                setShowBulkModal(false)
                setBulkFile(null)
                setBulkError('')
              }}
              disabled={loading.bulkUpload}
              className="d-inline-flex align-items-center gap-1"
            >
              <IconifyIcon icon="solar:close-circle-broken" className="fs-16" /> Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={loading.bulkUpload || !bulkFile}
              className="d-inline-flex align-items-center gap-1"
            >
              {loading.bulkUpload ? (
                <>
                  <Spinner size="sm" className="" /> Uploading…
                </>
              ) : (
                <>
                  <IconifyIcon icon="solar:diskette-broken" className="fs-16" /> Upload Template
                </>
              )}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </>
  )
}

export default JournalDetailsTab
