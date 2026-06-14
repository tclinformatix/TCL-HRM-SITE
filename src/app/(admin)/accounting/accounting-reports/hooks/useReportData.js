import { useState, useEffect, useCallback, useRef } from 'react';
import { reportApi } from '../utils/reportApi';
import { showToast } from '@/utils/toast';

/**
 * Drives the Trial Balance / Account Movement screen.
 *
 * Owns the drill-down stack of parent accounts (the breadcrumb trail) and
 * re-fetches `fetch-accounting-movement` whenever the top of the stack, the
 * company, or the date window changes.
 *
 * Only parent accounts (has_children) ever enter the stack — leaf accounts are
 * routed to the General Ledger screen by the caller, never fetched here.
 */
export const useReportData = ({ companyId, startDate, endDate }) => {
    const [stack, setStack] = useState([]); // [{ id, code, name }]
    const [movement, setMovement] = useState(null);
    const [loading, setLoading] = useState(false);
    const reqId = useRef(0);

    const current = stack[stack.length - 1] || null;

    const fetchMovement = useCallback(async (account) => {
        if (!companyId || !account?.id) {
            setMovement(null);
            return;
        }
        const id = ++reqId.current;
        setLoading(true);
        try {
            const data = await reportApi.fetchMovement({
                companyId,
                accountId: account.id,
                startDate,
                endDate,
            });
            if (id === reqId.current) setMovement(data);
        } catch (err) {
            if (id === reqId.current) {
                setMovement(null);
                showToast(err.message || 'Failed to load account movement', 'danger');
            }
        } finally {
            if (id === reqId.current) setLoading(false);
        }
    }, [companyId, startDate, endDate]);

    // Re-fetch when the active account or the report window changes.
    useEffect(() => {
        if (current) fetchMovement(current);
        else setMovement(null);
    }, [current?.id, fetchMovement]); // eslint-disable-line react-hooks/exhaustive-deps

    /** Pick a fresh root account from the picker — starts a new breadcrumb trail. */
    const selectRoot = useCallback((account) => {
        setStack(account ? [account] : []);
    }, []);

    /** Drill into a parent child row (pushes onto the trail). */
    const drillInto = useCallback((account) => {
        setStack((s) => [...s, account]);
    }, []);

    /** Jump to a breadcrumb level (truncates the trail). */
    const goTo = useCallback((index) => {
        setStack((s) => s.slice(0, index + 1));
    }, []);

    const reset = useCallback(() => {
        setStack([]);
        setMovement(null);
    }, []);

    return { stack, current, movement, loading, selectRoot, drillInto, goTo, reset };
};
