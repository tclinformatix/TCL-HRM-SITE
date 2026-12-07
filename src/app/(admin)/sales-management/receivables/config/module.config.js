import { FEATURE_KEYS, PERMISSIONS, defineModuleConfig } from '@/core';
import { RECEIVABLES_BASE_PATH } from '../../_shared/salesO2cApi';

export const RECEIVABLES_CONFIG = defineModuleConfig(FEATURE_KEYS.RECEIVABLES, {
  title: 'Receivables',
  subName: 'Sales Management',
  modelName: 'Receivable',
  apiBasePath: RECEIVABLES_BASE_PATH,
  companyParamKey: 'company',
  hasDetailsPage: false,
  listPermissions: [
    PERMISSIONS.VIEW,
    PERMISSIONS.CREATE,
    PERMISSIONS.EXPORT,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.AUDIT_VIEW_MODEL,
  ],
  guideId: 'receivables',
});

export default RECEIVABLES_CONFIG;
