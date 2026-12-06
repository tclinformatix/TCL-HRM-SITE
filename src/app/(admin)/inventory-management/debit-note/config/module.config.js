import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { DEBIT_NOTE_BASE_PATH } from '../../qc-inspection/utils/debitNoteApi';

export const DEBIT_NOTE_CONFIG = defineModuleConfig(FEATURE_KEYS.DEBIT_NOTE, {
  title: 'Debit Note',
  subName: 'Inventory Management',
  modelName: 'Debit Note',
  basePath: '/inventory-management/debit-note',
  apiBasePath: DEBIT_NOTE_BASE_PATH,
  recordLabel: (row) =>
    row?.debit_note_no ? `Debit Note ${row.debit_note_no}` : `Debit Note #${row?.id ?? ''}`,
  bulkUpload: false,
  defaultPageSize: 10,
  filterKeys: [
    'erp_inv_qc_grn',
    'erp_inv_dn_supplier',
    'erp_inv_dn_reason',
    'erp_inv_dn_status',
  ],
  guideFilterAliases: {
    erp_inv_qc_grn: 'grn',
    erp_inv_dn_supplier: 'supplier',
    erp_inv_dn_reason: 'reason_type',
    erp_inv_dn_status: 'status',
  },
  headerActions: [HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY],
  detailsActions: [DETAILS_ACTIONS.SUBMIT, DETAILS_ACTIONS.HISTORY],
  extraPermissions: ['submit', 'protected'],
  detailsExtraPermissions: ['submit', 'protected'],
  searchPlaceholder: 'Search by debit note no, reason, status…',
  emptyText: 'No Debit Note Records Found.',
  guideId: 'debit-note',
  detailGuideId: 'debit-note/detail',
});

export default DEBIT_NOTE_CONFIG;
