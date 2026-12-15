'use client';

import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardBody, Spinner } from 'react-bootstrap';
import { payrollRunApi } from '../utils/payrollRunApi';
import {
 AppButton, IconifyIcon,
  BackButton,
} from '@/core';

/**
 * Whole taka with thousands separators, and "-" for nothing: the run export's summary page
 * prints `f"{v:,.0f}"`, which rounds half to even, so 2.50 is 2 here as it is there.
 */
const formatAmount = (value) => {
    const cents = Math.round(parseFloat(value || 0) * 100);
    if (!cents) return '-';
    const sign = cents < 0 ? -1 : 1;
    const abs = Math.abs(cents);
    let whole = Math.floor(abs / 100);
    const rest = abs % 100;
    if (rest > 50 || (rest === 50 && whole % 2 === 1)) whole += 1;
    return whole ? (sign * whole).toLocaleString('en-US') : '-';
};

const SummaryTable = ({ table, columns }) => (
    <div className="table-responsive mb-3">
        <table className="table table-sm table-bordered align-middle mb-0 fs-12 run-summary-table">
            <thead>
                <tr className="table-secondary">
                    <th className="text-start text-nowrap">{table.title}</th>
                    {columns.map((col) => (
                        <th key={col.key} className="text-center" title={col.key}>{col.header}</th>
                    ))}
                    <th className="text-center">Total</th>
                </tr>
            </thead>
            <tbody>
                {table.rows.map((row, index) => {
                    // The PDF shades every second row that is not a total.
                    const rowClass = row.is_total ? 'table-secondary' : (index % 2 === 1 ? 'table-active' : '');
                    return (
                        <tr key={row.label} className={rowClass}>
                            <th scope="row" className="text-start text-nowrap fw-bold">{row.label}</th>
                            {row.is_text ? (
                                <>
                                    {columns.map((col) => (
                                        <td key={col.key} className="text-center">{row.text}</td>
                                    ))}
                                    <td className="text-center">{row.text}</td>
                                </>
                            ) : (
                                <>
                                    {columns.map((col) => (
                                        <td key={col.key} className={`text-center font-monospace ${row.is_total ? 'fw-bold' : ''}`}>
                                            {formatAmount(row.values?.[col.key])}
                                        </td>
                                    ))}
                                    <td className={`text-center font-monospace ${row.is_total ? 'fw-bold' : ''}`}>
                                        {formatAmount(row.total)}
                                    </td>
                                </>
                            )}
                        </tr>
                    );
                })}
            </tbody>
        </table>
    </div>
);

/**
 * The records page's "Summary" tab: page one of the run export (Summary of Salary), read
 * only. Fetched each time the tab opens - it is mounted only while open - and after any
 * save the spreadsheet tab started on the way out (`pendingSaveRef`), so it shows the
 * edits just made.
 */
const PayrollRunSummaryTab = ({ runId, pendingSaveRef, fallbackUrl, onBack }) => {
    const {
        data: summary = null,
        isLoading,
        isFetching,
        error: queryError,
        refetch,
    } = useQuery({
        queryKey: ['payroll-run-summary', runId],
        queryFn: async ({ signal }) => {
            // Drain any save started before or during a summary fetch so pre-save
            // totals can never overwrite or satisfy a post-save Summary visit.
            // Checking `signal?.aborted` ensures a cancelled invocation never
            // consumes a newer pending save meant for the live fetch.
            while (true) {
                if (signal?.aborted) {
                    throw new DOMException('Summary fetch aborted', 'AbortError');
                }
                const pendingSave = pendingSaveRef?.current;
                if (pendingSave) {
                    pendingSaveRef.current = null;
                    // A failed save has already said so in a toast; show what is saved.
                    await Promise.resolve(pendingSave).catch(() => null);
                }
                if (signal?.aborted) {
                    throw new DOMException('Summary fetch aborted', 'AbortError');
                }
                const data = await payrollRunApi.getRunSummary(runId);
                if (signal?.aborted) {
                    throw new DOMException('Summary fetch aborted', 'AbortError');
                }
                if (!pendingSaveRef?.current) return data;
            }
        },
        enabled: Boolean(runId),
        refetchOnMount: 'always',
    });

    useEffect(() => {
        if (runId && pendingSaveRef?.current) {
            refetch({ cancelRefetch: true });
        }
    }, [runId, pendingSaveRef, refetch]);

    const loading = isLoading && !summary;
    const error = queryError?.message || (queryError ? 'Failed to load the payroll summary.' : null);

    const columns = summary?.columns || [];
    const tables = summary?.tables || [];

    return (
        <Card className="border shadow-sm">
            <CardBody className="p-3">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
                    <div className="d-flex align-items-center gap-3">
                        <BackButton fallbackUrl={fallbackUrl} onClick={onBack} />
                        <div>
                            <h5 className="mb-1 fw-bold">{summary?.title || 'Summary of Salary'}</h5>
                            {summary?.subtitle && (
                                <small className="text-muted">
                                    {summary.company_name ? `${summary.company_name} | ` : ''}{summary.subtitle}
                                </small>
                            )}
                        </div>
                    </div>
                    <AppButton
                        variant="outline-secondary"
                        size="sm"
                        onClick={() => refetch()}
                        disabled={isFetching}
                        className="d-inline-flex align-items-center gap-1"
                    >
                        <IconifyIcon icon="solar:refresh-broken" width="16" height="16" />
                        Refresh
                    </AppButton>
                </div>

                {loading ? (
                    <div className="d-flex justify-content-center py-5">
                        <Spinner animation="border" variant="primary" />
                    </div>
                ) : error ? (
                    <div className="alert alert-danger d-flex align-items-center justify-content-between gap-2 mb-0">
                        <span>{error}</span>
                        <AppButton variant="outline-danger" size="sm" onClick={() => refetch()}>Retry</AppButton>
                    </div>
                ) : tables.length === 0 ? (
                    <div className="text-center text-muted py-5">No payroll records in this run yet.</div>
                ) : (
                    <div className={isFetching ? 'opacity-50' : ''}>
                        {tables.map((table) => (
                            <SummaryTable key={table.title} table={table} columns={columns} />
                        ))}
                    </div>
                )}
            </CardBody>
        </Card>
    );
};

export default PayrollRunSummaryTab;
