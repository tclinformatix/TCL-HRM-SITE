import {
  DETAILS_ACTIONS,
  FEATURE_KEYS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { revenueRecognitionApi } from '../../../utils/constructionApi';

export const REVREC_DETAIL_MODULE_CONFIG = defineModuleConfig(
  FEATURE_KEYS.CONSTRUCTION_BILLING,
  {
    title: 'POC Revenue Details',
    subName: 'Planning & Forecasting',
    modelName: 'RevenueRecognitionRun',
    basePath: '/planning-forecasting/construction?tab=billing&sub_tab=revrec',
    detailsFallbackUrl:
      '/planning-forecasting/construction?tab=billing&sub_tab=revrec',
    apiBasePath: revenueRecognitionApi.basePath,
    recordLabel: (r) => r?.run_no || 'Revenue Recognition Run',
    detailsActions: [
      DETAILS_ACTIONS.POST,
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
      PERMISSIONS.POST,
      PERMISSIONS.REVERSE,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
  }
);

export default REVREC_DETAIL_MODULE_CONFIG;
