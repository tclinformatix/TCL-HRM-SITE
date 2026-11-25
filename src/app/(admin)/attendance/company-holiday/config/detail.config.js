import { COMPANY_HOLIDAY_CONFIG } from './module.config';

// Single Source of Truth for Details Actions
export const COMPANY_HOLIDAY_DETAILS_ACTIONS = COMPANY_HOLIDAY_CONFIG.detailsActions;

export const companyHolidayDetailConfig = {
  title: (record) => record?.name || 'Holiday Details',
  subtitle: (record) =>
    record?.location_info?.name || record?.location?.name || 'All Locations',
  actions: COMPANY_HOLIDAY_DETAILS_ACTIONS,
  sections: [
    {
      title: 'Holiday Details',
      icon: 'solar:calendar-broken',
      fields: [
        { label: 'Holiday Name', key: 'name' },
        { label: 'Location', key: 'location' },
        { label: 'Holiday Type', key: 'type' },
        { label: 'Date Range', key: 'date' },
        { label: 'Non-Working Days', key: 'non_working_days' },
        { label: 'Description', key: 'description' },
      ],
    },
  ],
};

export default companyHolidayDetailConfig;
