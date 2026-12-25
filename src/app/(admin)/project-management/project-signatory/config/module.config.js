import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
} from '@/core';
import { PROJECT_SIGNATORY_BASE_PATH } from '../utils/projectSignatoryApi';

export const PROJECT_SIGNATORY_CONFIG = defineModuleConfig(
  FEATURE_KEYS.PROJECT_SIGNATORY,
  {
    title: 'Project Signatory',
    subName: 'Project Management',
    modelName: 'Project Signatory Layer',
    apiBasePath: PROJECT_SIGNATORY_BASE_PATH,
    hasDetailsPage: false,
    recordLabel: (row) => row?.name || `Signatory Layer #${row?.layer_number ?? row?.id ?? ''}`,
    bulkUpload: false,
    defaultPageSize: 20,
    filterKeys: ['erp_pm_signatory_project'],
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [
      LIST_ACTIONS.VIEW,
      LIST_ACTIONS.EDIT,
      LIST_ACTIONS.DELETE,
      LIST_ACTIONS.HISTORY,
    ],
    searchPlaceholder: 'Search by layer name…',
    emptyText: 'No Signatory Layers Found.',
    guideId: 'project-signatory',
  }
);

export default PROJECT_SIGNATORY_CONFIG;
