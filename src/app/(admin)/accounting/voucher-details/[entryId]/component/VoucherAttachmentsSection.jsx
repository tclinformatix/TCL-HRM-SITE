'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge, Col, Form, ProgressBar, Spinner } from 'react-bootstrap';
import {
  ActionConfirmModal,
  AppButton,
  AppModal,
  DetailsCard,
  IconifyIcon,
} from '@/core';
import { voucherAttachmentApi } from '../../../voucher-management/utils/voucherAttachmentApi';

// Defaults until the server answers with its own limits.
const DEFAULT_LIMITS = {
  max_attachments: 5,
  max_file_size: 10 * 1024 * 1024,
  allowed_extensions: ['.csv', '.doc', '.docx', '.jpeg', '.jpg', '.pdf', '.png', '.txt', '.webp', '.xls', '.xlsx'],
}
const CLOSED_STATUSES = ['REVERSED', 'ARCHIVED']

const KIND_ICON = {
  pdf: ['solar:document-text-bold-duotone', 'text-danger'],
  image: ['solar:gallery-bold-duotone', 'text-info'],
  spreadsheet: ['solar:chart-square-bold-duotone', 'text-success'],
  document: ['solar:document-bold-duotone', 'text-primary'],
  text: ['solar:notes-bold-duotone', 'text-secondary'],
}
const STATUS_BADGE = { PENDING: 'warning', APPROVED: 'success', REJECTED: 'danger' }

const humanSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
const extOf = (name) => (name.match(/\.[^.]+$/)?.[0] || '').toLowerCase()
const when = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '')

/**
 * Supporting documents for a voucher: up to five files, checked for type and size before they
 * leave the browser (the server checks the bytes again), reviewed maker-checker style, and
 * downloadable or previewable by anyone who can view the voucher.
 */
