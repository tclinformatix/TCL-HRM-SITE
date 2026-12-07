import { formatAmount } from '@/utils/numberFormatter';
import { unwrapUtilsList } from '../../_shared/accountingApiUtils';

export const toArray = unwrapUtilsList;

export const fmt = (v) => formatAmount(v);

export const BANK_STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
];

export const ACCOUNT_STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'DORMANT', label: 'Dormant' },
  { value: 'FROZEN', label: 'Frozen' },
  { value: 'CLOSED', label: 'Closed' },
];

export const ACCOUNT_TYPE_OPTIONS = [
  { value: 'current_account', label: 'Current Account' },
  { value: 'checking_account', label: 'Checking Account' },
  { value: 'savings_account', label: 'Savings Account' },
  { value: 'salary_account', label: 'Salary Account' },
  { value: 'payroll_account', label: 'Payroll Account' },
  { value: 'project_account', label: 'Project Account' },
  { value: 'escrow_account', label: 'Escrow Account' },
  { value: 'foreign_currency_account', label: 'Foreign Currency Account' },
  { value: 'loan_account', label: 'Loan Account' },
  { value: 'fdr_account', label: 'FDR Account' },
  { value: 'merchant_account', label: 'Merchant Account' },
  { value: 'awca', label: 'Al-Wadeeah Current Account (AWCA)' },
  { value: 'snd', label: 'Special/Short Notice Deposit Account (SND)' },
];

export const STATUS_COLORS = {
  ACTIVE: 'success',
  INACTIVE: 'secondary',
  DORMANT: 'warning',
  FROZEN: 'info',
  CLOSED: 'danger',
};
