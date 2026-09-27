'use client'

import { useCallback, useMemo, useState } from 'react'

/**
 * Checkbox selection that survives paging, with "select all N matching".
 *
 * `useRowSelection` deliberately forgets a tick once its row leaves the screen. That suits a
 * list whose action is only safe on what is visible; a server-paged list whose action the
 * server re-validates (disbursing refuses a paid or held salary, holding refuses a paid one)
 * needs the opposite — pick twelve people on page one and eight on page three, or everyone
 * who matches the filter, and act on all of them at once.
 *
 * The selected rows are kept whole (keyed by `idKey`), so the bulk action has their amounts
 * and names without refetching them. `selectAllMatching` asks `fetchAllMatching()` for every
 * row the current filters match — the same list, unpaged — and selects those.
 *
 * Returns the same `columnProps` / `selectedIds` / `isAllSelected` shape as
 * `useRowSelection`, so `makeSelectionColumn(selection)` wires it unchanged. The header
 * checkbox ticks and unticks the current page.
 */
const useCrossPageSelection = (pageRows = [], {
  idKey = 'id',
  isSelectable = () => true,
  fetchAllMatching,
} = {}) => {
  const [selected, setSelected] = useState(() => new Map())
  const [active, setActive] = useState(false)
  const [loadingAll, setLoadingAll] = useState(false)

  const selectablePage = useMemo(() => (pageRows || []).filter(isSelectable), [pageRows, isSelectable])

  const setRows = useCallback((rows, checked) => {
    setSelected((prev) => {
      const next = new Map(prev)
      rows.forEach((row) => {
        if (checked) next.set(row[idKey], row)
        else next.delete(row[idKey])
      })
      return next
    })
  }, [idKey])

  const onSelectRow = useCallback((id, checked) => {
    const row = selectablePage.find((r) => r[idKey] === id)
    if (row) setRows([row], checked)
  }, [selectablePage, idKey, setRows])

  const onSelectAll = useCallback((checked) => setRows(selectablePage, checked), [selectablePage, setRows])

  const selectAllMatching = useCallback(async () => {
    if (!fetchAllMatching) return
    setLoadingAll(true)
    try {
      const rows = (await fetchAllMatching()) || []
      setRows(rows.filter(isSelectable), true)
    } finally {
      setLoadingAll(false)
    }
  }, [fetchAllMatching, isSelectable, setRows])

  const clear = useCallback(() => setSelected(new Map()), [])

  // Leaving selection mode clears it: a tick nobody can see is a tick nobody agreed to.
  const toggle = useCallback(() => {
    setActive((prev) => !prev)
    setSelected(new Map())
  }, [])

  const selectedIds = useMemo(() => Array.from(selected.keys()), [selected])
  const rows = useMemo(() => Array.from(selected.values()), [selected])
  const pageAllSelected = selectablePage.length > 0
    && selectablePage.every((row) => selected.has(row[idKey]))

  return {
    active,
    toggle,
    clear,
    rows,
    count: selected.size,
    selectedIds,
    isSelected: (id) => selected.has(id),
    isAllSelected: pageAllSelected,
    pageAllSelected,
    selectAllMatching,
    loadingAll,
    columnProps: {
      selectedIds,
      onSelectRow,
      onSelectAll,
      isAllSelected: pageAllSelected,
      isSelectable,
    },
  }
}

export default useCrossPageSelection
