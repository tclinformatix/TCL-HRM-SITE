import React from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import EntityLink from '@/components/planning/EntityLink'
import AppButton from '@/components/ui/AppButton'

const ProjectItem = ({
  project,
  program,
  can,
  onDetach,
}) => {
  const code = project.project_code
  const name = project.project_name

  return (
    <div className="d-flex align-items-center justify-content-between border rounded px-2 py-1">
      <div className="d-flex align-items-center gap-2">
        <IconifyIcon icon="solar:case-round-broken" className="text-secondary" />
        <EntityLink type="project" id={code} label={name} plain />
        <span className="text-muted font-monospace small">{code}</span>
      </div>
      {can.update && (
        <AppButton
          variant="soft-danger"
          size="sm"
          icon="solar:link-broken-minimalistic-broken"
          title="Detach"
          onClick={() => onDetach(program, project)}
        />
      )}
    </div>
  )
}

export default ProjectItem
