import { formatCurrency, formatDateText } from '@/core';
import { FEATURE_KEYS } from '@/config/featuresRegistry';
import { MESS_FOODING_MANAGEMENT_CONFIG } from './module.config';
import CollectionRecordsTab from '../tabs/collection-records/CollectionRecordsTab';
import DisbursementsTab from '../tabs/disbursements/DisbursementsTab';

export const MESS_FOODING_MANAGEMENT_DETAILS_ACTIONS = MESS_FOODING_MANAGEMENT_CONFIG.detailsActions;

const toNum = (v) => {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
};

export const messFoodingManagementDetailConfig = {
  guideId: 'mess-fooding-management/detail',
  statsGuideAnchor: 'mess-fooding-management/detail.kpis',
  title: (r) =>
    `${r?.mess_fooding_information?.location_name || r?.mess_fooding_location || r?.location_name || 'Location'} — ${r?.pay_period_information?.period_name || r?.pay_period_name || 'Period'}`,
  subtitle: (r) =>
    r?.pay_period_information?.company_name ||
    r?.mess_fooding_information?.company_name ||
    r?.company_name,
  status: (r) => r?.status_display || r?.status,
  actions: MESS_FOODING_MANAGEMENT_DETAILS_ACTIONS,

  stats: [
    {
      label: 'Disbursed (Budget)',
      icon: 'solar:wallet-money-broken',
      value: (r) => formatCurrency(r?.total_disbursed ?? r?.total_credited ?? r?.credited ?? 0),
      variant: 'primary',
    },
    {
      label: 'Payroll Due',
      icon: 'solar:card-send-broken',
      value: (r) => formatCurrency(r?.total_collectable ?? r?.total_debited ?? r?.debited ?? 0),
      variant: 'danger',
    },
    {
      label: 'Collected by Payroll',
      icon: 'solar:hand-stars-broken',
      value: (r) => formatCurrency(r?.total_collected ?? r?.collected ?? 0),
      variant: 'success',
    },
    {
      label: 'Net Balance',
      icon: 'solar:scale-broken',
      value: (r) => {
        if (r?.net_balance !== undefined && r?.net_balance !== null) {
          return formatCurrency(r.net_balance);
        }
        const disbursed = toNum(r?.total_disbursed ?? r?.total_credited ?? r?.credited);
        const due = toNum(r?.total_collectable ?? r?.total_debited ?? r?.debited);
        return formatCurrency(disbursed - due);
      },
      variant: (r) => {
        const net =
          r?.net_balance !== undefined && r?.net_balance !== null
            ? toNum(r.net_balance)
            : toNum(r?.total_disbursed ?? r?.total_credited) -
              toNum(r?.total_collectable ?? r?.total_debited);
        return net < 0 ? 'warning' : 'info';
      },
    },
  ],

  sections: [
    {
      title: 'Header & Pay Period Information',
      icon: 'solar:document-text-broken',
      guideAnchor: 'mess-fooding-management/detail.summary',
      fields: [
        {
          label: 'Company',
          key: 'company_name',
          value: (r) =>
            r?.pay_period_information?.company_name ||
            r?.mess_fooding_information?.company_name ||
            r?.company_name,
        },
        {
          label: 'Mess Fooding Location',
          key: 'location_name',
          value: (r) =>
            r?.mess_fooding_information?.location_name ||
            r?.mess_fooding_location ||
            r?.location_name,
        },
        {
          label: 'Pay Period',
          key: 'period_name',
          value: (r) =>
            r?.pay_period_information?.period_name ||
            r?.pay_period_name,
        },
        {
          label: 'Pay Period Window',
          key: 'pay_period_window',
          value: (r) => {
            const start = r?.pay_period_information?.start_date;
            const end = r?.pay_period_information?.end_date;
            if (!start && !end) return null;
            return `${formatDateText(start)} — ${formatDateText(end)}`;
          },
        },
        {
          label: 'Pay Period Status',
          key: 'pay_period_status',
          type: 'status',
          value: (r) => r?.pay_period_information?.status,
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
      guideAnchor: 'mess-fooding-management/detail.tab.collections',
      component: CollectionRecordsTab,
    },
    {
      key: 'disbursements',
      label: 'Disbursements',
      icon: 'solar:wallet-money-broken',
      feature: FEATURE_KEYS.MESS_FOODING_DISBURSEMENT,
      guideAnchor: 'mess-fooding-management/detail.tab.disbursements',
      component: DisbursementsTab,
    },
  ],
};

export default messFoodingManagementDetailConfig;
