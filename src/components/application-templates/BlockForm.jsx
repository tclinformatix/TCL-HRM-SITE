'use client'

import { useMemo, useRef, useState } from 'react'
import { Dropdown, Form, InputGroup } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import GlobalDropdown from '@/components/form/GlobalDropdown'

/**
 * BlockForm — the editing form for one block, driven by the block's type.
 *
 * The field set here mirrors `service_payroll/utils/application_templates/blocks.py`
 * exactly. That module is the authority; the serializer rejects on save anything
 * this form could get wrong, so a mismatch is a caught error rather than a
 * malformed template reaching the renderer.
 *
 * Text fields are plain textareas rather than a rich-text editor on purpose:
 * the PDF renderer escapes its input and splits on blank lines
 * (`DocumentPDFExportUtil._build_paragraphs`), so HTML from an editor like
 * Quill would print as literal tags. Placeholders are the formatting mechanism,
 * inserted from the menu below each field.
 */

export const BLOCK_META = {
  letterhead: { label: 'Letterhead', icon: 'solar:buildings-2-broken' },
  ref_date: { label: 'Reference & Date', icon: 'solar:hashtag-broken' },
  recipient: { label: 'Recipient', icon: 'solar:user-broken' },
  subject: { label: 'Subject', icon: 'solar:bookmark-broken' },
  salutation: { label: 'Salutation', icon: 'solar:hand-shake-broken' },
  body: { label: 'Body', icon: 'solar:document-text-broken' },
  request_details: { label: 'Request Details', icon: 'solar:list-check-broken' },
  salary_context: { label: 'Salary & Affordability', icon: 'solar:wallet-money-broken' },
  loan_history: { label: 'Previous Loans', icon: 'solar:history-broken' },
  advance_history: { label: 'Previous Advances', icon: 'solar:history-broken' },
  declaration: { label: 'Declaration', icon: 'solar:shield-check-broken' },
  applicant_signature: { label: 'Applicant Signature', icon: 'solar:pen-new-square-broken' },
  signatories: { label: 'Approval Signatures', icon: 'solar:users-group-rounded-broken' },
  note: { label: 'Note', icon: 'solar:notification-unread-broken' },
  spacer: { label: 'Spacer', icon: 'solar:arrows-vertical-broken' },
}

export const blockLabel = (type) => BLOCK_META[type]?.label || type
export const blockIcon = (type) => BLOCK_META[type]?.icon || 'solar:widget-broken'

const TEXT_FIELD_ROWS = { body: 8, declaration: 4, note: 3, recipient: 2 }

/** Fields whose text may carry placeholders — mirrors serializers.PLACEHOLDER_FIELDS. */
const PLACEHOLDER_FIELDS = {
  ref_date: 'ref_format',
  recipient: 'text',
  subject: 'text',
  salutation: 'text',
  body: 'text',
  declaration: 'text',
  note: 'text',
}

const PlaceholderMenu = ({ placeholders, onInsert }) => {
  const groups = useMemo(() => {
    const grouped = {}
    ;(placeholders || [])
      .filter((entry) => entry.available)
      .forEach((entry) => {
        grouped[entry.group] = grouped[entry.group] || []
        grouped[entry.group].push(entry)
      })
    return grouped
  }, [placeholders])

  return (
    <Dropdown>
      <Dropdown.Toggle variant="outline-secondary" size="sm" className="fs-12">
        <IconifyIcon icon="solar:code-square-broken" className="me-1" />
        Insert placeholder
      </Dropdown.Toggle>
      <Dropdown.Menu
        style={{ maxHeight: '320px', overflowY: 'auto', minWidth: '260px' }}
        className="shadow-sm">
        {Object.entries(groups).map(([group, entries]) => (
          <div key={group}>
            <Dropdown.Header className="fs-11 text-uppercase fw-bold">{group}</Dropdown.Header>
            {entries.map((entry) => (
              <Dropdown.Item
                key={entry.key}
                className="fs-12 d-flex justify-content-between gap-3"
                onClick={() => onInsert(`{{${entry.key}}}`)}>
                <span>{entry.label}</span>
                <code className="text-muted">{entry.key}</code>
              </Dropdown.Item>
            ))}
          </div>
        ))}
      </Dropdown.Menu>
    </Dropdown>
  )
}

const CheckboxList = ({ available, selected, onChange, emptyHint }) => {
  // An empty selection means "all fields" on the backend. Saying so beats an
  // author wondering why an empty list still prints every row.
  const chosen = selected || []
  const toggle = (key) => {
    const next = chosen.includes(key) ? chosen.filter((entry) => entry !== key) : [...chosen, key]
    onChange(next)
  }

  if (!available?.length) return <div className="text-muted fs-12">{emptyHint}</div>

  return (
    <>
      <div className="d-flex flex-wrap gap-3">
        {available.map((field) => (
          <Form.Check
            key={field.key}
            type="checkbox"
            id={`field-${field.key}`}
            className="fs-13"
            label={field.label}
            checked={chosen.includes(field.key)}
            onChange={() => toggle(field.key)}
          />
        ))}
      </div>
      {chosen.length === 0 && (
        <div className="text-muted fs-12 mt-1">Nothing ticked — every field prints.</div>
      )}
    </>
  )
}

