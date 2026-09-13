'use client'

import { Table } from 'react-bootstrap'
import DocumentPreviewSheet, {
  Prose, SectionHeading,
} from '@/components/document-templates/DocumentPreviewSheet'

/**
 * BankAdvicePreview — draws the JSON preview payload returned by
 * `bank-advice-templates/<id>/preview/`.
 *
 * It draws the *resolved* blocks, not the template's stored ones: the backend
 * has already substituted placeholders, selected the schedule's columns and
 * computed every subtotal, so what is on screen came from the same
 * `BankAdviceRenderer.resolve()` the PDF is built from and cannot disagree with
 * it. Anything decided here (paper sizing, colours) is presentation only.
 *
 * No letterhead is drawn even when the template asks for one. The preview shows
 * the *content* the company authors; the header band is `report_engine` chrome
 * that only exists on the PDF, and drawing an approximation of it here would
 * suggest the layout is under the author's control when it is not.
 */

const ScheduleTable = ({ block, accent }) => {
  const rows = block.rows || []
  const money = (block.headings || []).map((heading) =>
    String(heading).toLowerCase().includes('amount'))

  return (
    <Table bordered size="sm" className="mb-2" style={{ fontSize: '0.72rem' }}>
      <thead>
        <tr style={{ background: `${accent}12` }}>
          {(block.headings || []).map((heading) => (
            <th key={heading} className="fw-bold text-center">{heading}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={(block.headings || []).length} className="text-center text-muted py-3">
              No employees on this schedule.
            </td>
          </tr>
        ) : (
          rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className={money[cellIndex] ? 'text-end' : ''}>
                  {cell || ''}
                </td>
              ))}
            </tr>
          ))
        )}
      </tbody>
      {block.show_totals && block.total_column && rows.length > 0 && (
        <tfoot>
          <tr className="fw-bold" style={{ background: '#f1f3f5' }}>
            <td colSpan={Math.max((block.headings || []).length - 1, 1)} className="text-end">
              Total
            </td>
            <td className="text-end">{block.total_display}</td>
          </tr>
        </tfoot>
      )}
    </Table>
  )
}

const BlockView = ({ block, style }) => {
  const accent = style?.accent_color || '#1f4e79'

  switch (block.type) {
    case 'ref_date':
      return (
        <div className="d-flex justify-content-between mb-3" style={{ fontSize: '0.82rem' }}>
          <span>{block.show_ref && block.reference
            ? `${block.ref_label}: ${block.reference}` : ''}</span>
          <span>{block.show_date && block.date
            ? `${block.date_label}: ${block.date}` : ''}</span>
        </div>
      )

    case 'recipient':
    case 'salutation':
    case 'body':
    case 'enclosure':
      return <Prose text={block.rendered} className="mb-3" />

    case 'subject':
      return (
        <p className="fw-bold mb-3">
          <span style={block.underline ? { textDecoration: 'underline' } : undefined}>
            Subject: {block.rendered}
          </span>
        </p>
      )

    case 'schedule_table':
      return (
        <div className="mb-3">
          <SectionHeading accent={accent}>{block.heading}</SectionHeading>
          {block.groups ? (
            <>
              {block.groups.map((group) => (
                <div key={group.location} className="mb-3">
                  <div className="fw-semibold mb-1" style={{ color: accent, fontSize: '0.78rem' }}>
                    {group.location}
                  </div>
                  <ScheduleTable
                    block={{ ...block, rows: group.rows, total_display: group.subtotal }}
                    accent={accent}
                  />
                </div>
              ))}
              {block.show_totals && (
                <div className="text-end fw-bold" style={{ fontSize: '0.82rem' }}>
                  Grand Total: {block.total_display}
                </div>
              )}
            </>
          ) : (
            <ScheduleTable block={block} accent={accent} />
          )}
        </div>
      )

    case 'totals':
      return (
        <div className="d-flex justify-content-end mb-3">
          <table style={{ fontSize: '0.82rem' }}>
            <tbody>
              {block.show_employee_count && (
                <tr>
                  <td className="pe-3 text-end text-muted">Number of Employees</td>
                  <td className="text-end fw-semibold">{block.employee_count}</td>
                </tr>
              )}
              <tr>
                <td className="pe-3 text-end fw-bold">{block.label}</td>
                <td className="text-end fw-bold" style={{ color: accent }}>{block.total}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )

    case 'amount_in_words':
      if (!block.words) return null
      return (
        <p className="fw-semibold mb-3" style={{ fontSize: '0.82rem' }}>
          {block.label}: {block.words}
        </p>
      )

    case 'signatory_block':
      return (
        <div className="mt-4 mb-3">
          <Prose text={block.closing_rendered} />
          <Prose text={block.company_rendered} />
          <div style={{ height: '46px' }} />
          <div
            style={{
              width: '36%',
              minWidth: '180px',
              borderTop: block.show_rule ? '1px solid #212529' : 'none',
              paddingTop: '4px',
            }}>
            <div className="fw-bold" style={{ fontSize: '0.82rem' }}>{block.name_rendered}</div>
            <div style={{ fontSize: '0.78rem' }}>{block.designation_rendered}</div>
          </div>
        </div>
      )

    case 'note':
      return (
        <div
          className="p-2 mb-3 rounded"
          style={{ background: '#f8f9fa', borderLeft: `3px solid ${accent}`, fontSize: '0.78rem' }}>
          <Prose text={block.rendered} />
        </div>
      )

    case 'spacer':
      return <div style={{ height: `${block.height || 12}px` }} />

    default:
      return null
  }
}

const BankAdvicePreview = ({ preview, loading = false }) => (
  <DocumentPreviewSheet
    preview={preview}
    loading={loading}
    BlockView={BlockView}
    emptyText="The letter appears here once the layout has a block or two."
  />
)

export default BankAdvicePreview
