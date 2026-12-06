import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { QC_BASE_PATH } from '../utils/qcApi';

export const QC_INSPECTION_CONFIG = defineModuleConfig(FEATURE_KEYS.QC_INSPECTION, {
  title: 'Quality Control Inspection',
  subName: 'Inventory Management',
  modelName: 'QC Inspection',
  apiBasePath: QC_BASE_PATH,
  recordLabel: (row) => (row?.qc_no ? `QC ${row.qc_no}` : `QC Inspection #${row?.id ?? ''}`),
  bulkUpload: true,
  defaultPageSize: 20,
  filterKeys: [
    'erp_inv_qc_status',
    'erp_inv_qc_grn',
    'erp_inv_date_from',
    'erp_inv_date_to',
  ],
  guideFilterAliases: {
    erp_inv_qc_status: 'status',
    erp_inv_qc_grn: 'grn',
    erp_inv_date_from: 'date_from',
    erp_inv_date_to: 'date_to',
  },
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.EXPORT, LIST_ACTIONS.HISTORY],
  detailsActions: [DETAILS_ACTIONS.SUBMIT, DETAILS_ACTIONS.EXPORT, DETAILS_ACTIONS.HISTORY],
  extraPermissions: [
    'submit',
    'protected',
    'export',
    'bulk-upload-excel',
    'bulk-upload-csv',
    'bulk-upload-json',
    'bulk-submit',
  ],
  detailsExtraPermissions: ['update', 'submit', 'protected', 'export'],
  searchPlaceholder: 'Search by QC no, GRN no…',
  emptyText: 'No Quality Control Inspection Records Found.',
  guideId: 'qc-inspection',
  detailGuideId: 'qc-inspection/detail',
});

export default QC_INSPECTION_CONFIG;
