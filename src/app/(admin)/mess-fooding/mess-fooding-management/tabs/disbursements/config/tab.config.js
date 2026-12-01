import { defineTabConfig } from '@/core';
import { FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

export const DISBURSEMENTS_TAB_CONFIG = defineTabConfig({
  key: 'disbursements',
  rowKey: 'pk',
  featureName: FEATURE_KEYS.MESS_FOODING_DISBURSEMENT,
  modelName: 'Disbursement',
  recordLabel: 'mess_fooding_location',
  parentKey: 'mess_fooding_header_id',

  headerActions: [HEADER_ACTIONS.CREATE],
  listActions: [LIST_ACTIONS.EDIT, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],

  requiresParentEdit: true,
  searchable: true,
  searchPlaceholder: 'Search disbursements...',
  defaultPageSize: 20,
  emptyText: 'No disbursements recorded for this period.',
});

export default DISBURSEMENTS_TAB_CONFIG;
