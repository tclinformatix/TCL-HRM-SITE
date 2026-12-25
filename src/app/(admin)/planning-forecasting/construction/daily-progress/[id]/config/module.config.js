import {
  DETAILS_ACTIONS,
  FEATURE_KEYS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { dprApi } from '../../../_features/site/utils/siteApi';

export const DPR_DETAIL_MODULE_CONFIG = defineModuleConfig(
  FEATURE_KEYS.CONSTRUCTION_SITE,
  {
    title: 'DPR Details',
    subName: 'Planning & Forecasting',
    modelName: 'DailyProgressReport',
    basePath: '/planning-forecasting/construction?tab=site&sub_tab=dpr',
    detailsFallbackUrl:
      '/planning-forecasting/construction?tab=site&sub_tab=dpr',
    apiBasePath: dprApi.basePath,
    recordLabel: (r) => r?.report_date || 'Daily Progress Report',
    detailsActions: [
      DETAILS_ACTIONS.SUBMIT,
      DETAILS_ACTIONS.APPROVE,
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

export default DPR_DETAIL_MODULE_CONFIG;
