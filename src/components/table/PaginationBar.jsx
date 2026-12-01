import React, { useMemo } from 'react'
import { Pagination } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

import { scrollTableToTop } from '@/utils/scrollUtils'

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50, 100, 500, 1000, 2000]

const PaginationBar = ({
  info,
  pagination,
  onPage,
  onPageChange,
  pageSize,
  onPageSizeChange,
  pageSizeOptions = PAGE_SIZE_OPTIONS,
  disabled = false,
  compact = false,
}) => {
  const effectiveInfo = info || pagination || {}
  const handlePage = onPage || onPageChange
  const currentPage = Number(effectiveInfo?.currentPage ?? effectiveInfo?.current_page ?? 1)
  const totalPage = Number(effectiveInfo?.totalPage ?? effectiveInfo?.total_pages ?? 1)
  const previousPage = effectiveInfo?.previousPage ?? effectiveInfo?.previous ?? (currentPage > 1 ? currentPage - 1 : null)
  const nextPage = effectiveInfo?.nextPage ?? effectiveInfo?.next ?? (currentPage < totalPage ? currentPage + 1 : null)
  const effectivePageSize = pageSize || effectiveInfo?.pageSize || effectiveInfo?.page_size || 10
  const pages = Array.from({ length: totalPage }, (_, i) => i + 1).filter((p) => p !== 1 && p !== totalPage && Math.abs(p - currentPage) <= 2)

  const dropdownOptions = useMemo(() => {
    return pageSizeOptions.map((opt) => ({
      label: String(opt),
      value: opt,
    }))
  }, [pageSizeOptions])

  const handlePageClick = (p) => {
    if (disabled || p === currentPage || p < 1 || p > totalPage) return
    // 1. First trigger the page transition
    handlePage?.(p)

    // 2. Then reliably scroll up after page transition begins
    scrollTableToTop('.smart-table-section-animate, .table-responsive, .card')
  }

  const handlePageSizeSelect = (newSize) => {
    if (disabled || !onPageSizeChange) return
    onPageSizeChange(Number(newSize))
    scrollTableToTop('.smart-table-section-animate, .table-responsive, .card')
  }

  return (
    <div className={`d-flex align-items-center ${onPageSizeChange ? 'justify-content-between' : 'justify-content-end'} justify-content-sm-end w-100 w-sm-auto flex-nowrap gap-2 gap-sm-3 ${compact ? 'py-0' : 'py-1 py-sm-2'}`}>
      {onPageSizeChange && (
        <div className="d-flex align-items-center gap-1 gap-sm-2 flex-shrink-0">
          <span className={`text-muted text-nowrap d-none d-sm-inline ${compact ? 'fs-12' : 'fs-13'}`}>Rows per page:</span>
          <UniversalSearchableDropdown
            size="sm"
            compact={compact}
            style={{ width: '74px', minHeight: compact ? '28px' : '31px' }}
            menuWidth="trigger"
            options={dropdownOptions}
            value={pageSize}
            onChange={(e) => handlePageSizeSelect(e.target.value)}
            disabled={disabled}
            showIcon={false}
            searchable={false}
            isClearable={false}
            textAlign="center"
          />
        </div>
      )}
      <Pagination className="pagination-rounded d-flex justify-content-end align-items-center mb-0 flex-shrink-0" size="sm">
        <Pagination.Prev disabled={!previousPage || disabled} onClick={() => handlePageClick(currentPage - 1)}>
          <IconifyIcon icon="solar:alt-arrow-left-broken" className="fs-16" />
        </Pagination.Prev>

        {/* Mobile-only compact page indicator: cleanly communicates current page and total page count on touch screens without wrapping */}
        <li className="page-item d-sm-none user-select-none d-flex align-items-center px-1">
          <span className="badge bg-body-tertiary text-body border rounded-pill px-2 py-1 fs-12 fw-normal text-nowrap">
            Page <span className="fw-semibold text-primary font-monospace">{currentPage}</span> of{' '}
            <span className="fw-semibold text-body font-monospace">{totalPage}</span>
          </span>
        </li>

        {/* Desktop-only numbered pagination buttons */}
        <Pagination.Item
          active={currentPage === 1}
          onClick={() => handlePageClick(1)}
          className="d-none d-sm-inline-block"
        >
          1
        </Pagination.Item>
        {currentPage > 4 && <Pagination.Ellipsis disabled className="d-none d-sm-inline-block" />}
        {pages.map((p) => (
          <Pagination.Item
            key={p}
            active={currentPage === p}
            onClick={() => handlePageClick(p)}
            className="d-none d-sm-inline-block"
          >
            {p}
          </Pagination.Item>
        ))}
        {currentPage + 2 < totalPage - 1 && <Pagination.Ellipsis disabled className="d-none d-sm-inline-block" />}
        {totalPage > 1 && (
          <Pagination.Item
            active={currentPage === totalPage}
            onClick={() => handlePageClick(totalPage)}
            className="d-none d-sm-inline-block"
          >
            {totalPage}
          </Pagination.Item>
        )}

        <Pagination.Next disabled={!nextPage || disabled} onClick={() => handlePageClick(currentPage + 1)}>
          <IconifyIcon icon="solar:alt-arrow-right-broken" className="fs-16" />
        </Pagination.Next>
      </Pagination>
    </div>
  )
}

export default PaginationBar