const VoucherAttachmentsSection = ({ entryId, voucherStatus, can = {}, showAlert }) => {
  const [staged, setStaged] = useState([]) // [{ file, error }]
  const [description, setDescription] = useState('')
  const [progress, setProgress] = useState(null)
  const [dragOver, setDragOver] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [preview, setPreview] = useState(null) // { url, kind, name }
  const [confirm, setConfirm] = useState(null) // { kind: 'approve'|'reject'|'delete', item }
  const [note, setNote] = useState('')
  const inputRef = useRef(null)

  const {
    data: attachmentsData,
    isLoading: loading,
    error: queryError,
    refetch: refetchAttachments,
  } = useQuery({
    queryKey: ['voucher-attachments', entryId],
    queryFn: () => voucherAttachmentApi.list(entryId),
    enabled: Boolean(entryId),
  })

  useEffect(() => {
    if (queryError) {
      showAlert?.(`Could not load attachments: ${queryError.message}`, 'danger')
    }
  }, [queryError, showAlert])

  const items = useMemo(() => attachmentsData?.results || [], [attachmentsData])
  const limits = useMemo(() => ({
    max_attachments: attachmentsData?.max_attachments ?? DEFAULT_LIMITS.max_attachments,
    max_file_size: attachmentsData?.max_file_size ?? DEFAULT_LIMITS.max_file_size,
    allowed_extensions: attachmentsData?.allowed_extensions ?? DEFAULT_LIMITS.allowed_extensions,
  }), [attachmentsData])

  const closed = CLOSED_STATUSES.includes(voucherStatus)
  const canUpload = (can.create || can.update) && !closed
  const room = limits.max_attachments - items.length

  useEffect(() => () => { if (preview?.url) URL.revokeObjectURL(preview.url) }, [preview])

  // ── staging with the same rules the server applies ─────────────────────
  const checkFile = useCallback((file, alreadyStaged) => {
    if (!limits.allowed_extensions.includes(extOf(file.name))) return 'File type not allowed'
    if (file.size === 0) return 'File is empty'
    if (file.size > limits.max_file_size) return `Over ${humanSize(limits.max_file_size)}`
    if (items.some((i) => i.original_name === file.name && i.size === file.size)) return 'Already attached'
    if (alreadyStaged.some((s) => s.file.name === file.name && s.file.size === file.size)) return 'Selected twice'
    return null
  }, [limits, items])

  const addFiles = (fileList) => {
    const incoming = Array.from(fileList || [])
    if (!incoming.length) return
    setStaged((prev) => {
      const next = [...prev]
      incoming.forEach((file) => next.push({ file, error: checkFile(file, next) }))
      return next
    })
    if (inputRef.current) inputRef.current.value = ''
  }

  const validStaged = staged.filter((s) => !s.error)
  const overLimit = validStaged.length > room
  const hasStagedErrors = staged.some((s) => s.error)

  const upload = async () => {
    if (!validStaged.length || overLimit || hasStagedErrors) return
    setProgress(0)
    try {
      await voucherAttachmentApi.upload(entryId, validStaged.map((s) => s.file), {
        description: description.trim(), onProgress: setProgress,
      })
      showAlert?.(`${validStaged.length} file${validStaged.length === 1 ? '' : 's'} attached — awaiting review.`, 'success')
      setStaged([])
      setDescription('')
      await refetchAttachments()
    } catch (e) {
      showAlert?.(e.message, 'danger')
    } finally {
      setProgress(null)
    }
  }

  // ── per-attachment actions ──────────────────────────────────────────────
  const withBusy = async (id, fn) => {
    setBusyId(id)
    try { await fn() } catch (e) { showAlert?.(e.message, 'danger') } finally { setBusyId(null) }
  }

  const openPreview = (item) => withBusy(item.id, async () => {
    const { blob } = await voucherAttachmentApi.fetchFile(item.id, { inline: true })
    setPreview({ url: URL.createObjectURL(blob), kind: item.file_kind, name: item.original_name })
  })

  const download = (item) => withBusy(item.id, () => voucherAttachmentApi.download(item))

  const downloadAll = async () => {
    for (const item of items) {
      // One at a time: browsers drop bursts of simultaneous downloads.
      await withBusy(item.id, () => voucherAttachmentApi.download(item))
    }
  }

  const runConfirm = async () => {
    const { kind, item } = confirm
    if (kind === 'reject' && !note.trim()) {
      showAlert?.('Say why the attachment is rejected.', 'warning')
      return
    }
    await withBusy(item.id, async () => {
      if (kind === 'approve') await voucherAttachmentApi.approve(item.id, note.trim())
      if (kind === 'reject') await voucherAttachmentApi.reject(item.id, note.trim())
      if (kind === 'delete') await voucherAttachmentApi.remove(item.id)
      showAlert?.(`"${item.original_name}" ${kind === 'delete' ? 'deleted' : `${kind}d`}.`, 'success')
      setConfirm(null)
      setNote('')
      await refetchAttachments()
    })
  }

  const counts = useMemo(() => items.reduce((acc, i) => ({ ...acc, [i.status]: (acc[i.status] || 0) + 1 }), {}), [items])

  const trailing = (
    <div className="d-flex align-items-center gap-2 flex-wrap">
      <Badge bg={room <= 0 ? 'danger' : 'light'} text={room <= 0 ? undefined : 'dark'} className="border">
        {items.length} / {limits.max_attachments}
      </Badge>
      {!!counts.APPROVED && <Badge bg="success-subtle" text="success">{counts.APPROVED} approved</Badge>}
      {!!counts.PENDING && <Badge bg="warning-subtle" text="warning">{counts.PENDING} pending</Badge>}
      {!!counts.REJECTED && <Badge bg="danger-subtle" text="danger">{counts.REJECTED} rejected</Badge>}
      {items.length > 1 && (
        <AppButton variant="soft-secondary" size="sm" icon="solar:download-minimalistic-broken" onClick={downloadAll} disabled={!!busyId}>
          Download all
        </AppButton>
      )}
    </div>
  )

  return (
    <DetailsCard title="Supporting Documents" titleTrailing={trailing}>
      {/* ── Drop zone ─────────────────────────────────────────── */}
      {canUpload && room > 0 && (
        <Col xs={12}>
          <div
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files) }}
            className={`rounded border border-2 border-dashed p-3 text-center ${dragOver ? 'border-primary bg-primary-subtle' : 'bg-light-subtle'}`}
            style={{ cursor: 'pointer', transition: 'background-color .15s' }}
          >
            <IconifyIcon icon="solar:cloud-upload-broken" className={`fs-32 d-block mx-auto mb-1 ${dragOver ? 'text-primary' : 'text-muted'}`} />
            <div className="fw-semibold text-dark fs-13">Drop bills, bank advices or receipts here, or click to browse</div>
            <div className="text-muted fs-12">
              {limits.allowed_extensions.map((e) => e.slice(1).toUpperCase()).join(', ')} · up to {humanSize(limits.max_file_size)} each ·
              {' '}{room} more allowed
            </div>
            <input
              ref={inputRef}
              type="file"
              multiple
              hidden
              accept={limits.allowed_extensions.join(',')}
              onChange={(e) => addFiles(e.target.files)}
            />
          </div>
        </Col>
      )}
      {canUpload && room <= 0 && (
        <Col xs={12}>
          <div className="small text-muted d-flex align-items-center gap-1">
            <IconifyIcon icon="solar:info-circle-broken" />
            This voucher has the maximum of {limits.max_attachments} attachments. Delete a pending or rejected one to add another.
          </div>
        </Col>
      )}
      {closed && (
        <Col xs={12}>
          <div className="small text-muted d-flex align-items-center gap-1">
            <IconifyIcon icon="solar:lock-keyhole-minimalistic-broken" />
            This voucher is {voucherStatus?.toLowerCase()}; its attachments are read-only.
          </div>
        </Col>
      )}

      {/* ── Staged files ──────────────────────────────────────── */}
      {staged.length > 0 && (
        <Col xs={12}>
          <div className="border rounded p-2">
            {staged.map(({ file, error }, idx) => (
              <div key={`${file.name}-${idx}`} className="d-flex align-items-center gap-2 py-1 border-bottom fs-13">
                <IconifyIcon icon={error ? 'solar:danger-triangle-broken' : 'solar:file-check-broken'} className={error ? 'text-danger' : 'text-success'} />
                <span className="text-truncate flex-grow-1" title={file.name}>{file.name}</span>
                <span className="text-muted fs-12">{humanSize(file.size)}</span>
                {error && <Badge bg="danger-subtle" text="danger">{error}</Badge>}
                <button type="button" className="btn btn-link btn-sm p-0 text-muted" onClick={() => setStaged((p) => p.filter((_, i) => i !== idx))} disabled={progress !== null} aria-label={`Remove ${file.name}`}>
                  <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
                </button>
              </div>
            ))}
            <div className="d-flex flex-wrap align-items-center gap-2 mt-2">
              <Form.Control
                size="sm"
                placeholder="Note for the reviewer (optional)"
                value={description}
                maxLength={255}
                onChange={(e) => setDescription(e.target.value)}
                style={{ maxWidth: 360 }}
                disabled={progress !== null}
              />
              <div className="ms-auto d-flex align-items-center gap-2">
                {overLimit && <span className="text-danger fs-12">Only {room} more can be attached.</span>}
                {hasStagedErrors && <span className="text-danger fs-12">Remove the files marked in red.</span>}
                <AppButton variant="light" size="sm" onClick={() => setStaged([])} disabled={progress !== null}>Clear</AppButton>
                <AppButton
                  variant="primary"
                  size="sm"
                  icon="solar:upload-broken"
                  onClick={upload}
                  disabled={progress !== null || !validStaged.length || overLimit || hasStagedErrors}
                >
                  Upload {validStaged.length || ''}
                </AppButton>
              </div>
            </div>
            {progress !== null && <ProgressBar now={progress} label={`${progress}%`} className="mt-2" style={{ height: 14 }} animated />}
          </div>
        </Col>
      )}

      {/* ── Attached files ────────────────────────────────────── */}
      <Col xs={12}>
        {loading ? (
          <div className="text-center py-3"><Spinner size="sm" /></div>
        ) : items.length === 0 ? (
          <div className="text-center text-muted py-3 fs-13">No supporting documents attached.</div>
        ) : (
          <div className="d-flex flex-column gap-2">
            {items.map((item) => {
              const [icon, color] = KIND_ICON[item.file_kind] || KIND_ICON.document
              const pending = item.status === 'PENDING'
              const canReview = pending && !item.is_mine
              const busy = busyId === item.id
              return (
                <div key={item.id} className="border rounded p-2 d-flex align-items-start gap-2 flex-wrap">
                  <IconifyIcon icon={icon} className={`fs-28 ${color} flex-shrink-0`} />
                  <div className="flex-grow-1" style={{ minWidth: 200 }}>
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      <span className="fw-semibold text-dark text-break">{item.original_name}</span>
                      <Badge bg={STATUS_BADGE[item.status] || 'secondary'} text={item.status === 'PENDING' ? 'dark' : undefined}>
                        {item.status_display}
                      </Badge>
                    </div>
                    <div className="text-muted fs-12">
                      {humanSize(item.size)} · uploaded by {item.uploaded_by_name || '—'} · {when(item.uploaded_at)}
                    </div>
                    {item.description && <div className="fs-12 text-dark">“{item.description}”</div>}
                    {item.reviewed_at && (
                      <div className={`fs-12 ${item.status === 'REJECTED' ? 'text-danger' : 'text-success'}`}>
                        {item.status === 'REJECTED' ? 'Rejected' : 'Approved'} by {item.reviewed_by_name || '—'} · {when(item.reviewed_at)}
                        {item.review_note && <> — {item.review_note}</>}
                      </div>
                    )}
                    {pending && item.is_mine && can.approve && (
                      <div className="fs-12 text-muted">Someone other than you must review your upload.</div>
                    )}
                  </div>
                  <div className="d-flex align-items-center gap-1 flex-wrap">
                    {busy && <Spinner size="sm" className="me-1" />}
                    {['pdf', 'image'].includes(item.file_kind) && (
                      <AppButton variant="soft-info" size="sm" icon="solar:eye-broken" onClick={() => openPreview(item)} disabled={busy} title="Preview">
                        Preview
                      </AppButton>
                    )}
                    <AppButton variant="soft-secondary" size="sm" icon="solar:download-minimalistic-broken" onClick={() => download(item)} disabled={busy} title="Download">
                      Download
                    </AppButton>
                    {canReview && can.approve && (
                      <AppButton variant="soft-success" size="sm" icon="solar:check-circle-broken" onClick={() => { setNote(''); setConfirm({ kind: 'approve', item }) }} disabled={busy}>
                        Approve
                      </AppButton>
                    )}
                    {canReview && can.reject && (
                      <AppButton variant="soft-danger" size="sm" icon="solar:close-circle-broken" onClick={() => { setNote(''); setConfirm({ kind: 'reject', item }) }} disabled={busy}>
                        Reject
                      </AppButton>
                    )}
                    {item.status !== 'APPROVED' && !closed && (can.update || can.delete) && (
                      <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-minimalistic-broken" onClick={() => setConfirm({ kind: 'delete', item })} disabled={busy} title="Delete" />
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Col>

      {/* ── Approve / reject / delete confirmation ─────────────── */}
      {confirm && (
        <ActionConfirmModal
          show
          onHide={() => { setConfirm(null); setNote('') }}
          icon={{ approve: 'solar:check-circle-broken', reject: 'solar:close-circle-broken', delete: 'solar:trash-bin-minimalistic-broken' }[confirm.kind]}
          actionName={{ approve: 'Approve', reject: 'Reject', delete: 'Delete' }[confirm.kind]}
          variant={confirm.kind === 'approve' ? 'success' : 'danger'}
          message={{
            approve: `Approve "${confirm.item.original_name}" as evidence for this voucher? Approved documents cannot be deleted.`,
            reject: `Reject "${confirm.item.original_name}"? The uploader can delete it and attach the right document.`,
            delete: `Delete "${confirm.item.original_name}"?`,
          }[confirm.kind]}
          irreversible={confirm.kind !== 'reject'}
          submitting={busyId === confirm.item.id}
          onConfirm={runConfirm}
        >
          {confirm.kind !== 'delete' && (
            <Form.Group className="mt-3 text-start">
              <Form.Label className="fs-13 fw-semibold">
                {confirm.kind === 'reject' ? <>Reason <span className="text-danger">*</span></> : 'Note (optional)'}
              </Form.Label>
              <Form.Control as="textarea" rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
            </Form.Group>
          )}
        </ActionConfirmModal>
      )}

      {/* ── Preview ───────────────────────────────────────────── */}
      <AppModal
        show={!!preview}
        onHide={() => setPreview(null)}
        title={preview?.name || 'Document Preview'}
        size="xl"
        showSubmit={false}
        cancelLabel="Close"
        bodyClassName="p-0 bg-light text-center"
        bodyStyle={{ height: '78vh' }}
      >
        {preview?.kind === 'image' && (
          // A local blob: URL of an authenticated download — next/image cannot optimise it.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview.url}
            alt={preview.name}
            style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
          />
        )}
        {preview?.kind === 'pdf' && (
          <iframe
            src={preview.url}
            title={preview.name}
            style={{ width: '100%', height: '100%', border: 0 }}
          />
        )}
      </AppModal>
    </DetailsCard>
  )
}

export default VoucherAttachmentsSection
