'use client'

import React from 'react'
import PortfolioCard from './PortfolioCard'
import PaginationBar from '@/components/table/PaginationBar'

const PortfoliosList = ({
  portfolios,
  portfolioPagination,
  pageSize,
  patchUrl,
  expandedPortfolios,
  onTogglePortfolio,
  programsByPortfolio,
  expandedPrograms,
  onToggleProgram,
  programDetails,
  can,
  onViewPortfolio,
  onViewHealth,
  onAddProgram,
  onEditPortfolio,
  onDeletePortfolio,
  onAttachProject,
  onEditProgram,
  onDeleteProgram,
  onDetachProject,
}) => {
  return (
    <>
      {portfolios.map((pf) => (
        <PortfolioCard
          key={pf.id}
          portfolio={pf}
          expanded={expandedPortfolios}
          onToggle={onTogglePortfolio}
          programs={programsByPortfolio[String(pf.id)] || []}
          expandedPrograms={expandedPrograms}
          onToggleProgram={onToggleProgram}
          programDetails={programDetails}
          can={can}
          onViewPortfolio={onViewPortfolio}
          onViewHealth={onViewHealth}
          onAddProgram={onAddProgram}
          onEditPortfolio={onEditPortfolio}
          onDeletePortfolio={onDeletePortfolio}
          onAttachProject={onAttachProject}
          onEditProgram={onEditProgram}
          onDeleteProgram={onDeleteProgram}
          onDetachProject={onDetachProject}
        />
      ))}

      {portfolios.length > 0 && (
        <div className="mt-3 mb-0 d-flex align-items-center justify-content-between flex-wrap gap-2">
          <small className="text-muted">
            Page <span className="fw-semibold text-dark">{portfolioPagination.currentPage}</span> of{' '}
            <span className="fw-semibold text-dark">{portfolioPagination.totalPage}</span>
          </small>
          <PaginationBar
            info={portfolioPagination}
            onPage={(p) => patchUrl({ page: String(p) })}
            pageSize={pageSize}
            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
            compact
          />
        </div>
      )}
    </>
  )
}

export default PortfoliosList
