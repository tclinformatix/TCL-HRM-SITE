'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Row, Col, Form, Spinner, Modal } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { voucherApi, voucherLineApi } from '../../../voucher-management/utils/voucherApi'
import LoadingComponent from '@/components/ui/LoadingComponent'
import { fmt } from '../../../voucher-management/utils/helper'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import EntryInfoSection from './EntryInfoSection'
import { VoucherLineDropdown, SubsidiaryDropdown } from './LineRow'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppModal from '@/components/ui/AppModal'

// ─── Module-level config ──────────────────────────────────────────────────────

const EMPTY_LINE = {
  account: '',
  cost_center: '',
  subsidiary_entity: '',
  description: '',
  debit: '0.00',
  credit: '0.00',
}

// ─── Component ────────────────────────────────────────────────────────────────

const JournalDetailsTab = ({ can, entryId, compId = null, onBack, showAlert }) => {
  // ── Data ───────────────────────────────────────────────────────────────
  const [entry, setEntry] = useState(null)
  const [resubmitable, setResubmitable] = useState(false)

  // ── Line editing ───────────────────────────────────────────────────────
  const [newLine, setNewLine] = useState(EMPTY_LINE)
  const [editingEntry, setEditingEntry] = useState(false)
  const [savingEntry, setSavingEntry] = useState(false)
  const [editingLineId, setEditingLineId] = useState(null)
  const [editingData, setEditingData] = useState(null)
  const [lineSearch, setLineSearch] = useState('')

  // ── Loading ────────────────────────────────────────────────────────────
  const [loading, setLoading] = useState({
    entry: false,
    utils: false,
    adding: false,
    downloadTemplate: false,
    bulkUpload: false,
  })
  const [lineOp, setLineOp] = useState({
    saving: null,
    deleting: null,
  })

  // ── Modal state ────────────────────────────────────────────────────────
  const [lineToDelete, setLineToDelete] = useState(null)

  // ── Bulk Upload States ─────────────────────────────────────────────────
  const [showBulkModal, setShowBulkModal] = useState(false)
  const [bulkFile, setBulkFile] = useState(null)

  // ── Helpers ────────────────────────────────────────────────────────────
  const setLoad = (key, val) =>
    setLoading((p) => ({
      ...p,
      [key]: val,
    }))
  const refreshLines = useCallback(async () => {
    const data = await voucherLineApi.get(entryId)
    if (data?.journal_lines)
      setEntry((prev) => ({
        ...prev,
        lines: data.journal_lines,
      }))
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
    if (!can.update) {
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
    if (!can.create) {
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
    if (!can.update) {
      showAlert('You do not have permission to edit voucher lines.', 'danger')
      return
    }

    const d = {
      ...editingData,
      debit: editingData.debit || '0',
      credit: editingData.credit || '0',
    }
    if (Number(d.debit) === 0 && Number(d.credit) === 0) {
      showAlert('Either Debit or Credit must be greater than zero', 'warning')
      return
    }
    setLineOp((p) => ({
      ...p,
      saving: line.id,
    }))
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
      setLineOp((p) => ({
        ...p,
        saving: null,
      }))
    }
  }

  const handleDeleteLine = async () => {
    if (!can.delete) {
      showAlert('You do not have permission to delete voucher lines.', 'danger')
      return
    }

    setLineOp((p) => ({
      ...p,
      deleting: lineToDelete.id,
    }))
    try {
      await voucherLineApi.delete(lineToDelete.id)
      showAlert('Line deleted successfully', 'success')
      cancelEdit()
      await refreshLines()
    } catch (err) {
      showAlert(err.message || 'Failed to delete line', 'danger')
    } finally {
      setLineOp((p) => ({
        ...p,
        deleting: null,
      }))
      setLineToDelete(null)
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
      {
        debit: 0,
        credit: 0,
      },
    )
    return {
      debit: base.debit + parseFloat(newLine.debit || 0),
      credit: base.credit + parseFloat(newLine.credit || 0),
    }
  }, [entry?.lines, editingLineId, editingData, newLine])

  const isBalanced = totals.debit.toFixed(2) === totals.credit.toFixed(2)
  const isDraft = entry?.status === 'DRAFT'
  const isRejected = String(entry?.status || '').toUpperCase() === 'REJECTED'
  const isPosted = ['POSTED', 'APPROVED'].includes(String(entry?.status || '').toUpperCase())
  const canCreateLines = can.create && isDraft
  const canRenderEditLines = can.update
  const canRenderDeleteLines = can.delete
  const canShowLineActions = canCreateLines || canRenderEditLines || canRenderDeleteLines

  const lineTableData = useMemo(
    () => [
      ...filteredLines,
      ...(canCreateLines
        ? [
            {
              id: '__new_voucher_line__',
              __isNew: true,
            },
          ]
        : []),
    ],
    [filteredLines, canCreateLines],
  )

  const lineFormData = (line) => (line.__isNew ? newLine : editingData)
  const isEditingLine = (line) => line.__isNew || editingLineId === line.id
  const updateLineFormData = (line, field, value) => {
    if (line.__isNew) {
      setNewLine((previous) => ({
        ...previous,
        [field]: value,
      }))
    } else {
      setEditingData((previous) => ({
        ...previous,
        [field]: value,
      }))
    }
  }

  const handleLineKeyDown = (event, line) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    const data = lineFormData(line)
    if (!data?.account || !data?.cost_center) return
    if (line.__isNew) {
      handleAddLine()
    } else {
      handleSaveLine(line)
    }
  }

  const lineColumns = useMemo(
    () => [
      {
        key: 'account_name',
        label: 'Account',
        width: 220,
        render: (_, line) => {
          if (!isEditingLine(line)) {
            return (
              <div>
                <div className="fw-medium">{line.account_name}</div>
                <code className="text-primary small">Code: {line.account_code}</code>
              </div>
            )
          }
          const data = lineFormData(line)
          return (
            <VoucherLineDropdown
              compId={compId || entry?.company}
              coaEntityId={entry?.coa_entity_id ?? null}
              type="account"
              value={data?.account || ''}
              onChange={(event) => updateLineFormData(line, 'account', event.target.value || '')}
              placeholder="-- Account"
              name={`account-${line.id}`}
              required
              initialLabel={line.__isNew ? '' : line.account_name}
            />
          )
        },
      },
      {
        key: 'cost_center_name',
        label: 'Cost Center',
        width: 190,
        render: (_, line) => {
          if (!isEditingLine(line)) {
            return <span className="text-muted small">{line.cost_center_name || '—'}</span>
          }
          const data = lineFormData(line)
          return (
            <VoucherLineDropdown
              compId={compId || entry?.company}
              coaEntityId={entry?.coa_entity_id ?? null}
              type="cost_center"
              value={data?.cost_center || ''}
              onChange={(event) => updateLineFormData(line, 'cost_center', event.target.value || '')}
              placeholder="-- Cost Center"
              name={`cost-center-${line.id}`}
              required
              initialLabel={line.__isNew ? '' : line.cost_center_name}
            />
          )
        },
      },
      {
        key: 'subsidiary_name',
        label: 'Subsidiary / Party',
        width: 190,
        render: (_, line) => {
          if (!isEditingLine(line)) {
            return line.subsidiary_name ? (
              <div>
                <div className="fw-medium small">{line.subsidiary_name}</div>
                {line.subsidiary_code && <code className="text-info small">{line.subsidiary_code}</code>}
              </div>
            ) : (
              <span className="text-muted small">—</span>
            )
          }
          const data = lineFormData(line)
          return (
            <SubsidiaryDropdown
              compId={compId || entry?.company}
              value={data?.subsidiary_entity || ''}
              onChange={(event) => updateLineFormData(line, 'subsidiary_entity', event.target.value || '')}
              initialLabel={line.__isNew ? '' : line.subsidiary_name}
            />
          )
        },
      },
      {
        key: 'description',
        label: 'Description',
        whiteSpace: 'normal',
        render: (_, line) => {
          if (!isEditingLine(line)) {
            return <span className="text-muted small">{line.description || '—'}</span>
          }
          const data = lineFormData(line)
          return (
            <Form.Control
              size="sm"
              value={data?.description || ''}
              onChange={(event) => updateLineFormData(line, 'description', event.target.value)}
              onKeyDown={(event) => handleLineKeyDown(event, line)}
              placeholder="Description"
            />
          )
        },
      },
      ...['debit', 'credit'].map((field) => ({
        key: field,
        label: field === 'debit' ? 'Debit' : 'Credit',
        align: 'end',
        width: 120,
        render: (_, line) => {
          if (!isEditingLine(line)) {
            return <span className={`${field === 'debit' ? 'text-success' : 'text-danger'} fw-medium`}>{fmt(line[field])}</span>
          }
          const data = lineFormData(line)
          return (
            <Form.Control
              size="sm"
              type="number"
              min="0"
              step="0.01"
              value={data?.[field] || '0'}
              onChange={(event) => updateLineFormData(line, field, event.target.value || '0')}
              onKeyDown={(event) => handleLineKeyDown(event, line)}
              onWheel={(event) => event.currentTarget.blur()}
              className="text-end"
            />
          )
        },
      })),
    ],
    [compId, editingData, editingLineId, entry?.coa_entity_id, entry?.company, newLine],
  )

  const lineActions = useMemo(() => {
    if (!canShowLineActions) return []
    return [
      {
        key: 'edit',
        visible: canRenderEditLines,
        visibleWhen: (line) => !line.__isNew && editingLineId !== line.id,
        disabled: !isDraft || editingLineId !== null,
        onClick: startEdit,
      },
      {
        key: 'delete',
        visible: canRenderDeleteLines,
        visibleWhen: (line) => !line.__isNew && editingLineId !== line.id,
        disabled: !isDraft || editingLineId !== null,
        loading: (line) => lineOp.deleting === line.id,
        onClick: (line) => {
          setLineToDelete(line)
        },
      },
      {
        key: 'save',
        label: 'Save Changes',
        title: 'Save Changes',
        icon: 'solar:check-circle-broken',
        variant: 'soft-primary',
        visibleWhen: (line) => !line.__isNew && editingLineId === line.id,
        disabled: (line) => {
          const data = lineFormData(line)
          return !data?.account || !data?.cost_center
        },
        loading: (line) => lineOp.saving === line.id,
        onClick: handleSaveLine,
      },
      {
        key: 'cancel',
        label: 'Cancel',
        title: 'Cancel Editing',
        icon: 'solar:close-circle-broken',
        variant: 'soft-secondary',
        visibleWhen: (line) => !line.__isNew && editingLineId === line.id,
        onClick: cancelEdit,
      },
      {
        key: 'add',
        label: 'Add Line',
        title: 'Add Line',
        icon: 'material-symbols:add-2',
        variant: 'soft-success',
        visibleWhen: (line) => line.__isNew,
        disabled: !newLine.account || !newLine.cost_center,
        loading: loading.adding,
        onClick: handleAddLine,
      },
    ]
  }, [
    canRenderDeleteLines,
    canRenderEditLines,
    canShowLineActions,
    editingData,
    editingLineId,
    isDraft,
    lineOp.deleting,
    lineOp.saving,
    loading.adding,
    newLine,
  ])

  const lineFooterCells = useMemo(
    () => [
      {
        content: <span className="fw-bold text-muted">Totals</span>,
        colSpan: 5,
        align: 'end',
        className: 'bg-light-subtle',
      },
      {
        content: <span className="fw-bold text-success">{fmt(totals.debit)}</span>,
        align: 'end',
        className: 'bg-light-subtle',
      },
      {
        content: <span className="fw-bold text-danger">{fmt(totals.credit)}</span>,
        align: 'end',
        className: 'bg-light-subtle',
      },
      ...(canShowLineActions
        ? [
            {
              content: null,
              className: 'bg-light-subtle',
            },
          ]
        : []),
    ],
    [canShowLineActions, totals.credit, totals.debit],
  )

  const isDeleteModal = !!lineToDelete

  // ── Guards ─────────────────────────────────────────────────────────────

  if (loading.entry || loading.utils) return <LoadingComponent subName="Accounting" title="Voucher Details" message="Loading entry details…" />
  if (!entry) return null

  const docNo = entry.doc_no || 'DRAFT'
  const entryFormId = `voucher-entry-form-${entry.id}`
  const handleSubmitEntryEdit = () => {
    document.getElementById(entryFormId)?.requestSubmit()
  }

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <>
      <DetailsPageHeader
        record={{
          ...entry,
          can_submit: isDraft && isBalanced && (entry.can_submit ?? true),
          can_resubmit: (resubmitable || isRejected) && isBalanced,
          can_reverse: isPosted && can.reverse,
        }}
        can={can}
        api={voucherApi}
        modelName="Voucher"
        title={docNo}
        subTitle={entry.journal_name ? `${entry.journal_name}${entry.journal_code ? ` (${entry.journal_code})` : ''}` : ''}
        onBack={onBack}
        fallbackUrl="/accounting/voucher-management"
        isEditing={editingEntry}
        setIsEditing={setEditingEntry}
        canUpdate={can.update && isDraft}
        submitting={savingEntry}
        onSubmitEdit={handleSubmitEntryEdit}
        onCancelEdit={() => setEditingEntry(false)}
        onDeleteSuccess={onBack}
        enableWorkflow
        onWorkflowSuccess={loadEntry}
        exportPdfInNewTab
      />
      <Row className="g-3">
        {/* ── Voucher Information ──────────────────────────────── */}
        <Col xs={12}>
          <EntryInfoSection
            entry={entry}
            isEditing={editingEntry}
            setIsEditing={setEditingEntry}
            onSubmittingChange={setSavingEntry}
            formId={entryFormId}
            onSaved={loadEntry}
            showAlert={showAlert}
          />
        </Col>

        {/* ── Voucher Lines ──────────────────────────────────── */}
        <Col xs={12}>
          <SmartTableSection
            data={lineTableData}
            columns={lineColumns}
            actions={lineActions}
            can={{
              update: canRenderEditLines,
              delete: canRenderDeleteLines,
            }}
            company={compId || entry.company || 'voucher'}
            label="Voucher Lines"
            titleIcon="solar:list-broken"
            recordCount={entry.lines?.length ?? 0}
            searchPlaceholder="Account, cost center, party, description…"
            searchText={lineSearch}
            onSearchChange={setLineSearch}
            showSerial
            bordered
            rowClassName={(line) => (line.__isNew ? 'table-light' : editingLineId === line.id ? 'table-warning' : '')}
            emptyText="No voucher lines found."
            footerCells={lineFooterCells}
            searchActions={
              can.bulkUpload && isDraft ? (
                <Button variant="soft-primary" size="sm" onClick={() => setShowBulkModal(true)} icon="solar:upload-broken">
                  Bulk Upload
                </Button>
              ) : null
            }
          />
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
            uiPermissions={{
              ...can,
              canAuditView: can.auditView,
              canResubmit: resubmitable,
            }}
            onActionSuccess={loadEntry}
          />
        </Col>
      </Row>

      {/* ── Delete line confirm modal ──────────────────────────────── */}
      {isDeleteModal && lineToDelete && (
        <ActionConfirmModal
          show
          onHide={() => {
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
      <AppModal
        show={showBulkModal}
        onHide={() => {
          setShowBulkModal(false)
          setBulkFile(null)
        }}
        title="Bulk Upload Voucher Lines"
        onSubmit={handleBulkUpload}
        submitLabel="Upload & Import"
        cancelLabel="Cancel"
        submitting={loading.bulkUpload}
        submitDisabled={!bulkFile || loading.bulkUpload}
        submitIcon="solar:cloud-upload-broken"
        cancelIcon="solar:close-circle-broken"
        size="md"
      >
        {/* Step 1 Card */}
        <div className="d-flex align-items-start gap-3 p-3 mb-3 border border-light-subtle rounded-3 bg-light-subtle">
          <div className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center fw-bold fs-14" style={{ width: '36px', height: '36px', flexShrink: 0 }}>
            1
          </div>
          <div className="flex-grow-1">
            <h6 className="fw-semibold text-dark mb-1">Step 1: Download Template</h6>
            <p className="text-muted fs-13 mb-3">
              Download the Excel template for this voucher, fill in the debit and credit lines, and then upload it here.
            </p>
            <Button
              type="button"
              variant="soft-primary"
              className="d-inline-flex align-items-center gap-2"
              onClick={handleDownloadTemplate}
              disabled={loading.downloadTemplate}
              loading={loading.downloadTemplate}
            >
              <IconifyIcon icon="solar:download-minimalistic-broken" className="fs-18" />
              Download Excel Template
            </Button>
          </div>
        </div>

        {/* Step 2 Card */}
        <div className="d-flex align-items-start gap-3 p-3 border border-light-subtle rounded-3 bg-light-subtle">
          <div className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center fw-bold fs-14" style={{ width: '36px', height: '36px', flexShrink: 0 }}>
            2
          </div>
          <div className="flex-grow-1">
            <h6 className="fw-semibold text-dark mb-1">Step 2: Upload Filled Template</h6>
            <p className="text-muted fs-13 mb-3">
              Choose the filled Excel file from your computer.
            </p>
            <div
              className={`border border-2 border-dashed rounded-3 p-4 text-center cursor-pointer transition-all ${
                bulkFile ? 'border-success bg-success bg-opacity-10' : 'border-light-subtle hover-bg-light'
              }`}
              onClick={() => document.getElementById('bulk-file-input')?.click()}
              style={{ transition: 'all 0.2s ease-in-out' }}
            >
              <IconifyIcon
                icon={bulkFile ? "solar:file-check-broken" : "solar:upload-minimalistic-broken"}
                className={`fs-40 mb-2 ${bulkFile ? 'text-success' : 'text-muted'}`}
              />
              <div className="fs-14 fw-medium text-dark mb-1">
                {bulkFile ? bulkFile.name : "Click to select or drag & drop file"}
              </div>
              <div className="fs-12 text-muted">Supports .xlsx, .xls</div>
              <input
                id="bulk-file-input"
                type="file"
                className="d-none"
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
                  const allowedTypes = ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel']
                  const fileExt = file.name.split('.').pop().toLowerCase()
                  if (!allowedTypes.includes(file.type) && fileExt !== 'xlsx' && fileExt !== 'xls') {
                    showAlert('Please select a valid Excel file (.xlsx or .xls)', 'danger')
                    e.target.value = ''
                    setBulkFile(null)
                    return
                  }
                  setBulkFile(file)
                }}
                disabled={loading.bulkUpload}
              />
            </div>
          </div>
        </div>
      </AppModal>
    </>
  )
}

export default JournalDetailsTab
