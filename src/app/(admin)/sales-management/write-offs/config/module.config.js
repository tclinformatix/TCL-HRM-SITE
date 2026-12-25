import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { WRITE_OFFS_BASE_PATH } from '../../_shared/salesO2cApi';

export const WRITE_OFFS_CONFIG = defineModuleConfig(FEATURE_KEYS.WRITE_OFFS, {
  title: 'Write-offs',
  subName: 'Sales Management',
  modelName: 'Write-off',
  apiBasePath: WRITE_OFFS_BASE_PATH,
  companyParamKey: 'company',
  hasDetailsPage: false,
  defaultPageSize: 20,
  recordLabel: (row) => row?.document_no || 'Write-off',
  bulkUpload: false,
  filterKeys: ['erp_sales_write_off_status', 'erp_sales_write_off_reason'],
  headerActions: [HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY],
  listPermissions: [
    PERMISSIONS.VIEW,
    PERMISSIONS.APPROVE,
    PERMISSIONS.REVERSE,
    PERMISSIONS.CANCEL,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.AUDIT_VIEW_MODEL,
  ],
  searchPlaceholder: 'Search write-off or item…',
  emptyText: 'No Write-offs Found.',
  guideId: 'write-offs',
});

export default WRITE_OFFS_CONFIG;
