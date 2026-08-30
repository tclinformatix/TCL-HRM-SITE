'use client'

import { useCallback, useMemo } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import TemplateEditorShell from '@/components/document-templates/TemplateEditorShell'
import { bankAdviceTemplateApi, NUMBER_FORMATS } from '@/utils/bankAdviceApi'
import BankAdviceBlockForm, { blockIcon, blockLabel } from './BankAdviceBlockForm'
import BankAdvicePreview from './BankAdvicePreview'

/**
 * BankAdviceTemplateEditor — the salary advice layout editor.
 *
 * The chrome is `TemplateEditorShell`, shared with the application template
 * editor. What is specific to an advice is the API it talks to, the number
 * format (a bank clerk in Dhaka checks 20,83,301, not 2,083,301), and the fact
 * that the letterhead switch defaults **off** — these print on the company's own
 * letterhead paper, so drawing one would print a second over the first.
 */
const BankAdviceTemplateEditor = ({
  template,        // null when creating
  companyId,
  catalogue,
  canUpdate,
  onSaved,
  onCancel,
}) => {
  const buildPayload = useCallback((meta, blocks) => ({
    ...meta, company: companyId, blocks,
  }), [companyId])

  const buildPreviewPayload = useCallback((meta, blocks) => ({
    company: companyId,
    name: meta.name || 'Draft',
    blocks,
    accent_color: meta.accent_color,
    body_font_size: meta.body_font_size,
    show_letterhead: meta.show_letterhead,
    number_format: meta.number_format,
  }), [companyId])

  const metaDefaults = useMemo(
    () => ({ show_letterhead: false, number_format: 'SOUTH_ASIAN' }), [])

  const renderExtraMeta = useCallback((meta, setField) => (
    <Row className="g-2 mt-1">
      <Col xs={12}>
        <Form.Label className="fs-13 fw-semibold">Number format</Form.Label>
        <Form.Select
          size="sm"
          className="fs-13"
          value={meta.number_format}
          onChange={(event) => setField('number_format', event.target.value)}>
          {NUMBER_FORMATS.map((entry) => (
            <option key={entry.value} value={entry.value}>{entry.label}</option>
          ))}
        </Form.Select>
        <Form.Text className="fs-12">
          How every figure on the letter is grouped. The bank checks the shape it has
          been receiving, so this is worth getting right once.
        </Form.Text>
      </Col>
    </Row>
  ), [])

  return (
    <TemplateEditorShell
      template={template}
      companyId={companyId}
      canUpdate={canUpdate}
      onSaved={onSaved}
      onCancel={onCancel}
      catalogue={catalogue}
      api={bankAdviceTemplateApi}
      blockLabel={blockLabel}
      blockIcon={blockIcon}
      BlockFormComponent={BankAdviceBlockForm}
      PreviewComponent={BankAdvicePreview}
      metaDefaults={metaDefaults}
      switches={[{ key: 'show_letterhead', label: 'Draw a letterhead' }]}
      renderExtraMeta={renderExtraMeta}
      buildPayload={buildPayload}
      buildPreviewPayload={buildPreviewPayload}
      noun="Bank Advice"
      accentDefault="#1f4e79"
      previewCaption="Sample employees — rendered by the same code that prints the PDF."
    />
  )
}

export default BankAdviceTemplateEditor
