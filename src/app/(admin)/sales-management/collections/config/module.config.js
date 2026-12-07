import { FEATURE_KEYS, PERMISSIONS, defineModuleConfig } from '@/core';
import { COLLECTIONS_BASE_PATH } from '../../_shared/salesO2cApi';

export const COLLECTIONS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.COLLECTIONS,
  {
    title: 'Collections',
    subName: 'Sales Management',
    modelName: 'Collection',
    apiBasePath: COLLECTIONS_BASE_PATH,
    companyParamKey: 'company',
    hasDetailsPage: false,
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.ALLOCATE,
      PERMISSIONS.CERTIFICATE,
      PERMISSIONS.POST_CERTIFICATE,
      PERMISSIONS.REVERSE_CERTIFICATE,
      PERMISSIONS.CANCEL_CERTIFICATE,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    guideId: 'collections',
  }
);

export default COLLECTIONS_CONFIG;
