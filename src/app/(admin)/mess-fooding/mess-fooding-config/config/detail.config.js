import { MESS_FOODING_CONFIG } from './module.config';

// ─── Single Source of Truth for Details Actions ───
export const MESS_FOODING_DETAILS_ACTIONS = MESS_FOODING_CONFIG.detailsActions || [];

export const messFoodingDetailConfig = {
  title: (record) => record?.location_name || record?.name,
  subtitle: (record) => record?.company_name,
  actions: MESS_FOODING_DETAILS_ACTIONS,

  sections: [
    {
      title: 'Configuration Information',
      icon: 'solar:tuning-square-2-broken',
      fields: [
        { label: 'Company', key: 'company_name' },
        { label: 'Location', key: 'location_name' },
      ],
    },
  ],
};

export default messFoodingDetailConfig;
