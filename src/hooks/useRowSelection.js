'use client'

import { useCallback, useMemo, useState } from 'react'

/**
 * Checkbox selection over a table page, for a bulk action that only some rows qualify for.
 *
 * Extracted from the shape the material-issue page arrived at, because the loan and advance
 * lists need exactly the same thing for bulk disburse and copying it a third time would mean
 * three places to fix the one part of this that is easy to get wrong:
 *
 * **Selections go stale.** Rows leave the page when it is paged or filtered, and a row can
 * stop qualifying while it is still ticked — a loan someone else disbursed from another tab is
 * no longer disbursable. `selectedIds` therefore never drives the action; `validIds` does, and
 * it is recomputed against what is actually on screen and still eligible. Acting on a stale id
 * is the failure mode that pays money out twice.
 *
 * Usage:
 *
 *     const selection = useRowSelection(loans, (row) => row.status === 'APPROVED')
 *     // selection.columnProps spreads straight into the table config hook
 *     // selection.validRows is what the bulk modal acts on
 */
const useRowSelection = (rows = [], isSelectable = () => true, idKey = 'id') => {
  const [selectedIds, setSelectedIds] = useState([])
  const [active, setActive] = useState(false)

  const selectableRows = useMemo(
    () => (rows || []).filter(isSelectable),
    [rows, isSelectable],
  )

  const validIds = useMemo(
    () => selectedIds.filter((id) => selectableRows.some((row) => row[idKey] === id)),
    [selectedIds, selectableRows, idKey],
  )

  const validRows = useMemo(
    () => selectableRows.filter((row) => validIds.includes(row[idKey])),
    [selectableRows, validIds, idKey],
  )

  const selectRow = useCallback((id, checked) => {
    setSelectedIds((prev) => (checked ? [...prev, id] : prev.filter((value) => value !== id)))
  }, [])

  const selectAll = useCallback((checked) => {
    setSelectedIds(checked ? selectableRows.map((row) => row[idKey]) : [])
  }, [selectableRows, idKey])

  const clear = useCallback(() => setSelectedIds([]), [])

  // Leaving selection mode clears the selection rather than hiding it. A tick nobody can see
  // is a tick nobody agreed to, and the next bulk action would inherit it.
  const toggle = useCallback(() => {
    setActive((prev) => !prev)
    setSelectedIds([])
  }, [])

  return {
    active,
    toggle,
    clear,
    selectedIds,
    validIds,
    validRows,
    selectableRows,
    isAllSelected: selectableRows.length > 0 && validIds.length === selectableRows.length,
    /** Spread into a table-config hook that renders the shared checkbox column. */
    columnProps: {
      selectedIds,
      onSelectRow: selectRow,
      onSelectAll: selectAll,
      isAllSelected: selectableRows.length > 0 && validIds.length === selectableRows.length,
      isSelectable,
    },
    /** Drop the checkbox column when selection mode is off. */
    filterColumns: (columns) =>
      active ? columns : columns.filter((column) => column.key !== 'checkbox'),
  }
}

export default useRowSelection
