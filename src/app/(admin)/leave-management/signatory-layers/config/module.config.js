import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, EDIT: LIST_EDIT, DELETE: LIST_DELETE, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT, DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Leave Signatory Layers
 * Master descriptor governing endpoints, permissions, actions, and filter bars.
 */
export const SIGNATORY_LAYERS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.LEAVE_SIGNATORY_LAYERS,
  {
    modelName: 'Signatory Layer',
    title: 'Signatory Layers',
    recordLabel: (row) =>
      row?.signatory_layer
        ? `Layer ${row.signatory_layer} (${row?.company_leave_policy?.leave_type || 'Policy'})`
        : 'Signatory Layer',
    apiBasePath: '/api/service_leave_management/leave-signatory-layers',
    guideId: 'leave-signatory-layers',
    hasDetailsPage: true,
    filterKeys: ['department'],
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, LIST_EDIT, LIST_DELETE, LIST_HISTORY],
    detailsActions: [EDIT, DELETE, DETAIL_HISTORY],
    search: {
      param: 'search',
      placeholder: 'Search signatory layers...',
    },
    emptyText: 'No signatory layers found.',
  }
);

export default SIGNATORY_LAYERS_CONFIG;
