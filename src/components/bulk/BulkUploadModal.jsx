'use client'

/**
 * The whole bulk upload flow, in one modal.
 *
 * Stages come from the job's status via `useBulkUploadJob`, so the UI cannot get
 * out of step with the server:
 *
 *   choose   pick a spec + format, download the template
 *   working  file is being read / rows checked / rows imported (polling)
 *   review   the two-phase pause: counts, failed rows, "Import N valid rows"
 *   done     what landed, plus the error report for what did not
 *
 * The review stage is the point of the whole design: nothing has been written yet,
 * so the user sees every problem in their file before deciding whether to import the
 * good rows or go fix it and start again.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Form, Modal, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useBulkUploadJob, { STAGE } from '@/hooks/useBulkUploadJob'
import { showToast } from '@/utils/toast'
import { BULK_FORMATS } from './bulkUploadApi'
import BulkJobStatusTimeline from './BulkJobStatusTimeline'
import BulkRowErrorsTable from './BulkRowErrorsTable'
import BulkUploadDropzone from './BulkUploadDropzone'

const FORMAT_META = {
  xlsx: {
    icon: 'solar:file-text-broken',
    blurb: 'Dropdowns and validation built in. The easiest option.',
  },
  csv: {
    icon: 'solar:document-text-broken',
    blurb: 'Downloads as a .zip: the data file plus reference lists.',
  },
  json: {
    icon: 'solar:code-square-broken',
    blurb: 'For scripted imports. Reference lists are embedded.',
  },
}

const CountTile = ({ label, value, tone = 'secondary' }) => (
  <div className={`border rounded-3 px-3 py-2 text-center bg-${tone} bg-opacity-10 flex-grow-1`}>
    <div className={`fs-18 fw-bold text-${tone}`}>{value ?? 0}</div>
    <div className="fs-12 text-muted">{label}</div>
  </div>
)

const BulkUploadModal = ({
  show,
  onHide,
  api,
  company,
  can = {},
  title = 'Bulk Upload',
  onCompleted,
  /** Extra query params passed to the template download (spec-specific context). */
  templateParams,
  /** Optional node rendered above the format cards — e.g. Budget Items' update/revision picker. */
  settings,
  /**
   * Optional. When given, the review stage offers "Fix these rows" for a job with
   * rejected rows: the caller receives the job and usually opens the job history
   * on it, where the fix form lives. Omitted — as in every module that has not
   * opted in — the review stage behaves exactly as before.
   */
  onFixRows,
}) => {
  const [specs, setSpecs] = useState([])
  const [specKey, setSpecKey] = useState('')
  const [format, setFormat] = useState('xlsx')
  const [file, setFile] = useState(null)
  const [strict, setStrict] = useState(false)
  const [loadingOptions, setLoadingOptions] = useState(false)
  const [optionsError, setOptionsError] = useState('')
  const [downloading, setDownloading] = useState(false)

  const { job, stage, busy, busyAction, error, setError, start, commit, cancel, reset } =
    useBulkUploadJob(api, { companyId: company, onCompleted })

  const activeSpec = useMemo(
    () => specs.find((entry) => entry.key === specKey) || specs[0] || null,
    [specs, specKey],
  )

  const getFormatAllowed = useCallback((fmtKey) => {
    // If backend provided formats array, check it
    const entry = activeSpec?.formats?.find((item) => item.value === fmtKey)
    if (entry) return entry

    // Fallback: check UI permissions object (supporting camelCase, snake_case, kebab-case, and umbrella bulk-upload)
    const camelKey = fmtKey === 'xlsx' ? 'bulkUploadExcel' : fmtKey === 'csv' ? 'bulkUploadCsv' : 'bulkUploadJson';
    const snakeKey = fmtKey === 'xlsx' ? 'bulk_upload_excel' : fmtKey === 'csv' ? 'bulk_upload_csv' : 'bulk_upload_json';
    const kebabKey = fmtKey === 'xlsx' ? 'bulk-upload-excel' : fmtKey === 'csv' ? 'bulk-upload-csv' : 'bulk-upload-json';
    const permVal =
      can?.[camelKey] ??
      can?.[snakeKey] ??
      can?.[kebabKey] ??
      can?.bulkUpload ??
      can?.['bulk-upload'] ??
      can?.bulk_upload;
    if (permVal !== undefined) {
      return {
        allowed: Boolean(permVal),
        reason: permVal ? '' : 'You do not have permission for this format',
      };
    }

    return { allowed: true, reason: '' }
  }, [activeSpec, can])

  const formatState = useMemo(() => {
    return getFormatAllowed(format)
  }, [getFormatAllowed, format])

  // Not one permission among the three. Worth detecting as its own case: three
  // identically greyed cards under a green button that cannot be pressed reads as a
  // broken screen, not as "you are not allowed to do this".
  const permissionBlock = useMemo(() => {
    const formats = activeSpec?.formats
    if (formats?.length) {
      if (formats.some((entry) => entry.allowed)) return null
      return formats.map((entry) => entry.action).filter(Boolean)
    }

    // Check with can across formats
    if (
      can &&
      (can.bulkUploadExcel ||
        can.bulkUploadCsv ||
        can.bulkUploadJson ||
        can.bulk_upload_excel ||
        can.bulk_upload_csv ||
        can.bulk_upload_json ||
        can['bulk-upload-excel'] ||
        can['bulk-upload-csv'] ||
        can['bulk-upload-json'] ||
        can.bulkUpload ||
        can.bulk_upload)
    ) {
      return null
    }
    return ['bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json']
  }, [activeSpec, can])

  // ── Load the feature's specs + per-format permissions ─────────────────────
  useEffect(() => {
    if (!show || !company) return
    let cancelled = false
    setLoadingOptions(true)
    setOptionsError('')
    api.options(company)
      .then((response) => {
        if (cancelled) return
        const list = response?.data || []
        setSpecs(list)
        setSpecKey((current) => current || list[0]?.key || '')
        // Land on a format the user can actually use.
        const first = list[0]
        const allowed = first?.formats?.find((entry) => entry.allowed)
        if (allowed) setFormat(allowed.value)
      })
      .catch((err) => {
        if (!cancelled) {
          const msg = err.message || 'Could not load the upload options.'
          setOptionsError(msg)
          showToast(msg, 'danger')
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingOptions(false)
      })
    return () => { cancelled = true }
  }, [show, company, api])

  // Toast on job error
  useEffect(() => {
    if (error) {
      showToast(error, 'danger')
    }
  }, [error])

  // Fully reset when the modal closes, so reopening never shows a stale job.
  useEffect(() => {
    if (show) return
    reset()
    setFile(null)
    setStrict(false)
    setOptionsError('')
  }, [show, reset])

  const handleDownload = useCallback(async () => {
    setDownloading(true)
    try {
      const name = await api.downloadTemplate(format, company, {
        spec: activeSpec?.key,
        ...(templateParams || {}),
      })
      showToast(`Template downloaded: ${name}`, 'success')
    } catch (err) {
      showToast(err.message || 'Could not download the template.', 'danger')
    } finally {
      setDownloading(false)
    }
  }, [api, format, company, activeSpec?.key, templateParams])

  const handleUpload = useCallback(async () => {
    if (!file) return
    try {
      await start(format, { file, spec: activeSpec?.key, params: templateParams })
    } catch {
      /* the hook surfaces the message in `error` */
    }
  }, [file, format, activeSpec?.key, start, templateParams])

  const handleCommit = useCallback(async () => {
    try {
      await commit({ skipInvalid: !strict })
    } catch {
      /* surfaced via `error` */
    }
  }, [commit, strict])

  const handleStartOver = useCallback(() => {
    reset()
    setFile(null)
    setStrict(false)
  }, [reset])

  const documentLabel = activeSpec?.is_document_shaped ? 'Document' : ''

  // Section key → sheet title, so the errors table can show which sheet a row came
  // from. Only sectioned specs (the master template) carry `sections`.
  const sectionLabels = useMemo(() => {
    if (!activeSpec?.sections?.length) return null
    return activeSpec.sections.reduce((acc, section) => {
      acc[section.key] = section.title
      return acc
    }, {})
  }, [activeSpec])

  // ── Footer buttons per stage ──────────────────────────────────────────────
  const footer = (() => {
    if (stage === STAGE.CHOOSE) {
      return (
        <>
          <AppButton variant="secondary" onClick={onHide}>Close</AppButton>
          <AppButton
            variant="primary"
            icon="solar:upload-minimalistic-broken"
            onClick={handleUpload}
            loading={busy}
            disabled={!file || !formatState.allowed}
          >
            Upload &amp; Check
          </AppButton>
        </>
      )
    }
    if (stage === STAGE.WORKING) {
      return (
        <AppButton variant="secondary" onClick={onHide}>
          Run in background
        </AppButton>
      )
    }
    if (stage === STAGE.REVIEW) {
      return (
        <>
          <AppButton
            variant="danger"
            onClick={cancel}
            loading={busyAction === 'cancel'}
            disabled={busyAction === 'commit'}
          >
            Discard
          </AppButton>
          {onFixRows && job?.invalid_rows > 0 && (
            <AppButton
              variant="outline-secondary"
              icon="solar:pen-new-square-broken"
              onClick={() => onFixRows(job)}
              disabled={busy}
            >
              {`Fix ${job.invalid_rows} rejected row${job.invalid_rows === 1 ? '' : 's'}`}
            </AppButton>
          )}
          <AppButton
            variant="success"
            icon="solar:check-read-broken"
            onClick={handleCommit}
            loading={busyAction === 'commit'}
            disabled={busyAction === 'cancel' || !job?.valid_rows || (strict && job?.invalid_rows > 0)}
          >
            {strict
              ? `Import all ${job?.total_rows ?? 0} rows`
              : `Import ${job?.valid_rows ?? 0} valid row${job?.valid_rows === 1 ? '' : 's'}`}
          </AppButton>
        </>
      )
    }
    return (
      <>
        <AppButton variant="secondary" icon="solar:restart-broken" onClick={handleStartOver}>
          Upload another
        </AppButton>
        <AppButton variant="primary" onClick={onHide}>Done</AppButton>
      </>
    )
  })()

  return (
    <Modal show={show} onHide={onHide} size="xl" centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {title}
          {activeSpec ? <span className="text-muted fw-normal"> · {activeSpec.label}</span> : null}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        {/* ── Choose: spec, format, template, file ───────────────────────── */}
        {stage === STAGE.CHOOSE ? (
          loadingOptions ? (
            <div className="text-center py-4">
              <Spinner animation="border" size="sm" />
              <span className="ms-2 fs-13">Loading options…</span>
            </div>
          ) : (
            <>
              {specs.length > 1 ? (
                <div className="mb-3">
                  <Form.Label className="fs-13 fw-semibold">What are you uploading?</Form.Label>
                  <Form.Select
                    size="sm"
                    value={specKey}
                    onChange={(event) => setSpecKey(event.target.value)}
                  >
                    {specs.map((entry) => (
                      <option key={entry.key} value={entry.key}>{entry.label}</option>
                    ))}
                  </Form.Select>
                  {activeSpec?.description ? (
                    <div className="text-muted fs-12 mt-1">{activeSpec.description}</div>
                  ) : null}
                </div>
              ) : null}

              {settings ? <div className="mb-3">{settings}</div> : null}

              {permissionBlock ? (
                <Alert variant="warning" className="fs-13 mb-0">
                  <div className="d-flex gap-2">
                    <IconifyIcon icon="solar:lock-keyhole-broken" className="fs-20 flex-shrink-0" />
                    <div>
                      <div className="fw-semibold">Bulk upload is not enabled for your role</div>
                      <div className="fs-12 mt-1">
                        Uploading {activeSpec?.label || 'these records'} needs one of these
                        permissions on this module:{' '}
                        <span className="fw-semibold">{permissionBlock.join(', ')}</span>.
                        Ask an administrator to grant one, then reopen this window.
                      </div>
                    </div>
                  </div>
                </Alert>
              ) : (
              // Everything from here to Step 2 is useless without a format the user
              // may use, so it is replaced wholesale by the notice above rather than
              // being rendered greyed out.
              <>
              <div className="mb-1 fs-13 fw-semibold">Step 1 — pick a format and download the template</div>
              <div className="d-flex flex-wrap gap-2 mb-3">
                {Object.entries(BULK_FORMATS).map(([key, meta]) => {
                  const state = getFormatAllowed(key)
                  const allowed = state.allowed
                  const selected = format === key
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={!allowed}
                      title={allowed ? '' : state?.reason || 'Not permitted'}
                      onClick={() => setFormat(key)}
                      className={`btn text-start flex-grow-1 border rounded-3 p-2 ${
                        selected ? 'border-primary bg-primary bg-opacity-10' : 'border-light'
                      } ${allowed ? '' : 'opacity-50'}`}
                      style={{ minWidth: 170 }}
                    >
                      <div className="d-flex align-items-center gap-2">
                        <IconifyIcon
                          icon={FORMAT_META[key].icon}
                          className={`fs-20 ${selected ? 'text-primary' : 'text-muted'}`}
                        />
                        <span className="fw-semibold fs-13">{meta.label}</span>
                        {!allowed ? (
                          <IconifyIcon icon="solar:lock-keyhole-broken" className="fs-14 text-muted ms-auto" />
                        ) : null}
                      </div>
                      <div className="text-muted fs-12 mt-1">
                        {allowed ? FORMAT_META[key].blurb : state?.reason}
                      </div>
                    </button>
                  )
                })}
              </div>

              <div className="d-flex align-items-center gap-2 mb-3">
                <AppButton
                  // A disabled solid-green button still reads as green and clickable
                  // (Bootstrap only drops it to 0.65 opacity), so drop the colour too.
                  variant={formatState.allowed ? 'success' : 'secondary'}
                  icon="solar:download-minimalistic-broken"
                  onClick={handleDownload}
                  loading={downloading}
                  disabled={!formatState.allowed}
                  title={formatState.allowed ? '' : formatState.reason}
                >
                  Download {BULK_FORMATS[format]?.label} Template
                </AppButton>
                {activeSpec?.prepopulates ? (
                  <span className="text-muted fs-12">
                    This template arrives pre-filled — just enter your results.
                  </span>
                ) : null}
              </div>

              {activeSpec?.instructions?.length ? (
                <Alert variant="info" className="fs-12 py-2">
                  <ul className="mb-0 ps-3">
                    {activeSpec.instructions.map((line, index) => <li key={index}>{line}</li>)}
                  </ul>
                </Alert>
              ) : null}

              <div className="mb-1 fs-13 fw-semibold">Step 2 — upload the filled-in file</div>
              <BulkUploadDropzone
                accept={BULK_FORMATS[format]?.accept}
                file={file}
                onFileChange={setFile}
                disabled={!formatState.allowed || busy}
                hint={
                  format === 'csv'
                    ? 'Upload the whole .zip, or just the edited *-data.csv.'
                    : ''
                }
              />
              <div className="text-muted fs-12 mt-2">
                Nothing is created yet — your file is checked first and you get to
                review the result.
              </div>
              </>
              )}
            </>
          )
        ) : null}

        {/* ── Working: live progress ─────────────────────────────────────── */}
        {stage === STAGE.WORKING ? (
          <BulkJobStatusTimeline job={job} uploading={busy && !job} />
        ) : null}

        {/* ── Review: the two-phase pause ────────────────────────────────── */}
        {stage === STAGE.REVIEW ? (
          <>
            <BulkJobStatusTimeline job={job} />
            <div className="d-flex gap-2 my-3">
              <CountTile label="Rows found" value={job?.total_rows} tone="secondary" />
              <CountTile label="Ready to import" value={job?.valid_rows} tone="success" />
              <CountTile label="Need attention" value={job?.invalid_rows} tone="danger" />
              {job?.total_documents ? (
                <CountTile label="Documents" value={job.total_documents} tone="info" />
              ) : null}
            </div>

            {job?.invalid_rows > 0 ? (
              <>
                <BulkRowErrorsTable
                  api={api}
                  jobId={job.id}
                  documentLabel={documentLabel}
                  sectionLabels={sectionLabels}
                  state="invalid"
                />
                <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mt-3">
                  <Form.Check
                    type="checkbox"
                    id="bulk-strict-mode"
                    className="fs-13"
                    checked={strict}
                    onChange={(event) => setStrict(event.target.checked)}
                    label="Require every row to be valid (import nothing until the file is clean)"
                  />
                  <AppButton
                    variant="secondary"
                    icon="solar:download-minimalistic-broken"
                    onClick={() => api.downloadErrorReport(job.id).catch((err) =>
                      showToast(err.message || 'Could not download the report.', 'danger'))}
                  >
                    Download error report
                  </AppButton>
                </div>
              </>
            ) : (
              <Alert variant="success" className="fs-13 mb-0 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:check-circle-broken" className="fs-18" />
                Every row passed. Import when you are ready.
              </Alert>
            )}
          </>
        ) : null}

        {/* ── Done / failed ─────────────────────────────────────────────── */}
        {stage === STAGE.DONE || stage === STAGE.FAILED ? (
          <>
            <BulkJobStatusTimeline job={job} />
            <div className="d-flex gap-2 my-3">
              <CountTile label="Imported" value={job?.committed_rows} tone="success" />
              {job?.committed_documents ? (
                <CountTile label="Documents" value={job.committed_documents} tone="info" />
              ) : null}
              <CountTile label="Failed" value={job?.failed_rows} tone="danger" />
              <CountTile label="Skipped" value={job?.skipped_rows} tone="warning" />
            </div>

            {(job?.failed_rows > 0 || job?.invalid_rows > 0) ? (
              <>
                <BulkRowErrorsTable
                  api={api}
                  jobId={job.id}
                  documentLabel={documentLabel}
                  sectionLabels={sectionLabels}
                  state="invalid"
                />
                <div className="d-flex justify-content-end mt-3">
                  <AppButton
                    variant="secondary"
                    icon="solar:download-minimalistic-broken"
                    onClick={() => api.downloadErrorReport(job.id).catch((err) =>
                      showToast(err.message || 'Could not download the report.', 'danger'))}
                  >
                    Download error report
                  </AppButton>
                </div>
              </>
            ) : null}
          </>
        ) : null}
      </Modal.Body>

      <Modal.Footer className="d-flex justify-content-end gap-2">{footer}</Modal.Footer>
    </Modal>
  )
}

export default BulkUploadModal
