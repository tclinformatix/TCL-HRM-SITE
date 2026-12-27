import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { LOAN_MANAGEMENT_CONFIG } from '../../loan-management/config/module.config';
import { MY_LOANS_CONFIG } from '../../my-loans/config/module.config';
import {
  LOAN_REPAYMENTS_CONFIG,
  LOAN_SETTLEMENT_CONFIG,
  MY_LOAN_SETTLEMENT_CONFIG,
} from '../config/module.config';

/** Every list a settlement or its money shows up in. */
const AFFECTED = [
  LOAN_REPAYMENTS_CONFIG,
  LOAN_SETTLEMENT_CONFIG,
  MY_LOAN_SETTLEMENT_CONFIG,
  LOAN_MANAGEMENT_CONFIG,
  MY_LOANS_CONFIG,
].map((config) => config.queryKey);

export const useRefreshLoanRecords = () => {
  const queryClient = useQueryClient();
  return useCallback(
    () =>
      Promise.all(
        AFFECTED.map((key) => queryClient.invalidateQueries({ queryKey: [key] }))
      ),
    [queryClient]
  );
};

export default useRefreshLoanRecords;
