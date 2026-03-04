import { useState, useEffect, useCallback } from 'react';
import { utilsApi } from './journalApi';
import { flattenPeriods, parseCOAConfig } from './helper';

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
    const [loading,    setLoading]    = useState(false);

    const load = useCallback(async (companyId) => {
        if (!companyId) return;
        setLoading(true);
        try {
            const data = await utilsApi.getCompanyCurrencies(companyId);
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

    const reset = useCallback(() => {
        setJournals([]);
        setPeriods([]);
        setCurrencies([]);
        setCoaConfig(null);
    }, []);

    return { journals, periods, currencies, coaConfig, loading, load, reset };
};