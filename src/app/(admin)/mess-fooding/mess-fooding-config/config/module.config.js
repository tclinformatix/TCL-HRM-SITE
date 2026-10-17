import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { EDIT, HISTORY, DELETE } = LIST_ACTIONS;

/**
 * Module Configuration: Mess Fooding Config
 * Central module metadata, API paths, and query key.
 */
export const MESS_FOODING_CONFIG = defineModuleConfig(
  FEATURE_KEYS.MESS_FOODING_CONFIG,
  {
    modelName: 'Mess Fooding Configuration',
    apiBasePath: '/api/mess-fooding/mess-fooding',
    hasDetailsPage: false,
    isNavigation: false,
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [EDIT, HISTORY, DELETE],
    filterKeys: ['location'],
    search: {
      param: 'search',
      placeholder: 'Search by location name...',
    },
  }
);

export default MESS_FOODING_CONFIG;
