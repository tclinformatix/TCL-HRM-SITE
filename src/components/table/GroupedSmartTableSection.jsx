'use client'

import { useState } from 'react'
import { Card, CardBody, CardHeader, Badge, Collapse } from 'react-bootstrap'
import TableSearch from '@/components/table/TableSearch'
import PaginationBar from '@/components/table/PaginationBar'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const GroupedSmartTableSection = ({
  sections = {},
  renderSectionTable,
  labelMap = {},
  pagination = {
 currentPage: 1,
totalPage: 1,
totalRecords: 0 
},
  tableLoading = false,
  searchPlaceholder = 'Search...',
  searchText = '',
  onSearchChange,
  pageSize = 20,
  onPageSizeChange = () => {},
  onPageChange = () => {},
  company = '',
  emptyText = 'No records found.',
  selectCompanyText = 'Select a company to load records.',
  searchWidth = 320,
  pageTotalComponent = null,
}) => {
  const [collapsedSections, setCollapsedSections] = useState(new Set())

  const toggleSection = (key) => {
    setCollapsedSections((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const sectionEntries = Object.entries(sections)

  return (
    <Card className="mb-3 border-0 shadow-sm animate__animated animate__fadeIn">
      <CardHeader className="py-2 border-bottom bg-transparent">
        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
          <span className="d-flex align-items-center gap-2 fw-semibold text-body-emphasis">
            <IconifyIcon icon="solar:clipboard-list-broken" className="fs-18 text-primary" />
            Budget Items
            <Badge bg="primary" className="badge-soft-primary border border-primary border-opacity-25 fs-12 fw-normal">
              {pagination.totalRecords} record{pagination.totalRecords !== 1 ? 's' : ''}
            </Badge>
          </span>

          {onSearchChange && (
            <TableSearch
              value={searchText}
              onChange={onSearchChange}
              placeholder={searchPlaceholder}
              disabled={!company}
              width={searchWidth}
            />
          )}
        </div>
      </CardHeader>

      <CardBody className="p-0">
        {tableLoading && (
          <div className="text-center py-4">
            <div className="spinner-border spinner-border-sm text-muted me-2" role="status" />
            <small className="text-muted">Loading…</small>
          </div>
        )}

        {!tableLoading && sectionEntries.length === 0 && (
          <div className="text-center py-5 text-muted">
            <IconifyIcon icon="solar:clipboard-remove-broken" className="fs-2 mb-2 d-block mx-auto" />
            {company ? emptyText : selectCompanyText}
          </div>
        )}

        {!tableLoading &&
          sectionEntries.map(([typeKey, typeData]) => {
            const itemCount = typeData.categories?.reduce((a, c) => a + (c.data?.length || 0), 0) || 0
            const isCollapsed = collapsedSections.has(typeKey)
            return (
              <div key={typeKey} className="border-top">
                <div
                  className="px-3 py-2 bg-light d-flex align-items-center gap-2"
                  onClick={() => toggleSection(typeKey)}
                  style={{
 cursor: 'pointer',
userSelect: 'none' 
}}
                >
                  <IconifyIcon
                    icon={isCollapsed ? 'solar:alt-arrow-right-bold' : 'solar:alt-arrow-down-bold'}
                    className="text-muted"
                    style={{ fontSize: '0.85rem' }}
                  />
                  <IconifyIcon icon="solar:layers-minimalistic-broken" className="text-muted" />
                  <span className="fw-semibold text-dark" style={{ fontSize: 13 }}>
                    {labelMap[typeKey] || typeKey}
                  </span>
                  <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal" style={{ fontSize: 12 }}>
                    {itemCount} item{itemCount !== 1 ? 's' : ''}
                  </Badge>
                </div>
                <Collapse in={!isCollapsed}>
                  <div>
                    {renderSectionTable(typeKey, typeData)}
                  </div>
                </Collapse>
              </div>
            )
          })}

        {/* Page Total Component */}
        {!tableLoading && pageTotalComponent}

        {/* Pagination */}
        {company && (
          <div className="px-2 px-sm-3 pb-3 pt-2 d-flex align-items-center justify-content-center justify-content-sm-between flex-wrap gap-3 gap-sm-2">
            <div className="bg-light border border-light-subtle rounded-pill px-3 py-1 text-muted fs-12 d-inline-flex align-items-center gap-1">
              <span>Page</span>
              <span className="fw-semibold text-primary font-monospace">{pagination.currentPage}</span>
              <span className="text-muted">of</span>
              <span className="fw-semibold text-dark font-monospace">{pagination.totalPage}</span>
            </div>
            <PaginationBar
              info={pagination}
              onPage={onPageChange}
              pageSize={pageSize}
              onPageSizeChange={onPageSizeChange}
              disabled={tableLoading}
            />
          </div>
        )}
      </CardBody>
    </Card>
  )
}

export default GroupedSmartTableSection
