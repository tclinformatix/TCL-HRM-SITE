import {
  DETAILS_ACTIONS,
  FEATURE_KEYS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { wipReliefApi } from '../../../utils/wipApi';

export const WIP_RELIEF_DETAIL_MODULE_CONFIG = defineModuleConfig(
  FEATURE_KEYS.CONSTRUCTION_WIP,
  {
    title: 'Relief Document Details',
    subName: 'Planning & Forecasting',
    modelName: 'WIPReliefDocument',
    signatoryModelName: 'WIPReliefDocument',
    basePath: '/planning-forecasting/construction?tab=wip&sub_tab=relief',
    detailsFallbackUrl:
      '/planning-forecasting/construction?tab=wip&sub_tab=relief',
    apiBasePath: wipReliefApi.basePath,
    recordLabel: (r) => r?.relief_no || 'WIP Relief Document',
    detailsActions: [
      DETAILS_ACTIONS.SUBMIT,
      DETAILS_ACTIONS.REVERSE,
      DETAILS_ACTIONS.EDIT,
      DETAILS_ACTIONS.DELETE,
      DETAILS_ACTIONS.HISTORY,
    ],
    detailsPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.DELETE,
      PERMISSIONS.REVERSE,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
  }
);

export default WIP_RELIEF_DETAIL_MODULE_CONFIG;
