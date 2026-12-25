import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
} from '@/core';
import { PROCUREMENT_ACCOUNTING_CONFIG_BASE_PATH } from '../utils/procurementAccountingConfigApi';

export const PROCUREMENT_ACCOUNTING_CONFIG = defineModuleConfig(
  FEATURE_KEYS.PROCUREMENT_ACCOUNTING_CONFIG,
  {
    title: 'Procurement Accounting Config',
    subName: 'Procurement Management',
    modelName: 'Procurement Accounting Config',
    apiBasePath: PROCUREMENT_ACCOUNTING_CONFIG_BASE_PATH,
    hasDetailsPage: false,
    isNavigation: false,
    bulkUpload: false,
    headerActions: [HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [],
    guideId: 'procurement-accounting-config',
  }
);

export default PROCUREMENT_ACCOUNTING_CONFIG;
