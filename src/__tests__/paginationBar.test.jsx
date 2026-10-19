import React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'

// Mock IconifyIcon
vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: () => <span data-testid="icon" />,
}))

// Mock UniversalSearchableDropdown
vi.mock('@/components/form/UniversalSearchableDropdown', () => ({
  default: ({ value }) => <div data-testid="dropdown">{value}</div>,
}))

import PaginationBar from '@/components/table/PaginationBar'

describe('PaginationBar Responsive Mobile and Desktop Layout', () => {
  const dummyInfo = {
    currentPage: 2,
    totalPage: 5,
    pageSize: 20,
  }

  it('renders both mobile indicator and desktop numbered buttons with responsive classes', () => {
    const html = renderToStaticMarkup(
      <PaginationBar
        info={dummyInfo}
        onPage={() => {}}
        pageSize={20}
        onPageSizeChange={() => {}}
      />
    )

    // Check that mobile indicator is rendered with d-sm-none so it only displays on mobile
    expect(html).toContain('d-sm-none')
    expect(html).toContain('<span class="fw-semibold text-primary font-monospace">2</span> of <span class="fw-semibold text-body font-monospace">5</span>')

    // Check that desktop numbered pagination buttons have d-none d-sm-inline-block
    expect(html).toContain('d-none d-sm-inline-block')
    expect(html).toContain('page-item')

    // Check dropdown for page size
    expect(html).toContain('data-testid="dropdown"')
  })

  it('handles single page properly', () => {
    const singlePageInfo = {
      currentPage: 1,
      totalPage: 1,
      pageSize: 20,
    }

    const html = renderToStaticMarkup(
      <PaginationBar
        info={singlePageInfo}
        onPage={() => {}}
      />
    )

    expect(html).toContain('<span class="fw-semibold text-primary font-monospace">1</span> of <span class="fw-semibold text-body font-monospace">1</span>')
  })
})
