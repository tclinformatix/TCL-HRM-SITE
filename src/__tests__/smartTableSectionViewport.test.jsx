import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

// Mock next/navigation
vi.mock('next/navigation', () => ({
  usePathname: () => '/test-page',
}));

// Mock useUrlFilter
vi.mock('@/core/hooks/useUrlFilter', () => ({
  default: () => vi.fn(),
}));

// Mock IconifyIcon
vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: () => <span data-testid="icon" />,
}));

// Mock TableView
vi.mock('@/components/table/TableView', () => ({
  default: () => <div data-testid="table-view" />,
}));

// Mock TableSearch
vi.mock('@/components/table/TableSearch', () => ({
  default: () => <div data-testid="table-search" />,
}));

// Mock PaginationBar
vi.mock('@/components/table/PaginationBar', () => ({
  default: () => <div data-testid="pagination-bar" />,
}));

import SmartTableSection from '@/components/table/SmartTableSection';

describe('SmartTableSection Viewport-Locked Mode', () => {
  const dummyData = [{ id: 1, name: 'Record 1' }, { id: 2, name: 'Record 2' }];
  const dummyPagination = {
    currentPage: 1,
    totalPage: 2,
    totalRecords: 2,
    pageSize: 20,
  };

  it('renders standard layout without viewport-locked classes by default', () => {
    const html = renderToStaticMarkup(
      <SmartTableSection
        data={dummyData}
        columns={[{ key: 'name', label: 'Name' }]}
        pagination={dummyPagination}
        viewportLocked={false}
      />
    );

    expect(html).not.toContain('smart-table-viewport-card');
    expect(html).not.toContain('smart-table-scroll-container');
    expect(html).not.toContain('smart-table-pagination-row');
  });

  it('renders viewport-locked classes when viewportLocked={true}', () => {
    const html = renderToStaticMarkup(
      <SmartTableSection
        data={dummyData}
        columns={[{ key: 'name', label: 'Name' }]}
        pagination={dummyPagination}
        viewportLocked={true}
      />
    );

    expect(html).toContain('smart-table-viewport-card');
    expect(html).toContain('smart-table-card-body');
    expect(html).toContain('smart-table-scroll-container');
    expect(html).toContain('smart-table-pagination-row');
  });

  it('renders subHeader and cardBody directly without collapse wrapper when collapsible is false', () => {
    const html = renderToStaticMarkup(
      <SmartTableSection
        data={dummyData}
        columns={[{ key: 'name', label: 'Name' }]}
        pagination={dummyPagination}
        viewportLocked={true}
        collapsible={false}
      />
    );

    // subHeader card-header must be a direct child without collapse container
    expect(html).not.toContain('collapse');
    expect(html).toContain('card-header');
    expect(html).toContain('smart-table-card-body');
  });
});

