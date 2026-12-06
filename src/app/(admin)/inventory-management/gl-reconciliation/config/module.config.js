import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
} from '@/core';
import { GL_RECONCILIATION_BASE_PATH } from '../utils/glReconciliationApi';

export const GL_RECONCILIATION_CONFIG = defineModuleConfig(
  FEATURE_KEYS.INVENTORY_GL_RECONCILIATION,
  {
    title: 'Inventory GL Reconciliation',
    subName: 'Inventory Management',
    modelName: 'GL Reconciliation',
    basePath: '/inventory-management/gl-reconciliation',
    apiBasePath: GL_RECONCILIATION_BASE_PATH,
    recordLabel: (row) =>
      row?.reconciliation_no
        ? `Reconciliation ${row.reconciliation_no}`
        : `GL Reconciliation #${row?.id ?? ''}`,
    bulkUpload: false,
    defaultPageSize: 10,
    filterKeys: [
      'erp_inv_gl_status',
      'erp_inv_gl_period',
      'erp_inv_date_from',
      'erp_inv_date_to',
    ],
    guideFilterAliases: {
      erp_inv_gl_status: 'status',
      erp_inv_gl_period: 'period',
      erp_inv_date_from: 'date_from',
      erp_inv_date_to: 'date_to',
    },
    headerActions: [HEADER_ACTIONS.CREATE],
    listActions: [LIST_ACTIONS.VIEW],
    detailsActions: [],
    extraPermissions: ['approve', 'export'],
    detailsExtraPermissions: ['approve', 'export'],
    searchPlaceholder: 'Search by reconciliation no or period…',
    emptyText: 'No Inventory GL Reconciliations Found.',
    guideId: 'inventory-gl-reconciliation',
    detailGuideId: 'inventory-gl-reconciliation/detail',
  }
);

export default GL_RECONCILIATION_CONFIG;
