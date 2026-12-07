import { useCallback, useState } from 'react';
import { voucherUtilsApi } from './voucherApi';
import { flattenPeriods, parseCOAConfig, toOpt } from './helper';
import { unwrapUtilsList } from '../../_shared/accountingApiUtils';

export const useCompanyFormData = (showAlert) => {
  const [journals, setJournals] = useState([]);
  const [periods, setPeriods] = useState([]);
  const [currencies, setCurrencies] = useState([]);
  const [coaConfig, setCoaConfig] = useState(null);
  const [entityTypeIds, setEntityTypeIds] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(
    async (companyId) => {
      if (!companyId) return;
      setLoading(true);
      try {
        const data = await voucherUtilsApi.getCompanyCurrencies(companyId);
        setJournals(unwrapUtilsList(data?.company_journals));
        setCurrencies(unwrapUtilsList(data?.company_currency));
        setPeriods(flattenPeriods(data?.company_fiscal_period));
        setCoaConfig(parseCOAConfig(data?.accounting_condigurations));
      } catch (err) {
        showAlert?.(err?.message || 'Failed to load company data', 'danger');
      } finally {
        setLoading(false);
      }
    },
    [showAlert]
  );

  const handleCoaConfigChange = useCallback(
    async (selectedConfig) => {
      if (!selectedConfig) {
        setEntityTypeIds(null);
        return;
      }
      setLoading(true);
      try {
        const data = await voucherUtilsApi.getCOAUtils({ coa_entity_type: selectedConfig });
        if (data?.coa_entity_instances) {
          setEntityTypeIds(
            toOpt(
              data.coa_entity_instances,
              (c) => c.coa_entity_id,
              (c) => c.coa_entity_name
            )
          );
          return data.coa_entity_instances;
        }
        setEntityTypeIds(null);
      } catch (err) {
        showAlert?.(err?.message || 'Failed to load COA config data', 'danger');
      } finally {
        setLoading(false);
      }
    },
    [showAlert]
  );

  const reset = useCallback(() => {
    setJournals([]);
    setPeriods([]);
    setCurrencies([]);
    setCoaConfig(null);
    setEntityTypeIds(null);
  }, []);

  return {
    journals,
    periods,
    currencies,
    coaConfig,
    handleCoaConfigChange,
    entityTypeIds,
    loading,
    load,
    reset,
  };
};
