'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Col, Form, Row, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import AppButton from '@/components/ui/AppButton';
import CardTabs from '@/components/ui/CardTabs';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import useOpt from '@/hooks/useOpt';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDate from '@/utils/formatDate';
import { showToast } from '@/utils/toast';
import { payrollRunApi } from '../utils/payrollRunApi';
import { buildDynamicKeys } from '../utils/recordDynamicKeys';
import useRunEmployeeSelection from '../hooks/useRunEmployeeSelection';
import { RunEmployeeSelectionSummary, RunEmployeeSelectionTables } from '../components/RunEmployeeSelection';
import SimulationResultView from '../components/SimulationResultView';
import { BreakdownModal } from './BreakdownModal';
import { LineItemsModal } from './LineItemsModal';
import { OutstandingItemsModal } from './OutstandingItemsModal';

// The Calculate modal's defaults, so a simulation left untouched pays what a run
// calculated with the defaults would.
const DEFAULT_OPTIONS = {
    include_overtime: true,
    include_bonuses: true,
    include_loans: true,
    include_advances: true,
    allowance_taxable: false,
    overtime_taxable: false,
    bonus_taxable: false,
    override_rebate_requirement: true,
    apply_rebate_for_employees: [],
};

const OPTION_SWITCHES = [
    ['include_overtime', 'Include Overtime'],
    ['include_bonuses', 'Include Bonuses'],
    ['include_loans', 'Include Loans'],
    ['include_advances', 'Include Advances'],
    ['allowance_taxable', 'Allowance Taxable'],
    ['overtime_taxable', 'Overtime Taxable'],
    ['bonus_taxable', 'Bonus Taxable'],
    ['override_rebate_requirement', 'Override Rebate'],
];

const HISTORY_PAGE_SIZE = 10;
const NO_RECORDS = [];

