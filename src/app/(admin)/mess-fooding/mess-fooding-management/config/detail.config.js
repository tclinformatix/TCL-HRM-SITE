import { formatCurrency, StatusBadge, formatDateText } from '@/core';
import { FEATURE_KEYS } from '@/config/featuresRegistry';
import { MESS_FOODING_MANAGEMENT_CONFIG } from './module.config';
import CollectionRecordsTab from '../tabs/collection-records/CollectionRecordsTab';
import DisbursementsTab from '../tabs/disbursements/DisbursementsTab';

export const MESS_FOODING_MANAGEMENT_DETAILS_ACTIONS = MESS_FOODING_MANAGEMENT_CONFIG.detailsActions;

export const messFoodingManagementDetailConfig = {
  title: (r) =>
    `${r?.mess_fooding_information?.location_name || r?.location_name || 'Location'} — ${r?.pay_period_information?.period_name || r?.pay_period_name || 'Period'}`,
  subtitle: (r) => r?.pay_period_information?.company_name || r?.company_name,
  status: (r) => r?.status_display || r?.status,
  actions: MESS_FOODING_MANAGEMENT_DETAILS_ACTIONS,

  stats: [
    {
      label: 'Credited (Budget)',
      icon: 'solar:wallet-money-broken',
      value: (r) => formatCurrency(r?.total_credited ?? r?.credited ?? 0),
      variant: 'primary',
    },
    {
      label: 'Debited (Spent)',
      icon: 'solar:card-send-broken',
      value: (r) => formatCurrency(r?.total_debited ?? r?.debited ?? 0),
      variant: 'danger',
    },
    {
      label: 'Collected from Payroll',
      icon: 'solar:hand-stars-broken',
      value: (r) => formatCurrency(r?.total_collected ?? r?.collected ?? 0),
      variant: 'success',
    },
    {
      label: 'Status',
      icon: 'solar:check-circle-broken',
      render: (r) => <StatusBadge value={r?.status_display || r?.status} />,
    },
  ],

  sections: [
    {
      title: 'Header & Pay Period Information',
      icon: 'solar:document-text-broken',
      fields: [
        {
          label: 'Company',
          key: 'company_name',
          render: (_, r) => r?.pay_period_information?.company_name || r?.company_name,
        },
        {
          label: 'Mess Fooding Location',
          key: 'location_name',
          render: (_, r) => r?.mess_fooding_information?.location_name || r?.location_name,
        },
        {
          label: 'Pay Period',
          key: 'period_name',
          render: (_, r) => r?.pay_period_information?.period_name || r?.pay_period_name,
        },
        {
          label: 'Created At',
          key: 'created_at',
          render: (val) => formatDateText(val),
        },
      ],
    },
  ],

  // ─── Declarative Tabs Registry ───
  tabKey: 'tab',
  defaultTab: 'collection-records',
  tabs: [
    {
      key: 'collection-records',
      label: 'Collection Records',
      icon: 'solar:users-group-two-rounded-broken',
      feature: FEATURE_KEYS.MESS_FOODING_COLLECTION,
      component: CollectionRecordsTab,
    },
    {
      key: 'disbursements',
      label: 'Disbursements',
      icon: 'solar:wallet-money-broken',
      feature: FEATURE_KEYS.MESS_FOODING_DISBURSEMENT,
      component: DisbursementsTab,
    },
  ],
};

export default messFoodingManagementDetailConfig;
