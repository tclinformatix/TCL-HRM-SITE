import { useState, useEffect, useCallback } from 'react';
import { erpStore } from '@/store/erpStore';
import { accountingApi } from '@/store/modules/erp/accountingEndpoints';
import { flattenPeriods, parseCOAConfig, toOpt } from './helper';

/**
 * Fetches and manages company-scoped form dropdowns:
 * journals, periods, currencies, and optional COA config.
 *
 * Usage:
 *   const { journals, periods, currencies, coaConfig, loading, load } = useCompanyFormData(showAlert);
 *   // call load(companyId) whenever the company changes
 */
export const useCompanyFormData = (showAlert) => {
    const [journals,   setJournals]   = useState([]);
    const [periods,    setPeriods]    = useState([]);
    const [currencies, setCurrencies] = useState([]);
    const [coaConfig,  setCoaConfig]  = useState(null);  // options array or null
    const [entityTypeIds, setEntityTypeIds] = useState(null);
    const [loading,    setLoading]    = useState(false);

    const load = useCallback(async (companyId) => {
        if (!companyId) return;
        setLoading(true);
        try {
            const data = await erpStore.dispatch(
                accountingApi.endpoints.getJournalEntryUtils.initiate(companyId),
            ).unwrap();
            setJournals(  data.company_journals  || []);
            setCurrencies(data.company_currency  || []);
            setPeriods(flattenPeriods(data.company_fiscal_period));
            setCoaConfig(parseCOAConfig(data.accounting_condigurations));
        } catch (err) {
            showAlert?.(err.message || 'Failed to load company data', 'danger');
        } finally {
            setLoading(false);
        }
    }, [showAlert]);

    const handleCoaConfigChange = useCallback( async (selectedConfig) => {
        if(!selectedConfig) {
            setEntityTypeIds(null);
            return;
        }
        setLoading(true);
        try{
            const data = await erpStore.dispatch(
                accountingApi.endpoints.getCoaEntityUtils.initiate({ coaEntityType: selectedConfig }),
            ).unwrap();

            if( data && data.coa_entity_instances ) {
                    setEntityTypeIds(toOpt(data.coa_entity_instances || [], c => c.coa_entity_id, c => c.coa_entity_name));
                    return data.coa_entity_instances;
            }
            else    setEntityTypeIds(null);

        } catch(err) {
            showAlert?.(err.message || 'Failed to load COA config data', 'danger');
        } finally {
            setLoading(false);
        }
    }, []);

    const reset = useCallback(() => {
        setJournals([]);
        setPeriods([]);
        setCurrencies([]);
        setCoaConfig(null);
        setEntityTypeIds(null);
    }, []);

    return { journals, periods, currencies, coaConfig, handleCoaConfigChange, entityTypeIds, loading, load, reset };
};