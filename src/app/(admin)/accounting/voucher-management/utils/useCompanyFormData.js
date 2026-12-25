import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { voucherUtilsApi } from './voucherApi';
import { flattenPeriods, parseCOAConfig, toOpt } from './helper';
import { unwrapUtilsList } from '../../_shared/accountingApiUtils';

const EMPTY_LIST = [];

export const useCompanyFormData = (showAlert) => {
  const queryClient = useQueryClient();
  const [companyId, setCompanyId] = useState('');
  const [coaEntityType, setCoaEntityType] = useState('');

  const {
    data: companyData = null,
    isLoading: companyLoading,
    error: companyError,
  } = useQuery({
    queryKey: ['voucher-company-form-data', companyId],
    queryFn: () => voucherUtilsApi.getCompanyCurrencies(companyId),
    enabled: Boolean(companyId),
    refetchOnWindowFocus: false,
  });

  const {
    data: coaData = null,
    isLoading: coaLoading,
    error: coaError,
  } = useQuery({
    queryKey: ['voucher-coa-entity-instances', coaEntityType],
    queryFn: () => voucherUtilsApi.getCOAUtils({ coa_entity_type: coaEntityType }),
    enabled: Boolean(coaEntityType),
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (companyError) {
      showAlert?.(companyError?.message || 'Failed to load company data', 'danger');
    }
  }, [companyError, showAlert]);

  useEffect(() => {
    if (coaError) {
      showAlert?.(coaError?.message || 'Failed to load COA config data', 'danger');
    }
  }, [coaError, showAlert]);

  const journals = useMemo(
    () => (companyId ? unwrapUtilsList(companyData?.company_journals) : EMPTY_LIST),
    [companyId, companyData]
  );
  const currencies = useMemo(
    () => (companyId ? unwrapUtilsList(companyData?.company_currency) : EMPTY_LIST),
    [companyId, companyData]
  );
  const periods = useMemo(
    () => (companyId ? flattenPeriods(companyData?.company_fiscal_period) : EMPTY_LIST),
    [companyId, companyData]
  );
  const coaConfig = useMemo(
    () => (companyId && companyData ? parseCOAConfig(companyData?.accounting_condigurations) : null),
    [companyId, companyData]
  );
  const entityTypeIds = useMemo(() => {
    if (!coaEntityType || !coaData?.coa_entity_instances) return null;
    return toOpt(
      coaData.coa_entity_instances,
      (c) => c.coa_entity_id,
      (c) => c.coa_entity_name
    );
  }, [coaEntityType, coaData]);

  const load = useCallback((nextCompanyId) => {
    if (!nextCompanyId) return;
    setCompanyId(String(nextCompanyId));
  }, []);

  const handleCoaConfigChange = useCallback(
    async (selectedConfig) => {
      if (!selectedConfig) {
        setCoaEntityType('');
        return undefined;
      }
      const key = String(selectedConfig);
      setCoaEntityType(key);
      try {
        const data = await queryClient.fetchQuery({
          queryKey: ['voucher-coa-entity-instances', key],
          queryFn: () => voucherUtilsApi.getCOAUtils({ coa_entity_type: key }),
        });
        return data?.coa_entity_instances;
      } catch (err) {
        showAlert?.(err?.message || 'Failed to load COA config data', 'danger');
        return undefined;
      }
    },
    [queryClient, showAlert]
  );

  const reset = useCallback(() => {
    setCompanyId('');
    setCoaEntityType('');
  }, []);

  return {
    journals,
    periods,
    currencies,
    coaConfig,
    handleCoaConfigChange,
    entityTypeIds,
    loading: companyLoading || coaLoading,
    load,
    reset,
  };
};
