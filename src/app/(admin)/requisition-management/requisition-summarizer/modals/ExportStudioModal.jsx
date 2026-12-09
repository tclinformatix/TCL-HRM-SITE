'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { openPdfPreview } from '@/utils/openPdfPreview'
import { showToast } from '@/utils/toast'
import { saveBlob } from '@/utils/downloadBlob'
import formatDate from '@/utils/formatDate'
import { summarizerApi } from '../utils/summarizerApi'

const EXPORT_PATHS = {
  'top-sheet': '/api/requisition-management/daily-site-requisition-top-sheet-export/pdf/',
  'daily-site': '/api/requisition-management/daily-site-requisition-export/pdf/',
}

const FORMATS = [
  {
    key: 'pdf',
    title: 'PDF',
    icon: 'solar:file-text-bold-duotone',
    tone: 'danger',
    points: ['Every row and column on one page', 'Print-ready, exactly as previewed'],
  },
  {
    key: 'excel',
    title: 'Excel',
    icon: 'solar:document-bold-duotone',
    tone: 'success',
    points: ['Live formulas: amount, due, subtotals, totals', 'Formulas locked, inputs tinted', 'Prints on one landscape page'],
  },
  {
    key: 'image',
    title: 'Image',
    icon: 'solar:gallery-wide-bold-duotone',
    tone: 'info',
    points: ['High-resolution PNG of the same page', 'Ready for WhatsApp or email'],
  },
]

const describeFit = (fit) => {
  if (!fit) return null
  const parts = [fit.page]
  if (fit.scale < 0.999) parts.push(`scaled to ${Math.round(fit.scale * 100)}%`)
  else if (fit.font) parts.push(`${fit.font}pt text`)
  return parts.join(' · ')
}

/**
 * Preview first, then take the format you need. The preview is the exact PDF the
 * download will be, and the PNG is rendered from that same page on the server, so
 * all three always agree.
 */
