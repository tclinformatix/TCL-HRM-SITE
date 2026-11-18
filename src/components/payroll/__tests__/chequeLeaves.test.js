import { describe, expect, it } from 'vitest'

import {
  assignLeaves,
  defaultLeafIds,
  leafLabel,
  leafSelectionError,
  toggleLeaf,
} from '../chequeLeaves'

const leaves = [
  { id: 11, label: '1001' },
  { id: 12, label: '1002' },
  { id: 13, label: '1003' },
  { id: 14, label: '1004' },
]

describe('defaultLeafIds', () => {
  it('opens on the next free pages', () => {
    expect(defaultLeafIds(leaves, 2)).toEqual(['11', '12'])
  })

  it('is empty for no cheques or no book', () => {
    expect(defaultLeafIds(leaves, 0)).toEqual([])
    expect(defaultLeafIds(null, 3)).toEqual([])
  })

  it('never offers more pages than the book has', () => {
    expect(defaultLeafIds(leaves, 9)).toHaveLength(4)
  })
})

describe('assignLeaves', () => {
  const employees = [{ id: 'E1' }, { id: 'E2' }]

  it('hands out pages in batch order', () => {
    expect(assignLeaves(employees, ['11', '12'])).toEqual({ E1: '11', E2: '12' })
  })

  it('orders the chosen pages by page number, not by click order', () => {
    expect(assignLeaves(employees, ['14', '12'], leaves)).toEqual({ E1: '12', E2: '14' })
  })

  it('leaves out anyone without a page', () => {
    expect(assignLeaves(employees, ['11'])).toEqual({ E1: '11' })
  })
})

describe('leafSelectionError', () => {
  it('needs exactly one page per cheque', () => {
    expect(leafSelectionError(['11'], 2)).toMatch(/exactly 2/)
    expect(leafSelectionError(['11', '12', '13'], 2)).toMatch(/exactly 2/)
    expect(leafSelectionError(['11', '12'], 2)).toBeNull()
  })

  it('says when the book is too short', () => {
    expect(leafSelectionError([], 5, 3)).toMatch(/only 3 free page/)
  })

  it('has nothing to say when no cheques are written', () => {
    expect(leafSelectionError([], 0)).toBeNull()
  })
})

describe('toggleLeaf', () => {
  it('adds and removes a page', () => {
    expect(toggleLeaf(['11'], 12, 3)).toEqual(['11', '12'])
    expect(toggleLeaf(['11', '12'], '11', 3)).toEqual(['12'])
  })

  it('does not grow past the number of cheques', () => {
    expect(toggleLeaf(['11', '12'], 13, 2)).toEqual(['11', '12'])
  })
})

describe('leafLabel', () => {
  it('names the page', () => {
    expect(leafLabel(leaves, '13')).toBe('1003')
    expect(leafLabel(leaves, 'nope')).toBe('')
  })
})
