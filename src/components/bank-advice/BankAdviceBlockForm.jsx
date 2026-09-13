'use client'

import { useMemo, useRef, useState } from 'react'
import { Dropdown, Form, InputGroup } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * BankAdviceBlockForm — the editing form for one block of a bank advice layout.
 *
 * The field set mirrors `service_payroll/utils/bank_advice_templates/blocks.py`
 * exactly. That module is the authority; the serializer rejects on save anything
 * this form could get wrong, so a mismatch is a caught error rather than a
 * malformed template reaching the renderer.
 *
 * Text fields are plain textareas rather than a rich-text editor, for the same
 * reason as the application editor: the PDF renderer escapes its input and
 * splits on blank lines, so HTML from an editor like Quill would print as
 * literal tags. Placeholders are the formatting mechanism.
 */

export const BLOCK_META = {
  ref_date: { label: 'Reference & Date', icon: 'solar:hashtag-broken' },
  recipient: { label: 'Recipient', icon: 'solar:buildings-2-broken' },
  subject: { label: 'Subject', icon: 'solar:bookmark-broken' },
  salutation: { label: 'Salutation', icon: 'solar:hand-shake-broken' },
  body: { label: 'Instruction Body', icon: 'solar:document-text-broken' },
  schedule_table: { label: 'Employee Schedule', icon: 'solar:list-check-broken' },
  totals: { label: 'Totals', icon: 'solar:calculator-broken' },
  amount_in_words: { label: 'Amount in Words', icon: 'solar:text-field-broken' },
  signatory_block: { label: 'Closing & Signature', icon: 'solar:pen-new-square-broken' },
  enclosure: { label: 'Enclosure', icon: 'solar:paperclip-broken' },
  note: { label: 'Note', icon: 'solar:notification-unread-broken' },
  spacer: { label: 'Spacer', icon: 'solar:arrows-vertical-broken' },
}

export const blockLabel = (type) => BLOCK_META[type]?.label || type
export const blockIcon = (type) => BLOCK_META[type]?.icon || 'solar:widget-broken'

const TEXT_FIELD_ROWS = { body: 7, recipient: 4, enclosure: 2, note: 3 }

/** Fields whose text may carry placeholders — mirrors serializers.PLACEHOLDER_FIELDS. */
const PLACEHOLDER_FIELDS = {
  recipient: ['text'],
  subject: ['text'],
  salutation: ['text'],
  body: ['text'],
  enclosure: ['text'],
  note: ['text'],
  schedule_table: ['heading'],
  signatory_block: ['closing', 'company_line', 'name', 'designation'],
}

