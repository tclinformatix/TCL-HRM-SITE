import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { SIGNATORY_ENGINE_BASE_PATH } from '../utils/signatoryEngineApi';

export const SIGNATORY_ENGINE_CONFIG = defineModuleConfig(FEATURE_KEYS.ERP_SIGNATORY_ENGINE, {
  title: 'ERP Signatory Engine',
  modelName: 'Signatory Engine',
  apiBasePath: SIGNATORY_ENGINE_BASE_PATH,
  recordLabel: 'name',
  bulkUpload: false,
  filterKeys: ['erp_signatory_content_type'],
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.EDIT, LIST_ACTIONS.HISTORY, LIST_ACTIONS.DELETE],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
  searchPlaceholder: 'Search engines by name or task type...',
  emptyText: 'No signatory engines configured for this company.',
  guideId: 'erp-signatory-engine',
  detailGuideId: 'erp-signatory-engine/detail',
});

export default SIGNATORY_ENGINE_CONFIG;
