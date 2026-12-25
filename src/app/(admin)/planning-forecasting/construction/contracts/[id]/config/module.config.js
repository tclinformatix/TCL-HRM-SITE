import {
  DETAILS_ACTIONS,
  FEATURE_KEYS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { contractApi } from '../../../utils/constructionApi';

export const CONTRACT_DETAIL_MODULE_CONFIG = defineModuleConfig(
  FEATURE_KEYS.CONSTRUCTION_CONTRACT,
  {
    title: 'Contract Details',
    subName: 'Planning & Forecasting',
    modelName: 'Contract',
    signatoryModelName: 'Contract',
    basePath: '/planning-forecasting/construction?tab=contracts',
    detailsFallbackUrl: '/planning-forecasting/construction?tab=contracts',
    apiBasePath: contractApi.basePath,
    recordLabel: (r) => r?.contract_no || r?.title || 'Contract',
    detailsActions: [
      DETAILS_ACTIONS.SUBMIT,
      DETAILS_ACTIONS.EDIT,
      DETAILS_ACTIONS.DELETE,
      DETAILS_ACTIONS.HISTORY,
    ],
    detailsPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.DELETE,
      PERMISSIONS.APPROVE,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
  }
);

export default CONTRACT_DETAIL_MODULE_CONFIG;
