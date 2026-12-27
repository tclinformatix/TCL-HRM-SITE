'use client';

import React from 'react';
import { Alert } from 'react-bootstrap';
import { SmartTableSection } from '@/core';

/** The table every tab shows, wired to its `useWorkspaceList`. */
export default function RepaymentTable({ list, companyId, busy = false, guideId, ...table }) {
  if (list.apiError) {
    return (
      <Alert variant="danger">{list.apiError.message || 'Failed to load this list.'}</Alert>
    );
  }
  return (
    <SmartTableSection
      data={list.rows}
      pagination={list.pagination}
      tableLoading={list.loading || busy}
      searchText={list.searchText}
      onSearchChange={list.setSearchText}
      pageSize={list.pageSize}
      onPageSizeChange={list.handlePageSizeChange}
      onPageChange={list.handlePageChange}
      company={companyId}
      isNavigation={false}
      guideId={guideId}
      {...table}
    />
  );
}
