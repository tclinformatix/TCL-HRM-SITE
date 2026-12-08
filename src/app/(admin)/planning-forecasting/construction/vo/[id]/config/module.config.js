import {
  DETAILS_ACTIONS,
  FEATURE_KEYS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { variationOrderApi } from '../../../utils/constructionApi';

export const VO_DETAIL_MODULE_CONFIG = defineModuleConfig(
  FEATURE_KEYS.CONSTRUCTION_VO,
  {
    title: 'Variation Order Details',
    subName: 'Planning & Forecasting',
    modelName: 'VariationOrder',
    signatoryModelName: 'VariationOrder',
    basePath: '/planning-forecasting/construction?tab=vo',
    detailsFallbackUrl: '/planning-forecasting/construction?tab=vo',
    apiBasePath: variationOrderApi.basePath,
    recordLabel: (r) => r?.vo_no || r?.title || 'Variation Order',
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
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
  }
);

export default VO_DETAIL_MODULE_CONFIG;
