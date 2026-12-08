import React from 'react'
import { Collapse, Spinner } from 'react-bootstrap'
import { AppButton, IconifyIcon } from '@/core'
import EditButton from '@/components/ui/buttons/EditButton'
import DeleteButton from '@/components/ui/buttons/DeleteButton'
import StatusBadge from '@/components/planning/StatusBadge'
import AuditHistoryButton from '@/components/planning/AuditHistoryButton'
import { programApi } from '../../../utils/structureApi'
import ProjectItem from './ProjectItem'

const ProgramItem = ({
  program,
  tree,
  can,
  onAttach,
  onEdit,
  onDelete,
  onDetach,
}) => {
  const nodeKey = program._nodeId || `pg:${program.id}`
  const open = tree.isExpanded(nodeKey)
  const projects = tree.getChildNodes(nodeKey)
  const projectsLoading = tree.isLoading(nodeKey)

  return (
    <div className="border rounded mb-2">
      <div className="d-flex align-items-center justify-content-between px-3 py-2 bg-light-subtle">
        <div
          className="d-flex align-items-center gap-2"
          role="button"
          tabIndex={0}
          aria-expanded={open}
          onClick={() => tree.toggle(program)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              tree.toggle(program)
            }
          }}
        >
          <IconifyIcon
            icon={open ? 'solar:alt-arrow-down-broken' : 'solar:alt-arrow-right-broken'}
            className="text-muted"
          />
          <IconifyIcon icon="solar:folder-broken" className="text-info" />
          <span className="fw-medium fs-13">{program.name}</span>
          <span className="text-muted font-monospace small">{program.code}</span>
          <StatusBadge value={program.status} status_display={program.status_display} />
        </div>
        <div className="d-flex gap-1">
          {can.update && (
            <AppButton
              variant="soft-primary"
              size="sm"
              icon="solar:link-broken"
              title="Attach Project"
              onClick={() => onAttach(program)}
            />
          )}
          {can.update && <EditButton onClick={() => onEdit(program)} />}
          {can.delete && <DeleteButton onClick={() => onDelete(program)} />}
          {can.view && (
            <AuditHistoryButton
              fetchData={() => programApi.history(program.id)}
              modelName="Program"
              iconOnly
              show
            />
          )}
        </div>
      </div>
      <Collapse in={open}>
        <div>
          <div className="px-3 py-2">
            {projectsLoading ? (
              <div className="text-muted small">
                <Spinner size="sm" animation="border" className="me-2" />
                Loading projects…
              </div>
            ) : projects.length === 0 ? (
              <div className="text-muted small">No projects attached.</div>
            ) : (
              <div className="d-flex flex-column gap-1">
                {projects.map((proj) => (
                  <ProjectItem
                    key={proj.project_code}
                    project={proj}
                    program={program}
                    can={can}
                    onDetach={onDetach}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </Collapse>
    </div>
  )
}

export default ProgramItem