const ExportStudioModal = ({ show, onHide, kind, date, projectCode, title, permissions }) => {
  const [preview, setPreview] = useState({ url: null, fit: null, loading: false, error: '' })
  const [busy, setBusy] = useState('')
  const [thumbnail, setThumbnail] = useState(null)
  const cache = useRef({})
  const urls = useRef([])

  const track = (blob) => {
    const url = URL.createObjectURL(blob)
    urls.current.push(url)
    return url
  }

  const fetchFormat = useCallback(
    async (format) => {
      if (cache.current[format]) return cache.current[format]
      const result = await summarizerApi.exportReport(kind, format, { date, projectCode })
      cache.current[format] = result
      return result
    },
    [kind, date, projectCode],
  )

  useEffect(() => {
    if (!show) return undefined
    let cancelled = false
    setPreview({ url: null, fit: null, loading: true, error: '' })
    fetchFormat('pdf')
      .then((result) => {
        if (!cancelled) setPreview({ url: track(result.blob), fit: result.pageFit, loading: false, error: '' })
      })
      .catch((error) => {
        if (!cancelled) setPreview({ url: null, fit: null, loading: false, error: error.message || 'Preview failed' })
      })
    return () => {
      cancelled = true
    }
  }, [show, fetchFormat])

  // Everything fetched belongs to this date and filter; drop it when the modal closes.
  useEffect(() => {
    if (show) return
    urls.current.forEach((url) => URL.revokeObjectURL(url))
    urls.current = []
    cache.current = {}
    setThumbnail(null)
    setBusy('')
  }, [show, kind, date, projectCode])

  const download = async (format) => {
    setBusy(format)
    try {
      const result = await fetchFormat(format)
      if (format === 'image' && !thumbnail) setThumbnail(track(result.blob))
      saveBlob(result.blob, result.fileName)
      showToast(`Saved as ${result.fileName}`, 'success')
    } catch (error) {
      showToast(error.message || 'Export failed', 'danger')
    } finally {
      setBusy('')
    }
  }

  const openInTab = () => {
    try {
      openPdfPreview({ path: EXPORT_PATHS[kind], query: { date, ...(projectCode ? { project_code: projectCode } : {}) } })
    } catch (error) {
      showToast(error.message || 'Could not open the preview', 'danger')
    }
  }

  const fit = describeFit(preview.fit)

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="xl"
      title={
        <span className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:printer-2-bold-duotone" className="fs-20" />
          Export Studio
        </span>
      }
      dialogClassName="rs-export-studio"
      onSubmit={(event) => {
        event.preventDefault()
        download('pdf')
      }}
      submitLabel="Download PDF"
      submitIcon="solar:download-minimalistic-bold"
      submitting={busy === 'pdf'}
      submitDisabled={!permissions?.canExport || Boolean(preview.error) || preview.loading}
      cancelLabel="Close"
    >
      <Row className="g-3">
        <Col lg={8}>
          <div className="rs-export-preview">
            <div className="rs-export-preview__bar">
              <div className="d-flex align-items-center gap-2 min-w-0">
                <IconifyIcon icon="solar:document-text-bold-duotone" className="text-primary fs-18 flex-shrink-0" />
                <span className="fw-semibold text-truncate">{title}</span>
                <span className="rs-meta-pill d-none d-md-inline-flex">{formatDate(date)}</span>
              </div>
              <div className="d-flex align-items-center gap-2">
                {fit && (
                  <span className="rs-fit-badge" title="Every row and column fits on a single page">
                    <IconifyIcon icon="solar:check-square-bold" className="fs-14" />
                    One page · {fit}
                  </span>
                )}
                <AppButton variant="soft-secondary" size="sm" icon="solar:square-top-down-broken" onClick={openInTab} disabled={!preview.url}>
                  New tab
                </AppButton>
              </div>
            </div>
            <div className="rs-export-preview__canvas">
              {preview.loading && (
                <div className="rs-export-preview__loading">
                  <div className="rs-paper-skeleton" aria-hidden="true">
                    <span className="rs-paper-skeleton__title" />
                    {Array.from({ length: 9 }).map((_, i) => (
                      <span key={i} className="rs-paper-skeleton__row" style={{ animationDelay: `${i * 80}ms` }} />
                    ))}
                  </div>
                  <div className="small text-muted mt-3">Laying every row out on one page…</div>
                </div>
              )}
              {preview.error && (
                <div className="rs-state-box">
                  <div className="rs-state-icon-container">
                    <IconifyIcon icon="solar:file-remove-bold-duotone" className="fs-36" />
                  </div>
                  <h5 className="rs-state-title">Nothing to preview</h5>
                  <p className="rs-state-desc">{preview.error}</p>
                </div>
              )}
              {preview.url && (
                <iframe title={`${title} preview`} src={`${preview.url}#toolbar=0&navpanes=0&view=Fit`} className="rs-export-preview__frame" />
              )}
            </div>
          </div>
        </Col>
        <Col lg={4}>
          <div className="d-flex flex-column gap-2 h-100">
            {FORMATS.map((format) => (
              <div key={format.key} className={`rs-format-card rs-format-card--${format.tone}`}>
                <div className="d-flex align-items-start gap-2">
                  <div className="rs-format-card__icon">
                    <IconifyIcon icon={format.icon} className="fs-22" />
                  </div>
                  <div className="flex-grow-1 min-w-0">
                    <div className="fw-semibold">{format.title}</div>
                    <ul className="rs-format-card__points">
                      {format.points.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                {format.key === 'image' && thumbnail && (
                  /* eslint-disable-next-line @next/next/no-img-element -- blob: object URL preview */
                  <img src={thumbnail} alt="Image export thumbnail" className="rs-format-card__thumb" />
                )}
                <AppButton
                  variant={`soft-${format.tone}`}
                  size="sm"
                  className="w-100 mt-2"
                  icon="solar:download-minimalistic-broken"
                  loading={busy === format.key}
                  disabled={!permissions?.canExport || Boolean(busy) || Boolean(preview.error)}
                  onClick={() => download(format.key)}
                >
                  Download {format.title}
                </AppButton>
              </div>
            ))}
          </div>
        </Col>
      </Row>
    </AppModal>
  )
}

export default ExportStudioModal
