import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/**
 * Balance figures for a leave request being composed, shared by every create and
 * edit screen.
 *
 * Two states, because the useful answer changes once dates exist:
 *  - a policy but no full date range -> the single-year policy breakdown, so the
 *    employee can see where they stand before picking dates;
 *  - a policy and both dates -> the per-year preview for that exact range. Leave
 *    balances are held per year and never pooled, so a request crossing a year
 *    boundary has to be checked against each year it touches. The preview is
 *    produced by the same evaluator that validates the create/update call, which
 *    is why `canSubmit` here can be trusted as the submit gate rather than
 *    re-deriving the rule in the browser.
 *
 * The old client-side check (calendar days vs. one year's usable balance) was
 * wrong in both directions on a cross-year range: it blocked valid requests and
 * let invalid ones through to a 400 on submit.
 */
export const useLeaveRequestPreview = ({
    show,
    api,
    policyId,
    employeeId,
    startDate,
    endDate,
    companyId,
    leaveRequestId,
    // HR screens cannot preview until an employee is chosen.
    requiresEmployee = false,
    debounceMs = 300,
}) => {
    const [breakdown, setBreakdown] = useState(null);
    const [preview, setPreview] = useState(null);
    const [loading, setLoading] = useState(false);

    // Dates change on every keystroke; only the newest response may win.
    const requestSeq = useRef(0);

    const hasRange = Boolean(startDate && endDate && endDate >= startDate);
    const canQuery = Boolean(
        show && policyId && (!requiresEmployee || employeeId),
    );

    const reset = useCallback(() => {
        setBreakdown(null);
        setPreview(null);
    }, []);

    const load = useCallback(async () => {
        const seq = ++requestSeq.current;
        setLoading(true);
        try {
            if (hasRange) {
                const res = await api.getLeaveRequestPreview({
                    leave_policy_id: policyId,
                    employee_id: employeeId || undefined,
                    leave_start_date: startDate,
                    leave_end_date: endDate,
                    leave_request_id: leaveRequestId || undefined,
                    company_id: companyId || undefined,
                });
                if (seq !== requestSeq.current) return;
                setPreview(res || null);
                setBreakdown(null);
            } else {
                const res = await api.getLeavePolicyBreakdown({
                    leave_policy_id: policyId,
                    employee_id: employeeId || undefined,
                    company_id: companyId || undefined,
                    year: startDate ? String(startDate).slice(0, 4) : undefined,
                });
                if (seq !== requestSeq.current) return;
                setBreakdown(res || null);
                setPreview(null);
            }
        } catch (err) {
            if (seq !== requestSeq.current) return;
            console.error('Failed to load leave balance figures:', err);
            setBreakdown(null);
            setPreview(null);
        } finally {
            if (seq === requestSeq.current) setLoading(false);
        }
    }, [api, policyId, employeeId, startDate, endDate, companyId, leaveRequestId, hasRange]);

    useEffect(() => {
        if (!canQuery) {
            reset();
            return undefined;
        }
        // Debounced so dragging through a date picker does not fire a request per day.
        const timer = setTimeout(load, debounceMs);
        return () => clearTimeout(timer);
    }, [canQuery, load, reset, debounceMs]);

    return useMemo(() => {
        const usableDays = breakdown?.usable_leave_days;
        const hasUsableLimit = typeof usableDays === 'number';

        return {
            breakdown,
            preview,
            loading,
            // True only while showing the pre-dates breakdown: with a range chosen,
            // the server's verdict already accounts for every year.
            hasZeroUsable: !preview && hasUsableLimit && usableDays <= 0,
            usableDays,
            // Absent a preview there is nothing to reject yet, so the form stays open
            // and the server remains the backstop.
            canSubmit: preview ? Boolean(preview.can_submit) : true,
            blockingReason: preview?.blocking_reason || null,
            // Working days per the policy's holiday rules, not a calendar diff.
            leaveDays: preview?.leave_days ?? null,
            spansMultipleYears: Boolean(preview?.spans_multiple_years),
            refresh: load,
        };
    }, [breakdown, preview, loading, load]);
};

export default useLeaveRequestPreview;
