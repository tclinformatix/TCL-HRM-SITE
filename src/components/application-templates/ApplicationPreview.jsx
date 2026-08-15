'use client'

import { Badge, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * ApplicationPreview — renders the JSON preview payload returned by
 * `application-templates/<id>/preview/`.
 *
 * It draws the *resolved* blocks, not the template's stored ones: the backend
 * has already substituted placeholders, applied each block's field selection
 * and filtered the signatory boxes, so what is on screen came from the same
 * `ApplicationRenderer.resolve()` the PDF is built from and cannot disagree
 * with it. Anything this component decides for itself (paper sizing, colours)
 * is presentation only.
 */

const STATUS_TONE = {
  Approved: { bg: 'success-subtle', text: 'text-success', icon: 'solar:check-circle-broken' },
  Rejected: { bg: 'danger-subtle', text: 'text-danger', icon: 'solar:close-circle-broken' },
  Pending: { bg: 'warning-subtle', text: 'text-warning', icon: 'solar:clock-circle-broken' },
  Bypassed: { bg: 'secondary-subtle', text: 'text-secondary', icon: 'solar:forward-broken' },
}

const CONDUCT_TONE = {
  Cleared: 'success',
  Running: 'primary',
  'In Arrears': 'danger',
}

/** Blank-line-separated paragraphs, newlines kept — mirrors `_build_paragraphs`. */
const Prose = ({ text, className = '' }) => {
  if (!text) return null
  return (
    <div className={className}>
      {String(text).split('\n\n').map((chunk, index) => (
        <p key={index} className="mb-2" style={{ whiteSpace: 'pre-line' }}>
          {chunk}
        </p>
      ))}
    </div>
  )
}

const KeyValueGrid = ({ rows, accent }) => (
  <div className="row g-0 border rounded overflow-hidden mb-3">
    {(rows || []).map((row, index) => (
      <div
        key={row.key}
        className={`col-12 col-sm-6 d-flex ${index % 2 ? '' : 'bg-light-subtle'}`}
        style={{ borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
        <div className="px-2 py-1 fw-semibold text-muted" style={{ minWidth: '48%' }}>
          {row.label}
        </div>
        <div className="px-2 py-1 fw-semibold" style={{ color: accent }}>
          {row.value || '—'}
        </div>
      </div>
    ))}
  </div>
)

const SectionHeading = ({ children, accent }) => (
  <div
    className="fw-bold text-uppercase px-2 py-1 mb-2"
    style={{
      fontSize: '0.72rem',
      letterSpacing: '0.06em',
      color: accent,
      background: `${accent}12`,
      borderLeft: `3px solid ${accent}`,
    }}>
    {children}
  </div>
)

const BlockView = ({ block, style }) => {
  const accent = style?.accent_color || '#4f46e5'

  switch (block.type) {
    case 'letterhead':
      return (
        <div className={`mb-3 text-${block.align || 'center'}`}>
          {block.show_logo && (
            <div className="mb-2">
              {block.logo_available ? (
                <Badge bg="light" className="text-muted border fw-normal">
                  <IconifyIcon icon="solar:gallery-broken" className="me-1" />
                  Company logo
                </Badge>
              ) : (
                <Badge bg="warning-subtle" className="text-warning fw-normal">
                  <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                  No logo uploaded for this company
                </Badge>
              )}
            </div>
          )}
          <div className="fw-bold" style={{ fontSize: '1.15rem', color: accent }}>
            {block.company_name || '—'}
          </div>
          {block.show_address && block.company_address && (
            <div className="text-muted" style={{ fontSize: '0.8rem' }}>
              {block.company_address}
            </div>
          )}
          <hr className="my-2" style={{ borderTop: `2px solid ${accent}`, opacity: 1 }} />
        </div>
      )

    case 'ref_date':
      return (
        <div className="d-flex justify-content-between mb-3" style={{ fontSize: '0.85rem' }}>
          <span className="fw-semibold">Ref: {block.reference || '—'}</span>
          {block.show_date && <span className="fw-semibold">Date: {block.date}</span>}
        </div>
      )

    case 'recipient':
      return <Prose text={block.rendered} className="mb-3 fw-semibold" />

    case 'subject':
      return (
        <div className="mb-3 fw-bold text-decoration-underline" style={{ color: accent }}>
          Subject: {block.rendered}
        </div>
      )

    case 'salutation':
      return <div className="mb-2 fw-semibold">{block.rendered}</div>

    case 'body':
      return <Prose text={block.rendered} className="mb-3" />

    case 'request_details':
      return (
        <>
          <SectionHeading accent={accent}>Request Details</SectionHeading>
          <KeyValueGrid rows={block.rows} accent={accent} />
        </>
      )

    case 'salary_context':
      return (
        <>
          <SectionHeading accent={accent}>Salary &amp; Affordability</SectionHeading>
          <KeyValueGrid rows={block.rows} accent={accent} />
        </>
      )

    case 'loan_history':
    case 'advance_history':
      return (
        <>
          <SectionHeading accent={accent}>{block.title}</SectionHeading>
          {(block.rows || []).length === 0 ? (
            <div className="text-muted fst-italic mb-3" style={{ fontSize: '0.82rem' }}>
              No previous records — this prints as “None on record”.
            </div>
          ) : (
            <div className="table-responsive mb-3">
              <Table size="sm" bordered className="mb-0" style={{ fontSize: '0.75rem' }}>
                <thead className="table-light">
                  <tr>
                    <th>S/L</th>
                    <th>Type</th>
                    <th>Date</th>
                    <th className="text-end">Amount</th>
                    <th className="text-end">Inst.</th>
                    <th className="text-end">Paid</th>
                    <th className="text-end">Outstanding</th>
                    {block.show_status && <th>Status</th>}
                    {block.show_status && <th>Conduct</th>}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, index) => (
                    <tr key={index}>
                      <td>{index + 1}</td>
                      <td>{row.type}</td>
                      <td>{row.date}</td>
                      <td className="text-end">{row.amount}</td>
                      <td className="text-end">{row.installments}</td>
                      <td className="text-end">{row.paid}</td>
                      <td className="text-end">{row.outstanding}</td>
                      {block.show_status && <td>{row.status}</td>}
                      {block.show_status && (
                        <td>
                          <Badge
                            bg={`${CONDUCT_TONE[row.conduct] || 'secondary'}-subtle`}
                            className={`text-${CONDUCT_TONE[row.conduct] || 'secondary'} fw-semibold`}>
                            {row.conduct}
                          </Badge>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </>
      )

    case 'declaration':
      return (
        <>
          <SectionHeading accent={accent}>Declaration</SectionHeading>
          <Prose text={block.rendered} className="mb-3" />
        </>
      )

    case 'applicant_signature':
      return (
        <div className="mb-4" style={{ maxWidth: '260px' }}>
          <div style={{ borderTop: '1px solid #333', paddingTop: '4px', marginTop: '36px' }}>
            <div className="fw-semibold">{block.name}</div>
            <div className="text-muted" style={{ fontSize: '0.75rem' }}>
              {block.employee_id} · {block.label}
            </div>
          </div>
        </div>
      )

    case 'signatories':
      return (
        <>
          <SectionHeading accent={accent}>Approvals</SectionHeading>
          {(block.boxes || []).length === 0 ? (
            <div className="text-muted fst-italic mb-3" style={{ fontSize: '0.82rem' }}>
              No approval layers to show.
            </div>
          ) : (
            <div className="d-flex flex-wrap gap-2 mb-3">
              {block.boxes.map((box, index) => {
                const tone = STATUS_TONE[box.status] || STATUS_TONE.Pending
                return (
                  <div
                    key={index}
                    className="border rounded p-2 flex-grow-1"
                    style={{ minWidth: '180px', maxWidth: '240px', fontSize: '0.75rem' }}>
                    <Badge bg={tone.bg} className={`${tone.text} fw-semibold mb-2`}>
                      <IconifyIcon icon={tone.icon} className="me-1" />
                      {box.status || 'Pending'}
                    </Badge>
                    <div style={{ borderTop: '1px solid #333', paddingTop: '4px', marginTop: '24px' }}>
                      <div className="fw-semibold">{box.full_name || '—'}</div>
                      <div className="text-muted">{box.designation_title}</div>
                      {box.department_name && <div className="text-muted">{box.department_name}</div>}
                      {box.action_at && <div className="text-muted">{box.action_at}</div>}
                      {box.comments && <div className="fst-italic mt-1">“{box.comments}”</div>}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )

    case 'note':
      return (
        <div
          className="p-2 mb-3 rounded"
          style={{ background: '#f8f9fa', borderLeft: `3px solid ${accent}`, fontSize: '0.8rem' }}>
          <Prose text={block.rendered} />
        </div>
      )

    case 'spacer':
      return <div style={{ height: `${block.height || 12}px` }} />

    default:
      return null
  }
}

const ApplicationPreview = ({ preview, loading = false }) => {
  if (!preview) {
    return (
      <div className="text-center text-muted py-5">
        {loading ? (
          <>
            <div className="spinner-border spinner-border-sm me-2" /> Rendering preview…
          </>
        ) : (
          'The preview appears here once the template is saved.'
        )}
      </div>
    )
  }

  const style = preview.style || {}
  const warnings = preview.unknown_placeholders || []

  return (
    <div className={loading ? 'opacity-50' : ''}>
      {warnings.length > 0 && (
        <div className="alert alert-warning py-2 px-3 mb-2 d-flex align-items-start gap-2">
          <IconifyIcon icon="solar:danger-triangle-broken" className="fs-16 mt-1" />
          <div style={{ fontSize: '0.8rem' }}>
            <div className="fw-semibold">Unknown placeholders — these print as empty text:</div>
            <div className="font-monospace">{warnings.map((key) => `{{${key}}}`).join('  ')}</div>
          </div>
        </div>
      )}

      {/* A4-ish sheet, so line breaks and density read roughly as they print. */}
      <div
        className="mx-auto bg-white shadow-sm"
        style={{
          maxWidth: '720px',
          padding: '32px 36px',
          border: '1px solid rgba(0,0,0,0.08)',
          borderRadius: '4px',
          fontSize: `${style.body_font_size || 10}pt`,
          lineHeight: 1.45,
          color: '#212529',
        }}>
        {(preview.blocks || []).map((block, index) => (
          <BlockView key={`${block.type}-${index}`} block={block} style={style} />
        ))}
      </div>
    </div>
  )
}

export default ApplicationPreview
