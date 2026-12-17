import { afterEach, describe, expect, it } from 'vitest'
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import useCrossPageSelection from '@/hooks/useCrossPageSelection'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

const people = (prefix, count) => Array.from({ length: count }, (_, i) => ({ id: `${prefix}${i + 1}` }))

let root
let selection

/** Calls the hook once; `selection` is what it last returned. */
const Harness = ({ rows, total, matchKey, all }) => {
  selection = useCrossPageSelection(rows, {
    matchKey, totalMatching: total, fetchAllMatching: async () => all,
  })
  return null
}

/** Show `rows` as the current page of a list of `total`, under the filter `key`. */
const show = async ({ rows, total = rows.length, key, all = rows }) => {
  root ??= createRoot(document.createElement('div'))
  await act(async () => root.render(createElement(Harness, { rows, total, matchKey: key, all })))
}

afterEach(async () => {
  await act(async () => root.unmount())
  root = null
})

describe('useCrossPageSelection', () => {
  it('does not take as many ticks as matches for everyone matching', async () => {
    const [a, b] = [people('A', 5), people('B', 5)]
    await show({ rows: a, key: 'a' })
    await act(async () => selection.columnProps.onSelectAll(true))
    expect(selection.allMatchingSelected).toBe(true)

    await show({ rows: b, key: 'b' })
    expect(selection.count).toBe(5)
    expect(selection.allMatchingSelected).toBe(false)

    await act(async () => selection.selectAllMatching())
    expect(selection.count).toBe(10)
    expect(selection.allMatchingSelected).toBe(true)
  })

  it('covers the pages not shown, until someone is unticked or the filter changes', async () => {
    const all = people('A', 5)
    const page = { rows: all.slice(0, 2), total: 5, all }
    await show({ ...page, key: 'a' })
    await act(async () => selection.columnProps.onSelectAll(true))
    expect(selection.allMatchingSelected).toBe(false)

    await act(async () => selection.selectAllMatching())
    expect(selection.allMatchingSelected).toBe(true)

    await show({ ...page, key: 'other' })
    expect(selection.allMatchingSelected).toBe(false)

    await show({ ...page, rows: all.slice(2, 4), key: 'a' })
    await act(async () => selection.columnProps.onSelectRow('A3', false))
    await show({ ...page, key: 'a' })
    expect(selection.pageAllSelected).toBe(true)
    expect(selection.allMatchingSelected).toBe(false)
  })

  it('ticks nobody when the filter changes while everyone is being read', async () => {
    let answer
    const all = new Promise((resolve) => { answer = resolve })
    await show({ rows: people('A', 2), total: 5, key: 'a', all })
    let selecting
    act(() => { selecting = selection.selectAllMatching() })

    await show({ rows: people('B', 2), key: 'b' })
    await act(async () => { answer(people('A', 5)); await selecting })

    expect(selection.count).toBe(0)
    expect(selection.loadingAll).toBe(false)
  })
})
