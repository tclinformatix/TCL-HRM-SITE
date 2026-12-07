import { FEATURE_KEYS, defineModuleConfig } from '@/core';
import { REASON_ACCOUNT_BASE_PATH } from '../utils/reasonAccountApi';

export const ADJUSTMENT_REASON_ACCOUNTS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.ADJUSTMENT_REASON_ACCOUNTS,
  {
    title: 'Adjustment Reason Accounts',
    subName: 'Inventory Management',
    modelName: 'Adjustment Reason Account',
    apiBasePath: REASON_ACCOUNT_BASE_PATH,
    hasDetailsPage: false,
    recordLabel: (row) => row?.reason_code_display || row?.reason_code || 'Reason Mapping',
    bulkUpload: false,
    filterKeys: [],
    headerActions: [],
    listActions: ['view', 'edit', 'delete'],
    extraPermissions: ['create', 'update', 'delete'],
    deleteMessage:
      'This reason will fall back to the item category adjustment account. Journals already posted are unaffected.',
    emptyText: 'No reason codes available.',
    guideId: 'adjustment-reason-accounts',
  }
);

export default ADJUSTMENT_REASON_ACCOUNTS_CONFIG;
