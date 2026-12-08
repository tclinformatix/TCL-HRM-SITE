import {
  DETAILS_ACTIONS,
  FEATURE_KEYS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { subcontractPackageApi } from '../../../utils/constructionApi';

export const PACKAGE_DETAIL_MODULE_CONFIG = defineModuleConfig(
  FEATURE_KEYS.CONSTRUCTION_CONTRACT,
  {
    title: 'Subcontract Package Details',
    subName: 'Planning & Forecasting',
    modelName: 'SubcontractPackage',
    basePath: '/planning-forecasting/construction?tab=subcontracts&sub_tab=packages',
    detailsFallbackUrl:
      '/planning-forecasting/construction?tab=subcontracts&sub_tab=packages',
    apiBasePath: subcontractPackageApi.basePath,
    recordLabel: (r) => r?.package_no || r?.title || 'Subcontract Package',
    detailsActions: [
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

export default PACKAGE_DETAIL_MODULE_CONFIG;
