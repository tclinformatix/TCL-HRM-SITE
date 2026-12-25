import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { TERMS_AND_CONDITIONS_BASE_PATH } from '../utils/termsAndConditionsApi';

export const TERMS_AND_CONDITIONS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.TERMS_AND_CONDITIONS,
  {
    title: 'Terms & Conditions',
    subName: 'Procurement Management',
    modelName: 'Terms & Conditions',
    apiBasePath: TERMS_AND_CONDITIONS_BASE_PATH,
    recordLabel: (row) => row?.title || 'Terms & Conditions Template',
    defaultPageSize: 10,
    filterKeys: ['is_active'],
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
    detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
    searchPlaceholder: 'Search by Title…',
    emptyText: 'No Terms & Conditions found.',
    guideId: 'terms-and-conditions',
  }
);

export default TERMS_AND_CONDITIONS_CONFIG;
