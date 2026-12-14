import React from 'react'
import { Card, CardBody, Collapse, Spinner } from 'react-bootstrap'
import { AppButton, IconifyIcon } from '@/core'
import ViewButton from '@/components/ui/buttons/ViewButton'
import EditButton from '@/components/ui/buttons/EditButton'
import DeleteButton from '@/components/ui/buttons/DeleteButton'
import StatusBadge from '@/components/planning/StatusBadge'
import RagChip from '@/components/planning/RagChip'
import AuditHistoryButton from '@/components/planning/AuditHistoryButton'
import { portfolioApi } from '../../../utils/structureApi'
import ProgramItem from './ProgramItem'

const PortfolioCard = ({
  portfolio,
  tree,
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
  const nodeKey = portfolio._nodeId || `pf:${portfolio.id}`
  const open = tree.isExpanded(nodeKey)
  const programs = tree.getChildNodes(nodeKey)
  const pageInfo = tree.getChildPagination(nodeKey)
  const programsLoading = tree.isLoading(nodeKey) || Boolean(pageInfo?.loading)
  const programsHasMore = Boolean(pageInfo?.hasMore)

  return (
    <Card className="border mb-2">
      <div className="d-flex align-items-center justify-content-between px-3 py-2">
        <div
          className="d-flex align-items-center gap-2"
          role="button"
          tabIndex={0}
          aria-expanded={open}
          onClick={() => tree.toggle(portfolio)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              tree.toggle(portfolio)
            }
          }}
        >
          <IconifyIcon
            icon={open ? 'solar:alt-arrow-down-broken' : 'solar:alt-arrow-right-broken'}
            className="text-muted"
          />
          <IconifyIcon icon="solar:folder-with-files-broken" className="text-primary" />
          <span className="fw-semibold">{portfolio.name}</span>
          <span className="text-muted font-monospace small">{portfolio.code}</span>
          <StatusBadge value={portfolio.status} status_display={portfolio.status_display} />
          <RagChip level={portfolio.health || 'not_planned'} />
        </div>
        <div className="d-flex gap-1">
          {can.view && <ViewButton onClick={() => onViewPortfolio(portfolio)} />}
          {can.view && (
            <AppButton
              variant="soft-success"
              size="sm"
              icon="solar:heart-pulse-broken"
              title="View Health"
              onClick={() => onViewHealth(portfolio)}
            />
          )}
          {can.update && (
            <AppButton
              variant="soft-primary"
              size="sm"
              icon="solar:add-circle-broken"
              title="Add Program"
              onClick={() => onAddProgram(String(portfolio.id))}
            />
          )}
          {can.update && <EditButton onClick={() => onEditPortfolio(portfolio)} />}
          {can.delete && <DeleteButton onClick={() => onDeletePortfolio(portfolio)} />}
          {can.view && (
            <AuditHistoryButton
              fetchData={() => portfolioApi.history(portfolio.id)}
              modelName="Portfolio"
              iconOnly
              show
            />
          )}
        </div>
      </div>
      <Collapse in={open}>
        <div>
          <CardBody className="pt-0">
            {programsLoading && programs.length === 0 ? (
              <div className="text-muted small ps-4 py-2">
                <Spinner size="sm" animation="border" className="me-2" />
                Loading programs…
              </div>
            ) : programs.length === 0 ? (
              <div className="text-muted small ps-4">No programs in this portfolio.</div>
            ) : (
              <>
                {programs.map((pg) => (
                  <ProgramItem
                    key={pg.id}
                    program={pg}
                    tree={tree}
                    can={can}
                    onAttach={onAttachProject}
                    onEdit={onEditProgram}
                    onDelete={onDeleteProgram}
                    onDetach={onDetachProject}
                  />
                ))}
                {programsHasMore && (
                  <div className="d-flex justify-content-center mt-2">
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      onClick={() => tree.loadMoreChildren(nodeKey)}
                      loading={programsLoading}
                    >
                      Load More Programs
                    </AppButton>
                  </div>
                )}
              </>
            )}
          </CardBody>
        </div>
      </Collapse>
    </Card>
  )
}

export default PortfolioCard