const BlockForm = ({ block, onChange, placeholders, requestFields, salaryFields }) => {
  const textareaRef = useRef(null)
  const [, forceRender] = useState(0)

  const set = (key, value) => onChange({ ...block, [key]: value })

  const placeholderField = PLACEHOLDER_FIELDS[block.type]

  /** Insert at the caret, not at the end — an author is usually mid-sentence. */
  const insertPlaceholder = (token) => {
    const field = placeholderField
    if (!field) return
    const element = textareaRef.current
    const current = block[field] || ''
    if (!element) {
      set(field, `${current}${token}`)
      return
    }
    const start = element.selectionStart ?? current.length
    const end = element.selectionEnd ?? current.length
    const next = `${current.slice(0, start)}${token}${current.slice(end)}`
    set(field, next)
    requestAnimationFrame(() => {
      element.focus()
      const caret = start + token.length
      element.setSelectionRange(caret, caret)
      forceRender((tick) => tick + 1)
    })
  }

  const textField = (field, label, help) => (
    <Form.Group className="mb-2">
      <div className="d-flex justify-content-between align-items-center mb-1">
        <Form.Label className="fs-13 fw-semibold mb-0">{label}</Form.Label>
        {placeholderField === field && (
          <PlaceholderMenu placeholders={placeholders} onInsert={insertPlaceholder} />
        )}
      </div>
      <Form.Control
        as="textarea"
        ref={placeholderField === field ? textareaRef : undefined}
        rows={TEXT_FIELD_ROWS[block.type] || 2}
        className="fs-13"
        value={block[field] || ''}
        onChange={(event) => set(field, event.target.value)}
      />
      {help && <Form.Text className="fs-12">{help}</Form.Text>}
    </Form.Group>
  )

  const check = (field, label, help) => (
    <Form.Group className="mb-2">
      <Form.Check
        type="switch"
        id={`${block.type}-${field}`}
        className="fs-13"
        label={label}
        checked={Boolean(block[field])}
        onChange={(event) => set(field, event.target.checked)}
      />
      {help && <Form.Text className="fs-12">{help}</Form.Text>}
    </Form.Group>
  )

  switch (block.type) {
    case 'letterhead':
      return (
        <>
          {check('show_logo', 'Show company logo')}
          {check('show_address', 'Show company address')}
          <Form.Group>
            <Form.Label className="fs-13 fw-semibold">Alignment</Form.Label>
            <GlobalDropdown
              options={[
                { value: 'left', label: 'Left' },
                { value: 'center', label: 'Center' },
                { value: 'right', label: 'Right' },
              ]}
              value={block.align || 'center'}
              onChange={(val) => val && set('align', val)}
              showLabel={false}
              isClearable={false}
              searchable={false}
              size="sm"
            />
          </Form.Group>
        </>
      )

    case 'ref_date':
      return (
        <>
          {textField('ref_format', 'Reference format',
            'Placeholders resolve when the document is generated.')}
          {check('show_date', 'Show the date')}
        </>
      )

    case 'recipient':
      return textField('text', 'Recipient', 'One line per row; blank lines start a new paragraph.')

    case 'subject':
      return textField('text', 'Subject line')

    case 'salutation':
      return textField('text', 'Salutation')

    case 'body':
      return textField('text', 'Letter body', 'Separate paragraphs with a blank line.')

    case 'declaration':
      return textField('text', 'Declaration text')

    case 'note':
      return textField('text', 'Note text')

    case 'request_details':
      return (
        <Form.Group>
          <Form.Label className="fs-13 fw-semibold">Fields to print</Form.Label>
          <CheckboxList
            available={requestFields}
            selected={block.fields}
            onChange={(next) => set('fields', next)}
            emptyHint="No request fields available for this module."
          />
        </Form.Group>
      )

    case 'salary_context':
      return (
        <Form.Group>
          <Form.Label className="fs-13 fw-semibold">Figures to print</Form.Label>
          <CheckboxList
            available={salaryFields}
            selected={block.fields}
            onChange={(next) => set('fields', next)}
            emptyHint="No salary fields available."
          />
        </Form.Group>
      )

    case 'loan_history':
    case 'advance_history':
      return (
        <>
          {check('show_status', 'Show status and repayment conduct',
            'Conduct is Cleared / Running / In Arrears, computed from actual repayments.')}
          {check('include_closed', 'Include settled records',
            'Off prints only what is still being repaid.')}
          <Form.Group>
            <Form.Label className="fs-13 fw-semibold">Maximum rows</Form.Label>
            <InputGroup size="sm" style={{ maxWidth: '160px' }}>
              <Form.Control
                type="number"
                min={1}
                max={50}
                className="fs-13"
                value={block.limit ?? 10}
                onChange={(event) => set('limit', Number(event.target.value))}
              />
              <InputGroup.Text className="fs-12">rows</InputGroup.Text>
            </InputGroup>
          </Form.Group>
        </>
      )

    case 'signatories':
      return (
        <>
          {check('show_pending', 'Show layers not yet actioned',
            'Off hides pending boxes — an incomplete chain then reads as complete.')}
          {check('show_comments', 'Show approver comments')}
        </>
      )

    case 'applicant_signature':
      return (
        <Form.Group>
          <Form.Label className="fs-13 fw-semibold">Caption</Form.Label>
          <Form.Control
            size="sm"
            className="fs-13"
            value={block.label || ''}
            onChange={(event) => set('label', event.target.value)}
          />
        </Form.Group>
      )

    case 'spacer':
      return (
        <Form.Group>
          <Form.Label className="fs-13 fw-semibold">Height</Form.Label>
          <InputGroup size="sm" style={{ maxWidth: '160px' }}>
            <Form.Control
              type="number"
              min={1}
              max={200}
              className="fs-13"
              value={block.height ?? 12}
              onChange={(event) => set('height', Number(event.target.value))}
            />
            <InputGroup.Text className="fs-12">pt</InputGroup.Text>
          </InputGroup>
        </Form.Group>
      )

    default:
      return <div className="text-muted fs-13">This block has no options.</div>
  }
}

export default BlockForm
