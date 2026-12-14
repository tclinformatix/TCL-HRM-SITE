import {
  DETAILS_ACTIONS,
  FEATURE_KEYS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { ipcApi } from '../../../utils/constructionApi';

export const IPC_DETAIL_MODULE_CONFIG = defineModuleConfig(
  FEATURE_KEYS.CONSTRUCTION_BILLING,
  {
    title: 'IPC Details',
    subName: 'Planning & Forecasting',
    modelName: 'InterimPaymentCertificate',
    signatoryModelName: 'InterimPaymentCertificate',
    basePath: '/planning-forecasting/construction?tab=billing',
    detailsFallbackUrl: '/planning-forecasting/construction?tab=billing',
    apiBasePath: ipcApi.basePath,
    recordLabel: (r) => r?.ipc_no || 'Interim Payment Certificate',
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

export default IPC_DETAIL_MODULE_CONFIG;
