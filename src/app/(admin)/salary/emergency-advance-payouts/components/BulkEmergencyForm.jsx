'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Col, Form, Row, Spinner } from 'react-bootstrap';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';

import { emergencyAdvancePayoutApi, errorBody, errorText } from '../utils/emergencyAdvancePayoutApi';
import { runStatusLabel } from '../utils/emergencyMeta';
import { bulkTotal, repeatedRows, rowBelowPaidOut, rowOverCap, rowReady, toBulkRows } from '../utils/payout';

const employeeLabel = (emp) => `${emp.employee_id} - ${[emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
    .filter(Boolean).join(' ')}`;

let nextKey = 1;
const blankRow = (period = '') => ({ key: nextKey++, employee: '', pay_period: period, amount: '', acknowledge_over_cap: false, preview: null });

const ROUTE_CHIP = {
    PAYROLL: { label: 'From payroll', variant: 'success', icon: 'solar:wallet-money-broken' },
    ADVANCE: { label: 'As advance', variant: 'primary', icon: 'solar:hand-money-broken' },
};

/** One employee + period line. A card on a phone, a single line from `lg` up. */
const BulkRow = ({ row, index, companyId, onChange, onPreview, onRemove, canRemove, rowError, repeats }) => {
    const [periods, setPeriods] = useState([]);
    const [loading, setLoading] = useState(false);

    const fetchEmployees = useCallback(async (search, page) => {
        if (!companyId) return { results: [], next: null };
        const res = await emergencyAdvancePayoutApi.getUtils({
            company_id: companyId, employee: 'true', employee_search: (search || '').trim(), employees_page: page,
        });
        return {
            results: (res?.employees?.results || []).map((emp) => ({ value: String(emp.employee_id), label: employeeLabel(emp) })),
            next: res?.employees?.next || null,
        };
    }, [companyId]);

    useEffect(() => {
        if (!companyId || !row.employee) { setPeriods([]); return undefined; }
        let alive = true;
        emergencyAdvancePayoutApi
            .getUtils({ company_id: companyId, employee_id: row.employee, pay_period: 'true', scope: 'create' })
            .then((res) => alive && setPeriods((res?.payperiods?.results || []).map((p) => ({
                value: String(p.id), label: `${p.period_name} — ${runStatusLabel(p.payroll_run_status)}`,
            }))))
            .catch(() => alive && setPeriods([]));
        return () => { alive = false; };
    }, [companyId, row.employee]);

    // As soon as the row names an employee and a period, ask the server what it would become:
    // route, suggested amount, predicted maximum, warnings or a refusal. Nothing is saved.
    useEffect(() => {
        if (!companyId || !row.employee || !row.pay_period) return undefined;
        let alive = true;
        setLoading(true);
        emergencyAdvancePayoutApi
            .bulkCreate({ company_id: companyId, rows: [{ employee: row.employee, pay_period: row.pay_period }] },
                { preview: true })
            .then((res) => alive && onPreview(res?.rows?.[0] || { blocked_reason: 'Could not be checked.' }))
            .catch((err) => alive && onPreview({ blocked_reason: errorText(err, 'Could not be checked.') }))
            .finally(() => alive && setLoading(false));
        return () => { alive = false; };
        // onPreview is recreated by the parent on every render; the row's identity is what matters.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [companyId, row.employee, row.pay_period]);

    const preview = row.preview;
    const chip = preview?.route ? ROUTE_CHIP[preview.route] : null;
    const over = rowOverCap(row);
    // An advance the employee applied for: the amount starts from it; the predicted maximum
    // (never below what it already paid out) is one click away.
    const applied = preview?.suggested_from === 'ADVANCE' ? preview.adopt_advance : null;
    const paidOut = Number(applied?.disbursed_amount || 0);
    const maxChoice = preview?.cap === null || preview?.cap === undefined ? null : Math.max(Number(preview.cap), paidOut);
    const belowPaidOut = rowBelowPaidOut(row);

    return (
        <div className="border rounded-3 p-2 mb-2" data-testid="bulk-row">
            <Row className="g-2 align-items-end">
                <Col xs={12} lg={4}>
                    <UniversalSearchableDropdown
                        label={<Form.Label className="fs-12 mb-1">Employee {index + 1}</Form.Label>}
                        fetchOptions={fetchEmployees}
                        serverSearch
                        value={row.employee}
                        onChange={(e) => onChange({ employee: e.target.value || '', pay_period: '', amount: '', preview: null, acknowledge_over_cap: false })}
                        placeholder="Search by name or ID"
                        size="sm"
                        showIcon={false}
                    />
                </Col>
                <Col xs={12} sm={7} lg={4}>
                    <UniversalSearchableDropdown
                        label={<Form.Label className="fs-12 mb-1">Pay period</Form.Label>}
                        options={periods}
                        value={row.pay_period}
                        onChange={(e) => onChange({ pay_period: e.target.value || '', amount: '', preview: null, acknowledge_over_cap: false })}
                        placeholder={row.employee ? 'Select a period' : 'Pick the employee first'}
                        disabled={!row.employee}
                        size="sm"
                        showIcon={false}
                    />
                </Col>
                <Col xs={9} sm={4} lg={3}>
                    <Form.Label className="fs-12 mb-1 d-flex align-items-center gap-1">
                        Pay now (৳)
                        {loading && <Spinner animation="border" size="sm" style={{ width: '0.75rem', height: '0.75rem' }} />}
                    </Form.Label>
                    <Form.Control
                        size="sm"
                        type="number"
                        min="0"
                        step="0.01"
                        className="font-monospace"
                        placeholder={row.employee && row.pay_period ? 'Working it out…' : 'Pick both first'}
                        value={row.amount}
                        disabled={!row.employee || !row.pay_period}
                        onChange={(e) => onChange({ amount: e.target.value, acknowledge_over_cap: false })}
                    />
                </Col>
                <Col xs={3} sm={1} lg={1} className="text-end">
                    <AppButton
                        variant="soft-danger"
                        size="sm"
                        icon="solar:trash-bin-trash-broken"
                        onClick={onRemove}
                        disabled={!canRemove}
                        title="Remove this row"
                        aria-label={`Remove row ${index + 1}`}
                    />
                </Col>
            </Row>
            {(preview || rowError || repeats) && (
                <div className="d-flex flex-wrap align-items-center gap-2 mt-2 fs-12">
                    {chip && (
                        <span className={`badge bg-${chip.variant}-subtle text-${chip.variant} border border-${chip.variant}-subtle d-inline-flex align-items-center gap-1`}>
                            <IconifyIcon icon={chip.icon} />{chip.label}
                        </span>
                    )}
                    {preview?.cap != null && (
                        <span className="text-muted">Predicted max <span className="font-monospace text-body">{formatCurrency(preview.cap)}</span></span>
                    )}
                    {applied && (
                        <span className="badge bg-primary-subtle text-primary border border-primary-subtle d-inline-flex align-items-center gap-1"
                            title={`Salary advance #${applied.id} (${String(applied.status_display || '').toLowerCase()}) is taken over by this record`}>
                            <IconifyIcon icon="solar:hand-money-broken" />
                            Applied {formatCurrency(applied.advance_amount)} · advance #{applied.id}
                        </span>
                    )}
                    {applied && maxChoice !== null && Number(row.amount || 0) !== maxChoice && (
                        <button type="button" className="btn btn-link btn-sm p-0 fs-12 text-decoration-none"
                            onClick={() => onChange({ amount: String(maxChoice), acknowledge_over_cap: false })}>
                            Use predicted max {formatCurrency(maxChoice)}
                        </button>
                    )}
                    {applied && Number(row.amount || 0) !== Number(applied.advance_amount) && (
                        <button type="button" className="btn btn-link btn-sm p-0 fs-12 text-decoration-none"
                            onClick={() => onChange({ amount: String(applied.advance_amount), acknowledge_over_cap: false })}>
                            Use applied {formatCurrency(applied.advance_amount)}
                        </button>
                    )}
                    {belowPaidOut && (
                        <span className="text-danger">At least {formatCurrency(paidOut)} — already paid out on advance #{applied.id}.</span>
                    )}
                    {preview?.blocked_reason && <span className="text-danger">{preview.blocked_reason}</span>}
                    {rowError && <span className="text-danger">{rowError}</span>}
                    {repeats && <span className="text-danger">Same employee and period as row {repeats}.</span>}
                    {over > 0 && !preview?.blocked_reason && (
                        <Form.Check
                            type="checkbox"
                            id={`bulk-ack-${row.key}`}
                            className="text-warning-emphasis mb-0"
                            label={applied && Number(row.amount || 0) === Number(applied.advance_amount)
                                ? `Applied amount is ${formatCurrency(over)} above the max — I agree`
                                : `${formatCurrency(over)} above the max — I confirm`}
                            checked={row.acknowledge_over_cap}
                            onChange={(e) => onChange({ acknowledge_over_cap: e.target.checked })}
                        />
                    )}
                    {(preview?.warnings || []).map((w) => (
                        <span key={w} className="text-muted w-100"><IconifyIcon icon="solar:info-circle-broken" className="me-1" />{w}</span>
                    ))}
                </div>
            )}
        </div>
    );
};

/**
 * Several employees, several pay periods, one reason. Each row is previewed by the server as
 * soon as it names an employee and a period (route, suggested amount, predicted maximum,
 * warnings, refusals) and the suggested amount is filled in; Record saves every row or none.
 * The parent's submit button calls `submit`, exposed through `onReady`.
 */
const BulkEmergencyForm = ({ companyId, onSaved, onReady }) => {
    const [rows, setRows] = useState(() => [blankRow()]);
    const [reason, setReason] = useState('');
    const [error, setError] = useState('');
    const [rowErrors, setRowErrors] = useState({});

    useEffect(() => { setRows([blankRow()]); }, [companyId]);

    const update = (key, patch) => {
        setRowErrors({});
        setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
    };

    // A preview fills the amount only while the user has not typed one.
    const applyPreview = (key, preview) => {
        setRows((current) => current.map((row) => {
            if (row.key !== key) return row;
            const typed = String(row.amount ?? '').trim();
            const suggested = preview?.suggested_amount;
            return {
                ...row,
                preview,
                amount: typed || suggested === null || suggested === undefined ? row.amount : String(suggested),
            };
        }));
    };

    const ready = rows.filter(rowReady);
    const repeats = useMemo(() => repeatedRows(rows), [rows]);
    const allPreviewed = ready.length > 0 && ready.every((row) => row.preview);
    const anyBlocked = ready.some((row) => row.preview?.blocked_reason || rowBelowPaidOut(row))
        || Object.keys(repeats).length > 0;
    const unconfirmed = ready.some((row) => rowOverCap(row) > 0 && !row.acknowledge_over_cap);
    const canSubmit = allPreviewed && !anyBlocked && !unconfirmed && reason.trim().length > 0;
    const total = useMemo(() => bulkTotal(rows), [rows]);

    const submit = useCallback(async () => {
        setError('');
        try {
            const res = await emergencyAdvancePayoutApi.bulkCreate(
                { company_id: companyId, reason: reason.trim(), rows: toBulkRows(rows) });
            onSaved?.(res);
        } catch (err) {
            const body = errorBody(err);
            if (Array.isArray(body.rows)) {
                const byIndex = {};
                body.rows.forEach((r) => { byIndex[r.index] = r.error; });
                const keys = rows.filter(rowReady).map((r) => r.key);
                setRowErrors(Object.fromEntries(Object.entries(byIndex).map(([i, msg]) => [keys[i], msg])));
            }
            setError(errorText(err, 'Nothing was recorded.'));
            throw err;
        }
    }, [companyId, reason, rows, onSaved]);

    useEffect(() => {
        onReady?.({ submit, canSubmit, count: ready.length, total });
    }, [onReady, submit, canSubmit, ready.length, total]);

    return (
        <div data-testid="bulk-form">
            {rows.map((row, index) => (
                <BulkRow
                    key={row.key}
                    row={row}
                    index={index}
                    companyId={companyId}
                    onChange={(patch) => update(row.key, patch)}
                    onPreview={(preview) => applyPreview(row.key, preview)}
                    onRemove={() => setRows((c) => c.filter((r) => r.key !== row.key))}
                    repeats={repeats[row.key]}
                    canRemove={rows.length > 1}
                    rowError={rowErrors[row.key]}
                />
            ))}
            <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3">
                <AppButton
                    variant="soft-secondary"
                    size="sm"
                    icon="solar:add-circle-broken"
                    onClick={() => setRows((c) => [...c, blankRow(c[c.length - 1]?.pay_period || '')])}
                >
                    Add row
                </AppButton>
                <span className="fs-13 text-muted">
                    {ready.length} row{ready.length === 1 ? '' : 's'} · <span className="font-monospace text-body">{formatCurrency(total)}</span>
                </span>
            </div>
            <Form.Group className="mb-2">
                <Form.Label>Reason <span className="text-danger">*</span></Form.Label>
                <Form.Control
                    as="textarea"
                    rows={2}
                    placeholder="Why do these employees need the money now? (applies to every row)"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                />
            </Form.Group>
            {anyBlocked && (
                <Alert variant="danger" className="fs-13 py-2">Remove or change the rows in red; none is recorded while any is refused.</Alert>
            )}
            {unconfirmed && !anyBlocked && (
                <Alert variant="warning" className="fs-13 py-2">Confirm each amount above its predicted maximum.</Alert>
            )}
            {error && <Alert variant="danger" className="fs-13 mb-0">{error}</Alert>}
        </div>
    );
};

export default BulkEmergencyForm;