const PlaceholderMenu = ({ placeholders, onInsert }) => {
  const groups = useMemo(() => {
    const grouped = {}
    ;(placeholders || []).forEach((entry) => {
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
        style={{ maxHeight: '320px', overflowY: 'auto', minWidth: '280px' }}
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

/**
 * The schedule's columns, in the order they will print.
 *
 * Ordered rather than a checkbox set, unlike the application editor's field
 * pickers: the bank reads this table left to right and expects the shape it has
 * been receiving, so which columns appear is only half the decision.
 */
const ColumnPicker = ({ available, selected, onChange }) => {
  const chosen = selected || []
  const remaining = (available || []).filter((column) => !chosen.includes(column.key))
  const labelOf = (key) =>
    (available || []).find((column) => column.key === key)?.label || key

  const move = (index, delta) => {
    const target = index + delta
    if (target < 0 || target >= chosen.length) return
    const next = [...chosen]
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }

  return (
    <>
      <div className="d-flex flex-column gap-1 mb-2">
        {chosen.map((key, index) => (
          <div key={key} className="d-flex align-items-center gap-2 border rounded px-2 py-1">
            <span className="fs-13 flex-grow-1">{labelOf(key)}</span>
            <button
              type="button"
              className="btn btn-link btn-sm p-0 text-muted"
              disabled={index === 0}
              title="Move left"
              onClick={() => move(index, -1)}>
              <IconifyIcon icon="solar:alt-arrow-up-broken" />
            </button>
            <button
              type="button"
              className="btn btn-link btn-sm p-0 text-muted"
              disabled={index === chosen.length - 1}
              title="Move right"
              onClick={() => move(index, 1)}>
              <IconifyIcon icon="solar:alt-arrow-down-broken" />
            </button>
            <button
              type="button"
              className="btn btn-link btn-sm p-0 text-danger"
              title="Remove column"
              onClick={() => onChange(chosen.filter((entry) => entry !== key))}>
              <IconifyIcon icon="solar:close-circle-broken" />
            </button>
          </div>
        ))}
        {chosen.length === 0 && (
          <div className="alert alert-warning py-1 px-2 fs-12 mb-0">
            A schedule needs at least one column — this will not save as it stands.
          </div>
        )}
      </div>
      {remaining.length > 0 && (
        <Dropdown>
          <Dropdown.Toggle variant="outline-primary" size="sm" className="fs-12">
            <IconifyIcon icon="solar:add-square-broken" className="me-1" />
            Add column
          </Dropdown.Toggle>
          <Dropdown.Menu className="shadow-sm">
            {remaining.map((column) => (
              <Dropdown.Item
                key={column.key}
                className="fs-13"
                onClick={() => onChange([...chosen, column.key])}>
                {column.label}
              </Dropdown.Item>
            ))}
          </Dropdown.Menu>
        </Dropdown>
      )}
    </>
  )
}

const BankAdviceBlockForm = ({ block, onChange, catalogue }) => {
  const textareaRefs = useRef({})
  const [, forceRender] = useState(0)

  const placeholders = catalogue?.placeholders || []
  const scheduleColumns = catalogue?.schedule_columns || []
  const placeholderFields = PLACEHOLDER_FIELDS[block.type] || []

  const set = (key, value) => onChange({ ...block, [key]: value })

  /** Insert at the caret, not at the end — an author is usually mid-sentence. */
  const insertPlaceholder = (field, token) => {
    const element = textareaRefs.current[field]
    const current = block[field] || ''
    if (!element) {
      set(field, `${current}${token}`)
      return
    }
    const start = element.selectionStart ?? current.length
    const end = element.selectionEnd ?? current.length
    set(field, `${current.slice(0, start)}${token}${current.slice(end)}`)
    requestAnimationFrame(() => {
      element.focus()
      const caret = start + token.length
      element.setSelectionRange(caret, caret)
      forceRender((tick) => tick + 1)
    })
  }

  const textField = (field, label, help, rows) => (
    <Form.Group className="mb-2" key={field}>
      <div className="d-flex justify-content-between align-items-center mb-1">
        <Form.Label className="fs-13 fw-semibold mb-0">{label}</Form.Label>
        {placeholderFields.includes(field) && (
          <PlaceholderMenu
            placeholders={placeholders}
            onInsert={(token) => insertPlaceholder(field, token)}
          />
        )}
      </div>
      <Form.Control
        as="textarea"
        ref={(element) => { textareaRefs.current[field] = element }}
        rows={rows || TEXT_FIELD_ROWS[block.type] || 2}
        className="fs-13"
        value={block[field] || ''}
        onChange={(event) => set(field, event.target.value)}
      />
      {help && <Form.Text className="fs-12">{help}</Form.Text>}
    </Form.Group>
  )

  const line = (field, label, help) => (
    <Form.Group className="mb-2" key={field}>
      <Form.Label className="fs-13 fw-semibold">{label}</Form.Label>
      <Form.Control
        size="sm"
        className="fs-13"
        value={block[field] || ''}
        onChange={(event) => set(field, event.target.value)}
      />
      {help && <Form.Text className="fs-12">{help}</Form.Text>}
    </Form.Group>
  )

  const check = (field, label, help) => (
    <Form.Group className="mb-2" key={field}>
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
    case 'ref_date':
      return (
        <>
          {check('show_ref', 'Show the reference number',
            'The number the bank quotes back when it queries the letter.')}
          {line('ref_label', 'Reference label')}
          {check('show_date', 'Show the date')}
          {line('date_label', 'Date label')}
        </>
      )

    case 'recipient':
      return textField('text', 'Recipient',
        'One line per row — designation, bank, branch, city.')

    case 'subject':
      return (
        <>
          {textField('text', 'Subject line')}
          {check('underline', 'Underline the subject')}
        </>
      )

    case 'salutation':
      return textField('text', 'Salutation')

    case 'body':
      return textField('text', 'Instruction to the bank',
        'Separate paragraphs with a blank line. This is the sentence the bank acts on, so it must name the account to debit and the amount.')

    case 'enclosure':
      return textField('text', 'Enclosure line')

    case 'note':
      return textField('text', 'Note text')

    case 'schedule_table':
      return (
        <>
          {textField('heading', 'Table heading', null, 1)}
          <Form.Group className="mb-3">
            <Form.Label className="fs-13 fw-semibold">Columns, in print order</Form.Label>
            <ColumnPicker
              available={scheduleColumns}
              selected={block.columns}
              onChange={(next) => set('columns', next)}
            />
          </Form.Group>
          {check('group_by_location', 'One table per location',
            'Each site gets its own sub-table and subtotal, with a grand total underneath. What a bank wants when one letter covers several sites.')}
          {check('show_totals', 'Show the total row')}
        </>
      )

    case 'totals':
      return (
        <>
          {line('label', 'Total label')}
          {check('show_employee_count', 'Show the number of employees')}
        </>
      )

    case 'amount_in_words':
      return line('label', 'Label',
        'The words are generated from the total — this is only what precedes them.')

    case 'signatory_block':
      return (
        <>
          {textField('closing', 'Closing line', null, 1)}
          {textField('company_line', 'Company line',
            'Usually “Yours faithfully,” then the company name.', 2)}
          {textField('name', 'Signatory name', null, 1)}
          {textField('designation', 'Signatory designation', null, 1)}
          {check('show_rule', 'Draw a signature rule',
            'A bank will not act on an unsigned advice, so the space for the signature is part of the document.')}
        </>
      )

    case 'spacer':
      return (
        <Form.Group>
          <Form.Label className="fs-13 fw-semibold">Height</Form.Label>
          <InputGroup size="sm" style={{ maxWidth: '160px' }}>
            <Form.Control
              type="number"
              min={0}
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

export default BankAdviceBlockForm
