import { FEATURE_KEYS } from '@/core';
import OpenLoansTab from '../tabs/OpenLoansTab';
import RepaymentsTab from '../tabs/RepaymentsTab';
import SettlementsTab from '../tabs/SettlementsTab';

const feature = FEATURE_KEYS.LOAN_REPAYMENT;

export const LOAN_REPAYMENT_TABS = [
  {
    key: 'repayments',
    label: 'Repayments',
    icon: 'solar:money-bag-broken',
    feature,
    permission: 'view',
    component: RepaymentsTab,
  },
  {
    key: 'settlements',
    label: 'Settlements',
    icon: 'solar:card-recive-broken',
    feature,
    permission: 'view',
    component: SettlementsTab,
  },
  {
    key: 'open-loans',
    label: 'Open Loans',
    icon: 'solar:wallet-money-broken',
    feature,
    permission: 'view',
    component: OpenLoansTab,
  },
];

/** Everything in the URL that names something inside one company. */
export const COMPANY_SCOPED_PARAMS = [
  'location_id',
  'department_id',
  'employee_id',
  'loan_type_id',
  'loan_id',
  'source',
  'status',
  'settlement_type',
  'in_arrears',
  'date_from',
  'date_to',
  'search',
  'page',
  'page_size',
];

/** Cleared between tabs: the same names mean something else there. */
export const TAB_SCOPED_PARAMS = [
  'source',
  'status',
  'settlement_type',
  'in_arrears',
  'date_from',
  'date_to',
  'loan_id',
  'search',
  'page',
  'page_size',
];
