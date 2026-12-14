import {
  FEATURE_KEYS,
  defineModuleConfig,
  defineTabConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
} from '@/core';
import { SIGNATORY_LAYER_BASE_PATH } from '../utils/signatoryLayerApi';

export const SIGNATORY_LAYER_CONFIG = defineModuleConfig(FEATURE_KEYS.ERP_SIGNATORY_LAYERS, {
  title: 'ERP Signatory Layers',
  subName: 'ERP Signatory',
  modelName: 'Signatory Layer',
  apiBasePath: SIGNATORY_LAYER_BASE_PATH,
  hasDetailsPage: false,
  recordLabel: 'name',
  bulkUpload: false,
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.EDIT, LIST_ACTIONS.HISTORY, LIST_ACTIONS.DELETE],
  searchPlaceholder: 'Search layers by name...',
  emptyText: 'No approval layers found for this signatory engine.',
  guideId: 'erp-signatory-layers',
});

export const SIGNATORY_LAYER_TAB_CONFIG = defineTabConfig(FEATURE_KEYS.ERP_SIGNATORY_LAYERS, {
  key: 'layers',
  label: 'Approval Layers',
  icon: 'solar:layers-minimalistic-broken',
  modelName: 'Signatory Layer',
  recordLabel: 'name',
  parentKey: 'engine',
  requiresParentEdit: false,
  bulkUpload: false,
  headerActions: [HEADER_ACTIONS.CREATE],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.EDIT, LIST_ACTIONS.HISTORY, LIST_ACTIONS.DELETE],
  searchable: true,
  searchPlaceholder: 'Search approval layers...',
  emptyText: 'No approval layers configured for this engine yet. Add Layer 1 to start the approval chain.',
});

export default SIGNATORY_LAYER_CONFIG;
