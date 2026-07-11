import React from 'react'
import { Collapse, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import StatusBadge from '@/components/planning/StatusBadge'
import ProjectItem from './ProjectItem'

const ProgramItem = ({
  program,
  expanded,
  onToggle,
  programDetails,
  can,
  onAttach,
  onEdit,
  onDelete,
  onDetach,
}) => {
  const det = programDetails[program.id]
  const open = !!expanded[program.id]

  return (
    <div className="border rounded mb-2">
      <div className="d-flex align-items-center justify-content-between px-3 py-2 bg-light-subtle">
        <div className="d-flex align-items-center gap-2" role="button" onClick={() => onToggle(program.id)}>
          <IconifyIcon icon={open ? 'solar:alt-arrow-down-broken' : 'solar:alt-arrow-right-broken'} className="text-muted" />
          <IconifyIcon icon="solar:folder-broken" className="text-info" />
          <span className="fw-medium fs-13">{program.name}</span>
          <span className="text-muted font-monospace small">{program.code}</span>
          <StatusBadge value={program.status} status_display={program.status_display} />
        </div>
        <div className="d-flex gap-1">
          {can.update && <AppButton variant="soft-primary" size="sm" icon="solar:link-broken" title="Attach Project" onClick={() => onAttach(program)} />}
          {can.update && <AppButton variant="soft-secondary" size="sm" icon="solar:pen-2-broken" title="Edit" onClick={() => onEdit(program)} />}
          {can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" title="Delete" onClick={() => onDelete('program', program)} />}
        </div>
      </div>
      <Collapse in={open}>
        <div>
          <div className="px-3 py-2">
            {det?.loading ? (
              <div className="text-muted small"><Spinner size="sm" animation="border" className="me-2" />Loading projects…</div>
            ) : (det?.projects || []).length === 0 ? (
              <div className="text-muted small">No projects attached.</div>
            ) : (
              <div className="d-flex flex-column gap-1">
                {det.projects.map((proj) => (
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
