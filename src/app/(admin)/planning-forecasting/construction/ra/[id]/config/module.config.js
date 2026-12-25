import {
  DETAILS_ACTIONS,
  FEATURE_KEYS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { raBillApi } from '../../../utils/constructionApi';

export const RA_DETAIL_MODULE_CONFIG = defineModuleConfig(
  FEATURE_KEYS.CONSTRUCTION_BILLING,
  {
    title: 'Subcontractor RA Details',
    subName: 'Planning & Forecasting',
    modelName: 'SubcontractorRABill',
    signatoryModelName: 'SubcontractorRABill',
    basePath: '/planning-forecasting/construction?tab=billing&sub_tab=ra',
    detailsFallbackUrl: '/planning-forecasting/construction?tab=billing&sub_tab=ra',
    apiBasePath: raBillApi.basePath,
    recordLabel: (r) => r?.ra_no || 'Subcontractor RA Bill',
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
      PERMISSIONS.CERTIFY,
      PERMISSIONS.POST,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
  }
);

export default RA_DETAIL_MODULE_CONFIG;