// Same parsing the record sheet hands LineItemsModal for progressive tax descriptions.
const parseProgressiveTaxBreakdown = (description) => {
    try {
        const jsonMatch = description.match(/\[.*\]/);
        if (!jsonMatch) return null;
        const cleanedJson = jsonMatch[0]
            .replace(/Decimal\('([^']+)'\)/g, '$1')
            .replace(/'/g, '"');
        return JSON.parse(cleanedJson);
    } catch (error) {
        return null;
    }
};

const isCurrentPeriod = (option) => {
    if (!option?.start_date || !option?.end_date) return false;
    const today = new Date().toISOString().slice(0, 10);
    return option.start_date <= today && today <= option.end_date;
};

/**
 * Simulate a payroll run: pick a pay period, locations and employees the way Create Run
 * does, and see what each employee would be paid — without creating a run or a record.
 * A result worth keeping can be saved under a name and reopened from the History tab.
 */
const SimulatePayrollModal = ({ show, onHide, companies = [], companyId = '' }) => {
    const [tab, setTab] = useState('simulate');
    // A child view shown in place of this modal: the employee picker, or a record's detail.
    const [overlay, setOverlay] = useState(null);

    // ── Setup ────────────────────────────────────────────────────────────────
    const [selectedLocations, setSelectedLocations] = useState([]);
    const [selectedPayPeriod, setSelectedPayPeriod] = useState('');
    const [options, setOptions] = useState(DEFAULT_OPTIONS);
    const periodAutoPicked = useRef(false);

    const { fields, handleFilterChange, handleClearFilters } = useDependencyDropdowns(
        payrollRunApi.getUtils,
        {
            company: { value: companyId, queryParamKey: 'company_id' },
            location: {
                dependsOn: 'company',
                apiKey: 'location',
                queryParamKey: 'location_id',
                responseKey: 'locations',
                pageParam: 'locations_page',
                searchParam: 'location_search',
                label: 'Location',
                valueKey: 'id',
                labelKey: 'name',
            },
            pay_period: {
                dependsOn: 'company',
                value: selectedPayPeriod,
                apiKey: 'pay_period',
                queryParamKey: 'pay_period_id',
                responseKey: 'payperiods',
                pageParam: 'payperiods_page',
                searchParam: 'pay_period_search',
                label: 'Pay Period',
                valueKey: 'id',
                labelKey: 'period_name',
            },
        },
        { syncUrl: false }
    );

    const locationField = fields.find((f) => f.queryParamKey === 'location_id');
    const payPeriodField = fields.find((f) => f.queryParamKey === 'pay_period_id');
    const payPeriodId = payPeriodField?.value || '';

    const locationItems = useMemo(() => (locationField?.options || []).map((loc) => ({
        id: String(loc.value),
        name: loc.label || '',
        subtitle: '',
    })), [locationField?.options]);

    const companyOptions = useOpt(companies, 'id', 'name');

    const sel = useRunEmployeeSelection({
        companyId,
        payPeriodId,
        selectedLocations,
        locationItems,
    });

    const choosePayPeriod = useCallback((value) => {
        setSelectedPayPeriod(value);
        handleFilterChange(payPeriodField?.queryParamKey || 'pay_period_id', value);
    }, [handleFilterChange, payPeriodField?.queryParamKey]);

    // ── Simulation ───────────────────────────────────────────────────────────
    const [result, setResult] = useState(null);
    const [simulating, setSimulating] = useState(false);
    const [simulateError, setSimulateError] = useState('');
    const [saveForm, setSaveForm] = useState({ name: '', notes: '' });
    const [saving, setSaving] = useState(false);
    const [savedName, setSavedName] = useState('');

    const payload = useMemo(() => ({
        company: companyId,
        pay_period: payPeriodId,
        location: selectedLocations,
        employees: sel.allIncludedEmployees.map((emp) => emp.employee_id),
        ...options,
        apply_rebate_for_employees: options.override_rebate_requirement ? options.apply_rebate_for_employees : [],
    }), [companyId, payPeriodId, selectedLocations, sel.allIncludedEmployees, options]);
    const payloadKey = useMemo(() => JSON.stringify(payload), [payload]);

    // The result no longer describes what is selected; it can be looked at, not saved.
    const isStale = Boolean(result && result.payloadKey !== payloadKey);

    const canSimulate = sel.isReady && !sel.verifyLoading && payload.employees.length > 0 && !simulating;

    const runSimulation = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!canSimulate) return;
        setSimulating(true);
        setSimulateError('');
        try {
            const res = await payrollRunApi.simulate(payload);
            setResult({ ...res, payloadKey });
            setSavedName('');
        } catch (err) {
            setResult(null);
            setSimulateError(err.message || 'Simulation failed.');
        } finally {
            setSimulating(false);
        }
    };

    const saveSimulation = async () => {
        if (!result || isStale || !saveForm.name.trim()) return;
        setSaving(true);
        try {
            const res = await payrollRunApi.saveSimulation({
                ...payload,
                name: saveForm.name.trim(),
                notes: saveForm.notes,
                expected_total_net_pay: result.summary?.total_net_pay,
            });
            setSavedName(res.name);
            if (res.totals_changed) {
                // Saving re-runs the calculation; an input moved since the one on screen.
                setResult({ ...res, payloadKey });
                showToast('Saved — figures changed since your last run, so the saved (current) figures are now shown.', 'warning');
            } else {
                showToast('Simulation saved.', 'success');
            }
            setSaveForm({ name: '', notes: '' });
        } catch (err) {
            showToast(err.message || 'Failed to save simulation.', 'danger');
        } finally {
            setSaving(false);
        }
    };

    // ── History ──────────────────────────────────────────────────────────────
    const [history, setHistory] = useState({ results: [], count: 0 });
    const [historyLoading, setHistoryLoading] = useState(false);
    const [historyPage, setHistoryPage] = useState(1);
    const [historySearch, setHistorySearch] = useState('');
    const [historyPeriod, setHistoryPeriod] = useState('');
    const [viewing, setViewing] = useState(null);
    const [viewingLoading, setViewingLoading] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const loadHistory = useCallback(async () => {
        if (!companyId) return;
        setHistoryLoading(true);
        try {
            const res = await payrollRunApi.listSimulations({
                company_id: companyId,
                pay_period_id: historyPeriod,
                search: historySearch.trim(),
                page: historyPage,
                page_size: HISTORY_PAGE_SIZE,
            });
            setHistory({ results: res?.results || [], count: res?.count || 0 });
        } catch (err) {
            showToast(err.message || 'Failed to load saved simulations.', 'danger');
        } finally {
            setHistoryLoading(false);
        }
    }, [companyId, historyPeriod, historySearch, historyPage]);

    useEffect(() => {
        if (!show || tab !== 'history' || viewing) return undefined;
        const timer = setTimeout(loadHistory, 300);
        return () => clearTimeout(timer);
    }, [show, tab, viewing, loadHistory]);

    const openSaved = async (id) => {
        setViewingLoading(true);
        try {
            setViewing(await payrollRunApi.getSimulation(id));
        } catch (err) {
            showToast(err.message || 'Failed to load simulation.', 'danger');
        } finally {
            setViewingLoading(false);
        }
    };

    const confirmDelete = async () => {
        const target = overlay?.simulation;
        if (!target) return;
        setDeleting(true);
        try {
            await payrollRunApi.deleteSimulation(target.id);
            showToast('Simulation deleted.', 'success');
            setOverlay(null);
            if (viewing?.id === target.id) setViewing(null);
            loadHistory();
        } catch (err) {
            showToast(err.message || 'Failed to delete simulation.', 'danger');
        } finally {
            setDeleting(false);
        }
    };

    // ── Opening ──────────────────────────────────────────────────────────────
    // Declared before the pay-period auto-pick below: effects run in order, and this one
    // clears the pay period, so running it second would undo the pick.
    useEffect(() => {
        if (show) {
            setTab('simulate');
            setOverlay(null);
            handleClearFilters();
            setSelectedLocations([]);
            setSelectedPayPeriod('');
            setOptions(DEFAULT_OPTIONS);
            setResult(null);
            setSimulateError('');
            setSaveForm({ name: '', notes: '' });
            setSavedName('');
            setViewing(null);
            setHistoryPage(1);
            setHistorySearch('');
            setHistoryPeriod('');
        }
    }, [show]);

    useEffect(() => {
        if (!show) periodAutoPicked.current = false;
    }, [show]);

    // Start on the pay period covering today, once per opening, so clearing it by hand sticks.
    useEffect(() => {
        if (!show || periodAutoPicked.current || selectedPayPeriod) return;
        const current = (payPeriodField?.options || []).find(isCurrentPeriod);
        if (current) {
            periodAutoPicked.current = true;
            choosePayPeriod(String(current.value));
        }
    }, [show, payPeriodField?.options, selectedPayPeriod, choosePayPeriod]);

    // ── Rendering ────────────────────────────────────────────────────────────
    const shownResult = tab === 'history' ? viewing : result;
    const resultHandlers = {
        onShowLineItems: (record) => setOverlay({ type: 'lineItems', record }),
        onShowOutstanding: (record) => setOverlay({ type: 'outstanding', record }),
        onShowComponentBreakdown: (records) => setOverlay({ type: 'breakdown', records }),
    };

    const rebateCandidates = useMemo(() => sel.allIncludedEmployees.map((emp) => ({
        id: String(emp.employee_id),
        name: emp.employee_full_name || '',
        subtitle: [emp.designation, emp.department].filter(Boolean).join(' · '),
    })), [sel.allIncludedEmployees]);

    const renderSetup = () => (
        <Row className="g-3">
            <Col md={6}>
                <UniversalSearchableDropdown
                    label="Company"
                    options={companyOptions}
                    value={companyId}
                    onChange={() => {}}
                    disabled={true}
                    valueKey="value"
                    labelKey="label"
                    showIcon={false}
                />
            </Col>
            <Col md={6}>
                {payPeriodField?.loading ? (
                    <div className="d-flex align-items-center gap-2 py-3 border rounded px-3">
                        <Spinner animation="border" size="sm" variant="primary" />
                        <small className="text-muted">Loading pay periods...</small>
                    </div>
                ) : (
                    <UniversalSearchableDropdown
                        label="Pay Period"
                        options={payPeriodField?.options || []}
                        value={payPeriodId}
                        onChange={(e) => choosePayPeriod(e.target.value)}
                        disabled={!companyId || payPeriodField?.disabled}
                        placeholder="Select Pay Period"
                        valueKey="value"
                        labelKey="label"
                        showIcon={false}
                    />
                )}
            </Col>
            <Col md={6}>
                {locationField?.loading ? (
                    <div className="d-flex align-items-center gap-2 py-3 border rounded px-3">
                        <Spinner animation="border" size="sm" variant="primary" />
                        <small className="text-muted">Loading locations...</small>
                    </div>
                ) : (
                    <SearchableCheckboxList
                        label="Locations"
                        items={locationItems}
                        selectedIds={selectedLocations.map(String)}
                        onToggle={(id) => setSelectedLocations((prev) => {
                            const idStr = String(id);
                            return prev.map(String).includes(idStr)
                                ? prev.filter((val) => String(val) !== idStr)
                                : [...prev, idStr];
                        })}
                        onSelectAll={(ids, select) => setSelectedLocations((prev) => (select
                            ? Array.from(new Set([...prev.map(String), ...ids.map(String)]))
                            : prev.filter((val) => !ids.map(String).includes(String(val)))))}
                        placeholder="Search locations..."
                        maxHeight="200px"
                        required
                        disabled={!companyId}
                        showIdBadge={false}
                        emptyText="No locations available"
                    />
                )}
            </Col>
            <Col md={6}>
                <Form.Label className="fw-semibold">Calculation Options</Form.Label>
                <Row className="g-2">
                    {OPTION_SWITCHES.map(([key, label]) => (
                        <Col xs={6} key={key}>
                            <Form.Check
                                type="switch"
                                id={`sim-${key}`}
                                label={label}
                                checked={!!options[key]}
                                onChange={(e) => setOptions((prev) => ({ ...prev, [key]: e.target.checked }))}
                                disabled={simulating}
                            />
                        </Col>
                    ))}
                </Row>
                {options.override_rebate_requirement && (
                    <div className="mt-2">
                        <SearchableCheckboxList
                            label="Apply Rebate For"
                            items={rebateCandidates}
                            selectedIds={options.apply_rebate_for_employees.map(String)}
                            onToggle={(id) => setOptions((prev) => {
                                const idStr = String(id);
                                const current = prev.apply_rebate_for_employees.map(String);
                                return {
                                    ...prev,
                                    apply_rebate_for_employees: current.includes(idStr)
                                        ? current.filter((v) => v !== idStr)
                                        : [...current, idStr],
                                };
                            })}
                            onSelectAll={(ids, select) => setOptions((prev) => {
                                const current = prev.apply_rebate_for_employees.map(String);
                                return {
                                    ...prev,
                                    apply_rebate_for_employees: select
                                        ? Array.from(new Set([...current, ...ids.map(String)]))
                                        : current.filter((v) => !ids.map(String).includes(v)),
                                };
                            })}
                            placeholder="Search included employees..."
                            maxHeight="160px"
                            showIdBadge={true}
                            emptyText="Select locations and a pay period first."
                        />
                    </div>
                )}
            </Col>
            <Col md={12}>
                <RunEmployeeSelectionSummary sel={sel} onOpen={() => setOverlay({ type: 'picker' })} />
            </Col>
        </Row>
    );

    const renderSimulateTab = () => (
        <>
            <Alert variant="info" className="py-2 fs-13 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:shield-check-broken" className="fs-18 flex-shrink-0" />
                <span>
                    A simulation runs the real payroll calculation but creates no payroll run and no
                    payroll record. Only saving it keeps a copy, here, for viewing later.
                </span>
            </Alert>

            {renderSetup()}

            {simulateError && (
                <Alert variant="danger" className="mt-3 mb-0 py-2 fs-13">{simulateError}</Alert>
            )}

            {simulating && (
                <div className="d-flex align-items-center justify-content-center gap-2 py-5 text-muted">
                    <Spinner animation="border" size="sm" variant="primary" />
                    Calculating {payload.employees.length} employee(s)...
                </div>
            )}

            {!simulating && result && (
                <div className="mt-4 pt-3 border-top">
                    <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-3">
                        <div>
                            <h5 className="mb-0">Simulation Result</h5>
                            <div className="text-muted fs-12">
                                {result.pay_period?.name} · {(result.locations || []).map((l) => l.name).join(', ')}
                            </div>
                        </div>
                        {savedName ? (
                            <span className="badge bg-success-subtle text-success border border-success-subtle fs-12 px-3 py-2">
                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                Saved as “{savedName}”
                            </span>
                        ) : (
                            <div className="d-flex flex-wrap align-items-center gap-2">
                                <Form.Control
                                    size="sm"
                                    placeholder="Name, e.g. Jan — before increments"
                                    value={saveForm.name}
                                    onChange={(e) => setSaveForm((prev) => ({ ...prev, name: e.target.value }))}
                                    style={{ width: 240 }}
                                    maxLength={100}
                                    disabled={isStale}
                                />
                                <Form.Control
                                    size="sm"
                                    placeholder="Notes (optional)"
                                    value={saveForm.notes}
                                    onChange={(e) => setSaveForm((prev) => ({ ...prev, notes: e.target.value }))}
                                    style={{ width: 200 }}
                                    disabled={isStale}
                                />
                                <AppButton
                                    size="sm"
                                    variant="primary"
                                    icon="solar:diskette-broken"
                                    onClick={saveSimulation}
                                    loading={saving}
                                    disabled={isStale || !saveForm.name.trim() || saving}
                                >
                                    Save Simulation
                                </AppButton>
                            </div>
                        )}
                    </div>
                    {isStale && (
                        <Alert variant="warning" className="py-2 fs-13">
                            The selection or options changed after this simulation. Run it again to see
                            and save figures for the current selection.
                        </Alert>
                    )}
                    <SimulationResultView result={result} {...resultHandlers} />
                </div>
            )}
        </>
    );

    const historyPages = Math.max(1, Math.ceil(history.count / HISTORY_PAGE_SIZE));

    const renderHistoryList = () => (
        <>
            <div className="d-flex flex-wrap gap-2 mb-3">
                <Form.Control
                    size="sm"
                    placeholder="Search by name or notes..."
                    value={historySearch}
                    onChange={(e) => { setHistorySearch(e.target.value); setHistoryPage(1); }}
                    style={{ width: 260 }}
                />
                <div style={{ width: 260 }}>
                    <UniversalSearchableDropdown
                        options={payPeriodField?.options || []}
                        value={historyPeriod}
                        onChange={(e) => { setHistoryPeriod(e.target.value || ''); setHistoryPage(1); }}
                        placeholder="All Pay Periods"
                        valueKey="value"
                        labelKey="label"
                        size="sm"
                        showIcon={false}
                    />
                </div>
            </div>

            <div className="table-responsive border rounded">
                <table className="table table-hover align-middle mb-0 fs-13">
                    <thead className="bg-light-subtle">
                        <tr>
                            <th>Name</th>
                            <th>Pay Period</th>
                            <th>Locations</th>
                            <th className="text-end">Employees</th>
                            <th className="text-end">Net Pay</th>
                            <th>Saved</th>
                            <th className="text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {historyLoading && (
                            <tr><td colSpan={7} className="text-center py-4">
                                <Spinner animation="border" size="sm" variant="primary" />
                            </td></tr>
                        )}
                        {!historyLoading && history.results.length === 0 && (
                            <tr><td colSpan={7} className="text-center text-muted py-4">
                                No saved simulations{historySearch || historyPeriod ? ' match these filters' : ' yet'}.
                            </td></tr>
                        )}
                        {!historyLoading && history.results.map((row) => (
                            <tr key={row.id} onClick={() => openSaved(row.id)} style={{ cursor: 'pointer' }}>
                                <td>
                                    <div className="fw-semibold">{row.name}</div>
                                    {row.notes && <div className="text-muted fs-11">{row.notes}</div>}
                                </td>
                                <td>{row.pay_period?.name}</td>
                                <td className="fs-12">{(row.locations || []).map((l) => l.name).join(', ')}</td>
                                <td className="text-end">
                                    {row.summary?.total_employees}
                                    {row.error_count > 0 && (
                                        <span className="badge bg-danger-subtle text-danger ms-1" title="Employees that could not be calculated">
                                            {row.error_count} failed
                                        </span>
                                    )}
                                </td>
                                <td className="text-end font-monospace">{formatCurrency(parseFloat(row.summary?.total_net_pay) || 0)}</td>
                                <td className="fs-12">
                                    <div>{formatDate(row.created_at)}</div>
                                    <div className="text-muted">{row.created_by || '—'}</div>
                                </td>
                                <td className="text-center" onClick={(e) => e.stopPropagation()}>
                                    <div className="d-inline-flex gap-1">
                                        <AppButton size="sm" variant="soft-primary" icon="solar:eye-broken"
                                            title="View" onClick={() => openSaved(row.id)} />
                                        <AppButton size="sm" variant="soft-danger" icon="solar:trash-bin-trash-broken"
                                            title="Delete" onClick={() => setOverlay({ type: 'delete', simulation: row })} />
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {historyPages > 1 && (
                <div className="d-flex justify-content-end align-items-center gap-2 mt-2 fs-13">
                    <AppButton size="sm" variant="outline-secondary" icon="solar:alt-arrow-left-broken"
                        disabled={historyPage <= 1} onClick={() => setHistoryPage((p) => p - 1)} />
                    <span>Page {historyPage} of {historyPages}</span>
                    <AppButton size="sm" variant="outline-secondary" icon="solar:alt-arrow-right-broken"
                        disabled={historyPage >= historyPages} onClick={() => setHistoryPage((p) => p + 1)} />
                </div>
            )}
        </>
    );

    const renderHistoryTab = () => {
        if (viewingLoading) {
            return (
                <div className="d-flex justify-content-center py-5">
                    <Spinner animation="border" variant="primary" />
                </div>
            );
        }
        if (!viewing) return renderHistoryList();
        return (
            <>
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                    <div>
                        <AppButton size="sm" variant="link" className="px-0" icon="solar:alt-arrow-left-broken"
                            onClick={() => setViewing(null)}>
                            Back to saved simulations
                        </AppButton>
                        <h5 className="mb-0">{viewing.name}</h5>
                        <div className="text-muted fs-12">
                            {viewing.pay_period?.name} · {(viewing.locations || []).map((l) => l.name).join(', ')}
                            {' · '}saved {formatDate(viewing.created_at)}{viewing.created_by ? ` by ${viewing.created_by}` : ''}
                        </div>
                        {viewing.notes && <div className="fs-13 mt-1">{viewing.notes}</div>}
                    </div>
                    <AppButton size="sm" variant="outline-danger" icon="solar:trash-bin-trash-broken"
                        onClick={() => setOverlay({ type: 'delete', simulation: viewing })}>
                        Delete
                    </AppButton>
                </div>
                <Alert variant="secondary" className="py-2 fs-12">
                    Figures as calculated when this simulation was saved. Later changes to salaries,
                    attendance or loans are not reflected.
                </Alert>
                <SimulationResultView result={viewing} {...resultHandlers} />
            </>
        );
    };

    const overlayRecords = overlay?.type === 'breakdown' ? overlay.records : NO_RECORDS;
    const breakdownKeys = useMemo(() => buildDynamicKeys(overlayRecords), [overlayRecords]);

    return (
        <>
            <AppModal
                show={show && !overlay}
                onHide={onHide}
                title={
                    <span className="d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:test-tube-broken" />
                        <span>Simulate Payroll</span>
                    </span>
                }
                size="xl"
                dialogClassName="modal-full-width"
                onSubmit={runSimulation}
                submitLabel={result && !isStale ? 'Run Again' : 'Run Simulation'}
                submitIcon="solar:play-circle-broken"
                submitting={simulating}
                submitDisabled={!canSimulate}
                showSubmit={tab === 'simulate'}
                cancelLabel="Close"
            >
                <CardTabs
                    tabs={[
                        { eventKey: 'simulate', label: 'Simulate', icon: 'solar:calculator-broken' },
                        { eventKey: 'history', label: 'History', icon: 'solar:history-broken' },
                    ]}
                    activeKey={tab}
                    onSelect={(key) => setTab(key)}
                />
                <div className="pt-3">
                    {tab === 'simulate' ? renderSimulateTab() : renderHistoryTab()}
                </div>
            </AppModal>

            <AppModal
                show={show && overlay?.type === 'picker'}
                onHide={() => setOverlay(null)}
                title="Include / Exclude Employees"
                size="xl"
                dialogClassName="modal-full-width"
                bodyClassName="create-run-modal-body"
                onSubmit={(e) => {
                    if (e?.preventDefault) e.preventDefault();
                    setOverlay(null);
                }}
                submitLabel="Done"
                cancelLabel="Back to Simulation"
            >
                <RunEmployeeSelectionTables sel={sel} />
            </AppModal>

            <LineItemsModal
                show={show && overlay?.type === 'lineItems'}
                onHide={() => setOverlay(null)}
                employeeName={overlay?.record?.employee_name}
                lineItems={overlay?.record?.line_items || []}
                formatCurrency={formatCurrency}
                parseProgressiveTaxBreakdown={parseProgressiveTaxBreakdown}
            />

            <OutstandingItemsModal
                show={show && overlay?.type === 'outstanding'}
                onHide={() => setOverlay(null)}
                employeeName={overlay?.record?.employee_name}
                outstandingItems={overlay?.record?.outstanding_items || []}
                formatCurrency={formatCurrency}
            />

            <BreakdownModal
                show={show && overlay?.type === 'breakdown'}
                onHide={() => setOverlay(null)}
                records={overlayRecords}
                dynamicKeys={breakdownKeys}
            />

            <AppModal
                show={show && overlay?.type === 'delete'}
                onHide={() => setOverlay(null)}
                title="Delete Simulation"
                onSubmit={confirmDelete}
                submitLabel="Delete"
                submitVariant="danger"
                submitting={deleting}
                cancelLabel="Keep"
            >
                Delete the saved simulation <strong>{overlay?.simulation?.name}</strong>? This only removes
                the saved preview; no payroll is affected.
            </AppModal>
        </>
    );
};

export default SimulatePayrollModal;
