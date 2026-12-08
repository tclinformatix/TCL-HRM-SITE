'use client'

import { CrudListPage, useCrudList } from '@/core'
import { projectsApi } from './utils/projectsApi'
import { PLANNING_PROJECTS_CONFIG } from './config/module.config'
import { useProjectTableConfig } from './hooks/useProjectTableConfig'

export default function ProjectsExplorerPage() {
  const crud = useCrudList(PLANNING_PROJECTS_CONFIG, projectsApi)
  const { columns, actions } = useProjectTableConfig({ onView: crud.handleView })

  return (
    <CrudListPage
      config={PLANNING_PROJECTS_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      canCreate={false}
    />
  )
}
