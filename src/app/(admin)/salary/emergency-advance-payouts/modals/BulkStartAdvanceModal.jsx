'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Form, Table } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { RowLabel } from '@/components/accounting/BulkDisburseModal';
import { formatCurrency } from '@/utils/numberFormatter';
import { advanceAmountError } from '../utils/bulkResolve';
import { errorText } from '../utils/emergencyAdvancePayoutApi';

const OUTCOME_ICON = {
    ok: { icon: 'solar:check-circle-bold', className: 'text-success' },
    failed: { icon: 'solar:close-circle-bold', className: 'text-danger' },
};

/**
 * Raise the salary advances of several emergency records at once.
 *
 * The bulk form of `StartAdvanceModal`: each record opens on its requested amount within the
 * most the employee can take (unless the record was confirmed above it), and the advances are
 * approved as they are raised. Raising moves no money, so each record stands alone — the ones
 * the server refuses are listed with the reason and left as they were; the rest go on to
 * "Disburse advance".
 */
const BulkStartAdvanceModal = ({
    show,
    onHide,
    /** `toAdvanceRaiseRows(...)`: `[{ id, employeeName, employeeId, periodName, requested, max, amount }]`. */
    rows: rowsProp = [],
    /** `({ items, remarks }) => Promise<{ results, raised, failed }>`. */
    onRaise,
    onFinished = null,
}) => {
    // Held from opening: the list's selection is cleared when the run finishes, and reading
    // the prop live would then empty the results table.
    const [rows, setRows] = useState([]);
    const [amounts, setAmounts] = useState({});
    const [remarks, setRemarks] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [results, setResults] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!show) return;
        setRows(rowsProp);
        setAmounts(Object.fromEntries(rowsProp.map((row) => [row.id, row.amount])));
        setRemarks('');
        setResults(null);
        setError('');
    // Only on opening; see above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [show]);

    const errors = useMemo(
        () => Object.fromEntries(rows.map((row) => [row.id, advanceAmountError(amounts[row.id], row.max)])),
        [rows, amounts],
    );
    const valid = rows.length > 0 && Object.values(errors).every((value) => !value);
    const total = rows.reduce((sum, row) => sum + (Number(amounts[row.id]) || 0), 0);
    const done = results !== null;
    const failures = done ? Object.values(results).filter((result) => !result.ok).length : 0;

    const handleSubmit = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!valid || submitting) return;
        setSubmitting(true);
        setError('');
        try {
            const response = await onRaise({
                items: rows.map((row) => ({ id: row.id, amount: amounts[row.id] })),
                remarks: remarks.trim(),
            });
            setResults(Object.fromEntries((response?.results || []).map((result) => [result.id, result])));
            if (onFinished) onFinished(response);
        } catch (err) {
            setError(errorText(err, 'Could not raise the advances. Nothing was raised.'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Raise Selected Salary Advances"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel={`Raise ${rows.length} Approved Advance${rows.length === 1 ? '' : 's'}`}
            submitIcon="solar:hand-money-broken"
            submitting={submitting}
            submitDisabled={!valid}
            showSubmit={!done}
            cancelLabel={done ? 'Close' : 'Cancel'}
        >
            <div className="fs-13 text-muted mb-3">
                Payroll for these periods is not approved, so each request goes out as a salary
                advance, repaid in full from its period&apos;s salary. Each one is approved as it is
                raised and is then ready to disburse.
            </div>

            <div className="table-responsive border rounded" style={{ maxHeight: '22rem' }}>
                <Table className="mb-0 align-middle fs-13">
                    <thead className="table-light">
                        <tr>
                            {done && <th style={{ width: 32 }} />}
                            <th>Employee</th>
                            <th className="text-end">Requested</th>
                            <th className="text-end">Most allowed</th>
                            <th className="text-end" style={{ width: 160 }}>Advance</th>
                            {done && <th>Result</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row) => {
                            const result = done ? results[row.id] : null;
                            const outcome = result ? OUTCOME_ICON[result.ok ? 'ok' : 'failed'] : null;
                            return (
                                <tr key={row.id}>
                                    {done && (
                                        <td>
                                            {outcome && <IconifyIcon icon={outcome.icon} className={outcome.className} />}
                                        </td>
                                    )}
                                    <td><RowLabel row={row} /></td>
                                    <td className="text-end font-monospace">{formatCurrency(row.requested)}</td>
                                    <td className="text-end font-monospace text-muted">
                                        {row.max === null ? 'Confirmed above limit' : formatCurrency(row.max)}
                                    </td>
                                    <td className="text-end">
                                        {done ? (
                                            <span className="font-monospace">{formatCurrency(amounts[row.id])}</span>
                                        ) : (
                                            <>
                                                <Form.Control
                                                    size="sm"
                                                    className="text-end font-monospace"
                                                    value={amounts[row.id] ?? ''}
                                                    isInvalid={Boolean(errors[row.id])}
                                                    onChange={(e) => setAmounts((prev) => ({ ...prev, [row.id]: e.target.value }))}
                                                />
                                                {errors[row.id] && <div className="text-danger fs-11 mt-1">{errors[row.id]}</div>}
                                            </>
                                        )}
                                    </td>
                                    {done && (
                                        <td className={result?.ok ? 'text-muted fs-12' : 'text-danger fs-12'}>
                                            {result?.ok ? `Advance #${result.advance_id} raised` : (result?.error || 'Not raised.')}
                                        </td>
                                    )}
                                </tr>
                            );
                        })}
                    </tbody>
                    {!done && rows.length > 1 && (
                        <tfoot>
                            <tr>
                                <td colSpan={3} className="text-end fw-semibold">Total</td>
                                <td className="text-end fw-semibold font-monospace">{formatCurrency(total)}</td>
                            </tr>
                        </tfoot>
                    )}
                </Table>
            </div>

            {!done && (
                <Form.Group className="mt-3">
                    <Form.Label>Remarks (Optional)</Form.Label>
                    <Form.Control
                        as="textarea"
                        rows={2}
                        value={remarks}
                        placeholder="Put on every advance raised; each record's own remarks are kept when left blank"
                        onChange={(e) => setRemarks(e.target.value)}
                    />
                </Form.Group>
            )}

            {error && <Alert variant="danger" className="mt-3 mb-0 fs-13">{error}</Alert>}

            {done && (
                <Alert variant={failures ? 'warning' : 'success'} className="mt-3 mb-0 fs-12 py-2">
                    <IconifyIcon
                        icon={failures ? 'solar:danger-triangle-broken' : 'solar:check-circle-broken'}
                        className="me-1"
                    />
                    {rows.length - failures} of {rows.length} raised and ready to disburse.
                    {failures > 0 && (
                        <> {failures} {failures === 1 ? 'was' : 'were'} refused and left as{' '}
                            {failures === 1 ? 'it was' : 'they were'} — the reason is on each row.</>
                    )}
                </Alert>
            )}
        </AppModal>
    );
};

export default BulkStartAdvanceModal;
