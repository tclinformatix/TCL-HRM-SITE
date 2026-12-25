'use client'

import { Form } from 'react-bootstrap'

/**
 * The leading checkbox column for a table with a bulk action.
 *
 * A factory rather than a component because table columns here are plain objects with a
 * `render`, not elements. Pairs with `useRowSelection` — `makeSelectionColumn(selection)` is
 * the whole wiring.
 *
 * Rows that do not qualify for the bulk action render a dash instead of a disabled checkbox.
 * A disabled checkbox invites clicking and says nothing; `title` on the dash says why.
 */
export const makeSelectionColumn = (selection, { ineligibleTitle = '' } = {}) => ({
  key: 'checkbox',
  label: (
    <Form.Check
      type="checkbox"
      checked={selection.isAllSelected}
      onChange={(event) => selection.columnProps.onSelectAll(event.target.checked)}
      className="mb-0"
      aria-label="Select all eligible rows"
    />
  ),
  width: 40,
  onCellClick: (record, event) => {
    if (event.target.tagName?.toLowerCase() === 'input') return
    if (!selection.columnProps.isSelectable(record)) return
    const isChecked = selection.selectedIds.includes(record.id)
    selection.columnProps.onSelectRow(record.id, !isChecked)
  },
  render: (value, record) =>
    selection.columnProps.isSelectable(record) ? (
      <Form.Check
        type="checkbox"
        checked={selection.selectedIds.includes(record.id)}
        onChange={(event) => selection.columnProps.onSelectRow(record.id, event.target.checked)}
        onClick={(event) => event.stopPropagation()}
        className="mb-0"
      />
    ) : (
      <span className="text-muted" title={ineligibleTitle}>—</span>
    ),
})

export default makeSelectionColumn
