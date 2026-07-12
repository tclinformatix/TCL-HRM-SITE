import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import useUrlFilter from '@/hooks/useUrlFilter';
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
export const useReportData = ({ companyId, startDate, endDate, accountsById }) => {
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();

    const accountId = searchParams.get('account') || '';
    const pathParam = searchParams.get('path') || '';

    const [movement, setMovement] = useState(null);
    const [loading, setLoading] = useState(false);
    const reqId = useRef(0);

    // Derive the stack from search parameters using accountsById.
    const stack = useMemo(() => {
        if (!pathParam) {
            if (accountId) {
                const acc = accountsById?.get(String(accountId));
                if (acc) return [{
 id: acc.id,
code: acc.code,
name: acc.name 
}];
            }
            return [];
        }
        return pathParam
            .split(',')
            .map((id) => {
                const acc = accountsById?.get(String(id));
                return acc ? {
 id: acc.id,
code: acc.code,
name: acc.name 
} : null;
            })
            .filter(Boolean);
    }, [pathParam, accountId, accountsById]);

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
        if (account) {
            patchUrl({
 account: String(account.id),
path: String(account.id) 
});
        } else {
            patchUrl({}, ['account', 'path']);
        }
    }, [patchUrl]);

    /** Drill into a parent child row (pushes onto the trail). */
    const drillInto = useCallback((account) => {
        const currentPathIds = stack.map((node) => String(node.id));
        const newPathIds = [...currentPathIds, String(account.id)];
        patchUrl({
 account: String(account.id),
path: newPathIds.join(',') 
});
    }, [stack, patchUrl]);

    /** Jump to a breadcrumb level (truncates the trail). */
    const goTo = useCallback((index) => {
        const sliced = stack.slice(0, index + 1);
        const slicedIds = sliced.map((node) => String(node.id));
        const activeAccount = sliced[sliced.length - 1];
        if (activeAccount) {
            patchUrl({
 account: String(activeAccount.id),
path: slicedIds.join(',') 
});
        } else {
            patchUrl({}, ['account', 'path']);
        }
    }, [stack, patchUrl]);

    const reset = useCallback(() => {
        patchUrl({}, ['account', 'path']);
    }, [patchUrl]);

    return {
 stack,
current,
movement,
loading,
selectRoot,
drillInto,
goTo,
reset 
};
};
