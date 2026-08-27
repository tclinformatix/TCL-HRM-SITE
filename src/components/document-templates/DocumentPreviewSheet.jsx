'use client'

import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * The paper the live preview is drawn on, shared by every block-driven document
 * editor (loan/advance applications, bank advices).
 *
 * The blocks themselves are a document's own business — an application has
 * signature boxes, an advice has a schedule of employees — so the caller passes
 * a `BlockView`. Everything around them is the same either way: the unknown
 * placeholder warning, the A4-ish sheet, and the dimming while a newer preview
 * is in flight. Those had been written once and would have been written again.
 *
 * What is drawn is always the *resolved* payload from the backend, never blocks
 * re-rendered here. Rendering a document twice — once in JS for the screen and
 * once in ReportLab for the PDF — is exactly how a preview comes to disagree
 * with the printed page.
 */

/** Blank-line-separated paragraphs, newlines kept — mirrors `_build_paragraphs`. */
export const Prose = ({ text, className = '', style }) => {
  if (!text) return null
  return (
    <div className={className}>
      {String(text).split('\n\n').map((chunk, index) => (
        <p key={index} className="mb-2" style={{ whiteSpace: 'pre-line', ...style }}>
          {chunk}
        </p>
      ))}
    </div>
  )
}

export const SectionHeading = ({ children, accent }) => (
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

const DocumentPreviewSheet = ({
  preview,
  loading = false,
  /** Component rendered per resolved block, given `{ block, style }`. */
  BlockView,
  emptyText = 'The preview appears here once the template is saved.',
}) => {
  if (!preview) {
    return (
      <div className="text-center text-muted py-5">
        {loading ? (
          <>
            <div className="spinner-border spinner-border-sm me-2" /> Rendering preview…
          </>
        ) : (
          emptyText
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

export default DocumentPreviewSheet
