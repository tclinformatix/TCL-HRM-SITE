import { defineTabConfig } from '@/core';
import { FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

export const COLLECTION_RECORDS_TAB_CONFIG = defineTabConfig({
  key: 'collection-records',
  rowKey: 'pk',
  featureName: FEATURE_KEYS.MESS_FOODING_COLLECTION,
  modelName: 'Collection Record',
  recordLabel: 'employee_name',
  parentKey: 'mess_fooding_header_id',

  bulkUpload: true,
  headerActions: [HEADER_ACTIONS.CREATE],
  listActions: [LIST_ACTIONS.EDIT, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],

  requiresParentEdit: true,
  searchable: true,
  searchPlaceholder: 'Search collections...',
  defaultPageSize: 20,
  emptyText: 'No collection records found for this period.',
});

export default COLLECTION_RECORDS_TAB_CONFIG;
