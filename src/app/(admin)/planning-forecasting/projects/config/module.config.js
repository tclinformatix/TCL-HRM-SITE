import { FEATURE_KEYS, defineModuleConfig } from '@/core'
import { PLANNING_PROJECTS_BASE_PATH } from '../utils/projectsApi'

export const PLANNING_PROJECTS_CONFIG = defineModuleConfig(FEATURE_KEYS.PLANNING_PROGRAM, {
  title: 'Projects',
  subName: 'Planning & Forecasting',
  modelName: 'Project',
  basePath: '/planning-forecasting/projects',
  apiBasePath: PLANNING_PROJECTS_BASE_PATH,
  companyParamKey: 'company_id',
  rowKey: 'project_code',
  defaultPageSize: 20,
  bulkUpload: false,
  filterKeys: [],
  headerActions: [],
  listActions: [],
  recordLabel: (row) => row?.project_name || row?.project_code || 'Project',
  searchPlaceholder: 'Search by project code, project name...',
  emptyText: 'No projects found for this company.',
  selectCompanyText: 'Select a company to load projects.',
})

export default PLANNING_PROJECTS_CONFIG
