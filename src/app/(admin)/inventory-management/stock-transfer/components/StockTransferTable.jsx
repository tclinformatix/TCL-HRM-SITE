'use client'

import React from 'react'
import { Card, CardHeader, CardBody } from 'react-bootstrap'
import TableView from '@/components/TableView'
import TableSearch from '@/components/TableSearch'
import PaginationBar from '@/components/PaginationBar'
import { useStockTransferTableConfig } from '../hooks/useStockTransferTableConfig'

const StockTransferTable = ({
  dataList = [],
  loading = false,
  emptyText = 'No records found.',
  can = {},
  onView,
  onHistory,
  onDelete,
  pagination,
  pageNo,
  pageSize,
  patchUrl,
  searchText = '',
  setSearchText,
  company,
}) => {
  const { columns, actions, searchPlaceholder } = useStockTransferTableConfig({ can, onView, onHistory, onDelete })

  return (
    <Card className="border mb-2">
      <CardHeader className="py-2 border-bottom">
        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
          <small className="text-muted">
            {company && !loading && (
              <>
                Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                <span className="fw-semibold text-dark">{pagination.totalPage}</span> -{' '}
                <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record
                {pagination.totalRecords !== 1 ? 's' : ''}
              </>
            )}
          </small>

          <TableSearch
            value={searchText}
            onChange={setSearchText}
            placeholder={searchPlaceholder}
            disabled={!company}
            width={320}
          />
        </div>
      </CardHeader>

      <CardBody className="p-0">
        <TableView
          data={dataList}
          columns={columns}
          actions={actions}
          loading={loading}
          emptyText={emptyText}
          onRowClick={onView}
          rowClassName="entity-list-row cursor-pointer"
        />

        {company && !loading && dataList.length > 0 && (
          <div className="p-3 border-top">
            <PaginationBar
              info={{
                currentPage: pagination.currentPage,
                totalPage: pagination.totalPage,
                previousPage: pageNo > 1 ? pageNo - 1 : null,
                nextPage: pageNo < pagination.totalPage ? pageNo + 1 : null,
                totalRecords: pagination.totalRecords,
              }}
              onPage={(p) => patchUrl({ page: String(p) })}
              pageSize={pageSize}
              onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
            />
          </div>
        )}
      </CardBody>
    </Card>
  )
}

export default StockTransferTable
