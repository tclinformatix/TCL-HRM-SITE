import { FEATURE_KEYS, defineModuleConfig } from '@/core';
import { REASON_ACCOUNT_BASE_PATH } from '../utils/reasonAccountApi';

export const ADJUSTMENT_REASON_ACCOUNTS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.ADJUSTMENT_REASON_ACCOUNTS,
  {
    title: 'Adjustment Reason Accounts',
    subName: 'Inventory Management',
    modelName: 'Adjustment Reason Account',
    apiBasePath: REASON_ACCOUNT_BASE_PATH,
    recordLabel: (row) => row?.reason_code_display || row?.reason_code || 'Reason Mapping',
    filterKeys: [],
    headerActions: [],
    listActions: ['edit', 'delete'],
    extraPermissions: ['create', 'update', 'delete'],
    guideId: 'adjustment-reason-accounts',
  }
);

export default ADJUSTMENT_REASON_ACCOUNTS_CONFIG;
