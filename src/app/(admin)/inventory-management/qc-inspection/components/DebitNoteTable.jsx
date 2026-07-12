'use client'

import React from 'react'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useDebitNoteTableConfig } from '../hooks/useDebitNoteTableConfig'

const DebitNoteTable = ({
  dataList = [],
  loading = false,
  emptyText = 'No records found.',
  can = {},
  onView,
  onHistory,
  pagination,
  pageNo,
  pageSize,
  patchUrl,
  searchText = '',
  setSearchText,
  company,
}) => {
  const { columns, actions, searchPlaceholder } = useDebitNoteTableConfig({
 onView,
onHistory 
})

  return (
    <SmartTableSection
      data={dataList}
      columns={columns}
      actions={actions}
      can={can}
      searchPlaceholder={searchPlaceholder}
      pagination={{
        currentPage: pagination.currentPage,
        totalPage: pagination.totalPage,
        previousPage: pageNo > 1 ? pageNo - 1 : null,
        nextPage: pageNo < pagination.totalPage ? pageNo + 1 : null,
        totalRecords: pagination.totalRecords,
      }}
      tableLoading={loading}
      searchText={searchText}
      onSearchChange={setSearchText}
      pageSize={pageSize}
      onPageSizeChange={(sz) => patchUrl({
 page_size: String(sz),
page: '1' 
})}
      onPageChange={(p) => patchUrl({ page: String(p) })}
      company={company}
      onRowClick={onView}
      emptyText={emptyText}
      selectCompanyText="Select A Company To Load Debit Notes."
    />
  )
}

export default DebitNoteTable
