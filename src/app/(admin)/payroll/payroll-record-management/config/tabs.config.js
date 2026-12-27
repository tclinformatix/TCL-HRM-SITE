import { FEATURE_KEYS } from '@/core';
import PayPeriodTab from '../tabs/PayPeriodTab';
import PayrollRunTab from '../tabs/PayrollRunTab';
import ComparePeriodsTab from '../tabs/ComparePeriodsTab';
import EmployeeHistoryTab from '../tabs/EmployeeHistoryTab';

const feature = FEATURE_KEYS.PAYROLL_RECORD_MANAGEMENT;

export const PAYROLL_RECORD_TABS = [
  {
    key: 'period',
    label: 'By Pay Period',
    icon: 'solar:calendar-mark-broken',
    feature,
    permission: 'view',
    component: PayPeriodTab,
  },
  {
    key: 'run',
    label: 'By Payroll Run',
    icon: 'solar:bill-list-broken',
    feature,
    permission: 'view',
    component: PayrollRunTab,
  },
  {
    key: 'employee',
    label: 'By Employee',
    icon: 'solar:user-id-broken',
    feature,
    permission: 'view',
    component: EmployeeHistoryTab,
  },
  {
    key: 'compare',
    label: 'Compare Periods',
    icon: 'solar:transfer-horizontal-broken',
    feature,
    permission: 'view',
    component: ComparePeriodsTab,
  },
];

/** Everything in the URL that names something inside one company. */
export const COMPANY_SCOPED_PARAMS = [
  'pay_period_id',
  'compare_period_id',
  'flag',
  'payroll_run_id',
  'employee_id',
  'location_id',
  'department_id',
  'run_status',
  'payment_status',
  'date_from',
  'date_to',
  'search',
  'page',
  'page_size',
];
