'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Row, Col, Table, Badge, Form, InputGroup, Spinner, Alert, Card } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';
import { salaryStructureApi } from '../utils/salaryStructureApi';

const CompareSalaryStructuresModal = ({
    show,
    onHide,
    availableStructures = [],
    initialSelectedIds = [],
    prefillBaseSalary = '',
}) => {
    const [selectedIds, setSelectedIds] = useState([]);
    const [baseSalaryInput, setBaseSalaryInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [compareResult, setCompareResult] = useState(null);

    // Initialize or reset when modal opens
    useEffect(() => {
        if (show) {
            const initialIds = Array.isArray(initialSelectedIds) && initialSelectedIds.length >= 2
                ? initialSelectedIds.slice(0, 4)
                : availableStructures.slice(0, 2).map((s) => s.id);
            setSelectedIds(initialIds);
            setBaseSalaryInput(prefillBaseSalary || '');
            setCompareResult(null);

            if (initialIds.length >= 2) {
                runComparison(initialIds, prefillBaseSalary || '');
            }
        } else {
            setCompareResult(null);
            setSelectedIds([]);
            setBaseSalaryInput('');
        }
    }, [show, initialSelectedIds, availableStructures, prefillBaseSalary]);

    const runComparison = async (idsToCompare, customBase) => {
        if (!Array.isArray(idsToCompare) || idsToCompare.length < 2) {
            showToast('Please select at least 2 structures to compare.', 'warning');
            return;
        }

        setLoading(true);
        try {
            const payload = {
                structures: idsToCompare,
            };
            if (customBase && !isNaN(Number(customBase))) {
                payload.base_salary = String(Number(customBase));
            }
            const res = await salaryStructureApi.compare(payload);
            setCompareResult(res);
        } catch (err) {
            showToast(err.message || 'Failed to compare salary structures.', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const handleApplyCompare = (e) => {
        if (e?.preventDefault) e.preventDefault();
        runComparison(selectedIds, baseSalaryInput);
    };

    const checkboxItems = useMemo(() => {
        return (availableStructures || []).map((s) => ({
            id: String(s.id),
            name: s.structure_name,
            subtitle: s.salary_grade_details?.grade_name || (s.salary_type === 'HOURLY' ? 'Hourly' : 'Monthly Base'),
            badgeText: s.salary_type || undefined,
            badgeVariant: 'light',
        }));
    }, [availableStructures]);

    const handleToggleStructure = (toggledId) => {
        const idNum = Number(toggledId);
        let nextIds;
        if (selectedIds.includes(idNum)) {
            nextIds = selectedIds.filter((id) => id !== idNum);
        } else {
            if (selectedIds.length >= 4) {
                showToast('You can compare a maximum of 4 structures simultaneously.', 'warning');
                return;
            }
            nextIds = [...selectedIds, idNum];
        }
        setSelectedIds(nextIds);
        if (nextIds.length >= 2) {
            runComparison(nextIds, baseSalaryInput);
        }
    };

    const handleSelectAll = (ids, select) => {
        if (!select) {
            // Deselect All: clear all selected IDs
            setSelectedIds([]);
            return;
        }

        // Select All: select up to 4 structures
        const numericIds = (ids || []).map(Number);
        const combined = Array.from(new Set([...selectedIds, ...numericIds]));
        const capped = combined.slice(0, 4);

        if (combined.length > 4) {
            showToast('You can compare a maximum of 4 structures simultaneously. Selected first 4.', 'warning');
        }

        setSelectedIds(capped);
        if (capped.length >= 2) {
            runComparison(capped, baseSalaryInput);
        }
    };

    const comparisonList = useMemo(() => {
        return Array.isArray(compareResult?.comparison) ? compareResult.comparison : [];
    }, [compareResult]);

    const summary = compareResult?.summary || {};

    // Collect union of all allowance codes/names and deduction codes/names across all compared structures
    const { allAllowanceKeys, allDeductionKeys } = useMemo(() => {
        const allowMap = new Map();
        const deductMap = new Map();

        comparisonList.forEach((struct) => {
            const allowances = struct?.breakdown?.allowances || [];
            const deductions = struct?.breakdown?.deductions || [];

            allowances.forEach((a) => {
                const key = a.code || a.name;
                if (!allowMap.has(key)) {
                    allowMap.set(key, { name: a.name, code: a.code });
                }
            });

            deductions.forEach((d) => {
                const key = d.code || d.name;
                if (!deductMap.has(key)) {
                    deductMap.set(key, { name: d.name, code: d.code, category: d.category });
                }
            });
        });

        return {
            allAllowanceKeys: Array.from(allowMap.entries()).map(([key, val]) => ({ key, ...val })),
            allDeductionKeys: Array.from(deductMap.entries()).map(([key, val]) => ({ key, ...val })),
        };
    }, [comparisonList]);

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Compare Salary Structures"
            titleIcon="solar:scale-broken"
            size="xl"
            cancelLabel="Close"
            submitLabel="Re-compare"
            submitIcon="solar:refresh-broken"
            submitVariant="outline-primary"
            onSubmit={handleApplyCompare}
            submitting={loading}
        >
            {/* Top Interactive Configuration Strip */}
            <div className="bg-light p-3 rounded border mb-3">
                <Row className="g-2 align-items-end">
                    {/* Structure Selector via SearchableCheckboxList */}
                    <Col xs={12} md={7}>
                        <Form.Label className="fs-11 fw-medium text-muted mb-1 d-flex align-items-center justify-content-between">
                            <span className="d-flex align-items-center gap-1">
                                <IconifyIcon icon="solar:layers-minimalistic-broken" className="text-primary fs-14" />
                                Select Structures to Compare (Min 2, Max 4)
                            </span>
                            <span className="badge bg-primary-subtle text-primary border border-primary-subtle fs-10">
                                {selectedIds.length} selected
                            </span>
                        </Form.Label>
                        <SearchableCheckboxList
                            items={checkboxItems}
                            selectedIds={selectedIds.map(String)}
                            onToggle={handleToggleStructure}
                            onSelectAll={handleSelectAll}
                            placeholder="Search salary structures..."
                            emptyText="No salary structures found"
                            disabled={loading || availableStructures.length === 0}
                            dropdown={true}
                            showIdBadge={false}
                            maxHeight="250px"
                        />
                    </Col>

                    {/* Simulation Base Salary */}
                    <Col xs={12} sm={8} md={3}>
                        <Form.Label className="fs-11 fw-medium text-muted mb-1 d-block" style={{ minHeight: '17px' }}>
                            Simulate Base Salary (Optional)
                        </Form.Label>
                        <InputGroup style={{ height: '42px' }}>
                            <InputGroup.Text className="text-muted bg-transparent border" style={{ height: '42px', borderTopLeftRadius: '8px', borderBottomLeftRadius: '8px' }}>৳</InputGroup.Text>
                            <Form.Control
                                type="number"
                                placeholder="e.g. 40000"
                                value={baseSalaryInput}
                                onChange={(e) => setBaseSalaryInput(e.target.value)}
                                disabled={loading}
                                style={{ height: '42px', borderTopRightRadius: '8px', borderBottomRightRadius: '8px' }}
                            />
                        </InputGroup>
                    </Col>

                    {/* Compare Button */}
                    <Col xs={12} sm={4} md={2}>
                        <Form.Label className="fs-11 fw-medium text-muted mb-1 d-block opacity-0" style={{ minHeight: '17px' }}>
                            Action
                        </Form.Label>
                        <button
                            type="button"
                            className="btn btn-primary w-100 d-flex align-items-center justify-content-center gap-1"
                            onClick={handleApplyCompare}
                            disabled={loading || selectedIds.length < 2}
                            style={{ height: '42px', borderRadius: '8px' }}
                        >
                            <IconifyIcon icon="solar:scale-bold" className="fs-16" />
                            <span>Compare</span>
                        </button>
                    </Col>
                </Row>
            </div>

            {loading ? (
                <div className="text-center py-5">
                    <Spinner animation="border" variant="primary" className="mb-2" />
                    <div className="fs-13 text-muted">Calculating side-by-side financial comparison...</div>
                </div>
            ) : compareResult && comparisonList.length >= 2 ? (
                <>
                    {/* Summary Strip */}
                    <Row className="g-2 mb-3">
                        <Col xs={6} md={3}>
                            <div className="py-2 px-2 rounded border bg-light-subtle text-center">
                                <div className="text-muted fs-11 text-uppercase fw-semibold mb-0.5">Base Salary Used</div>
                                <div className="fs-15 fw-bold text-dark font-monospace">
                                    {compareResult.base_salary_used === 'structure'
                                        ? 'Structure Base'
                                        : !isNaN(Number(compareResult.base_salary_used)) && compareResult.base_salary_used !== null && compareResult.base_salary_used !== ''
                                        ? formatCurrency(compareResult.base_salary_used)
                                        : (compareResult.base_salary_used || '—')}
                                </div>
                            </div>
                        </Col>
                        <Col xs={6} md={3}>
                            <div className="py-2 px-2 rounded border bg-success-subtle text-center">
                                <div className="text-success fs-11 text-uppercase fw-semibold mb-0.5">Highest Net Salary</div>
                                <div className="fs-15 fw-bold text-success font-monospace">
                                    {formatCurrency(summary.highest_net_salary?.net_salary)}
                                </div>
                            </div>
                        </Col>
                        <Col xs={6} md={3}>
                            <div className="py-2 px-2 rounded border bg-warning-subtle text-center">
                                <div className="text-warning-emphasis fs-11 text-uppercase fw-semibold mb-0.5">Lowest Net Salary</div>
                                <div className="fs-15 fw-bold text-warning-emphasis font-monospace">
                                    {formatCurrency(summary.lowest_net_salary?.net_salary)}
                                </div>
                            </div>
                        </Col>
                        <Col xs={6} md={3}>
                            <div className="py-2 px-2 rounded border bg-primary-subtle text-center">
                                <div className="text-primary fs-11 text-uppercase fw-semibold mb-0.5">Difference (Spread)</div>
                                <div className="fs-15 fw-bold text-primary font-monospace">
                                    {formatCurrency(summary.difference_highest_lowest)}
                                </div>
                            </div>
                        </Col>
                    </Row>

                    {/* Symmetrical Side-by-Side Comparison Matrix */}
                    <div className="table-responsive border rounded overflow-hidden">
                        <Table hover className="table-sm fs-12 mb-0 align-middle">
                            <thead className="bg-light-subtle">
                                <tr>
                                    <th style={{ width: '28%' }} className="ps-3 py-2 text-muted fw-semibold">
                                        Component / Metric
                                    </th>
                                    {comparisonList.map((struct) => {
                                        const isHighest =
                                            Number(summary.highest_net_salary?.structure_id) === struct.structure_id &&
                                            Number(summary.difference_highest_lowest) > 0;
                                        return (
                                            <th
                                                key={struct.structure_id}
                                                className="text-end pe-3 py-2"
                                                style={{ width: `${72 / comparisonList.length}%` }}
                                            >
                                                <div className="fw-bold fs-13 d-flex align-items-center justify-content-end gap-1">
                                                    {isHighest && (
                                                        <IconifyIcon icon="solar:crown-minimalistic-bold" className="text-warning fs-14" />
                                                    )}
                                                    <span>{struct.structure_name}</span>
                                                </div>
                                                <small className="text-muted fw-normal fs-10">
                                                    {struct.company_name}
                                                </small>
                                            </th>
                                        );
                                    })}
                                </tr>
                            </thead>
                            <tbody>
                                {/* Base Salary Row */}
                                <tr>
                                    <td className="ps-3 fw-semibold">Monthly Base Salary</td>
                                    {comparisonList.map((struct) => (
                                        <td key={struct.structure_id} className="text-end pe-3 font-monospace fw-semibold">
                                            {formatCurrency(struct.breakdown?.monthly_salary || struct.breakdown?.base_salary)}
                                        </td>
                                    ))}
                                </tr>

                                {/* Allowance Header Category */}
                                <tr className="bg-light-subtle border-top border-bottom">
                                    <td colSpan={comparisonList.length + 1} className="ps-3 py-1.5 fw-bold fs-11 text-uppercase text-success">
                                        <IconifyIcon icon="solar:wallet-money-broken" className="me-1 fs-14" />
                                        Earnings & Allowances
                                    </td>
                                </tr>

                                {allAllowanceKeys.length > 0 ? (
                                    allAllowanceKeys.map((item) => (
                                        <tr key={item.key}>
                                            <td className="ps-3">
                                                <span>{item.name}</span>
                                                {item.code && (
                                                    <small className="text-muted font-monospace ms-1 fs-10">
                                                        ({item.code})
                                                    </small>
                                                )}
                                            </td>
                                            {comparisonList.map((struct) => {
                                                const match = (struct.breakdown?.allowances || []).find(
                                                    (a) => (a.code || a.name) === item.key
                                                );
                                                return (
                                                    <td key={struct.structure_id} className="text-end pe-3 font-monospace">
                                                        {match ? (
                                                            <span className="text-success fw-medium">
                                                                +{formatCurrency(match.amount)}
                                                            </span>
                                                        ) : (
                                                            <span className="text-muted opacity-50">—</span>
                                                        )}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={comparisonList.length + 1} className="ps-3 text-muted py-2">
                                            No allowances configured.
                                        </td>
                                    </tr>
                                )}

                                {/* Total Allowances Row */}
                                <tr className="border-top border-bottom border-success-subtle bg-success bg-opacity-10">
                                    <td className="ps-3 fw-semibold text-success">Total Allowances</td>
                                    {comparisonList.map((struct) => (
                                        <td key={struct.structure_id} className="text-end pe-3 font-monospace fw-bold text-success">
                                            +{formatCurrency(struct.breakdown?.totals?.total_allowances)}
                                        </td>
                                    ))}
                                </tr>

                                {/* Deductions Header Category */}
                                <tr className="bg-light-subtle border-top border-bottom">
                                    <td colSpan={comparisonList.length + 1} className="ps-3 py-1.5 fw-bold fs-11 text-uppercase text-danger">
                                        <IconifyIcon icon="solar:hand-money-broken" className="me-1 fs-14" />
                                        Configured Deductions
                                    </td>
                                </tr>

                                {allDeductionKeys.length > 0 ? (
                                    allDeductionKeys.map((item) => (
                                        <tr key={item.key}>
                                            <td className="ps-3">
                                                <span>{item.name}</span>
                                                {item.code && (
                                                    <small className="text-muted font-monospace ms-1 fs-10">
                                                        ({item.code})
                                                    </small>
                                                )}
                                                {item.category && (
                                                    <span className="badge bg-secondary-subtle text-secondary ms-1 fs-9 px-1">
                                                        {item.category}
                                                    </span>
                                                )}
                                            </td>
                                            {comparisonList.map((struct) => {
                                                const match = (struct.breakdown?.deductions || []).find(
                                                    (d) => (d.code || d.name) === item.key
                                                );
                                                return (
                                                    <td key={struct.structure_id} className="text-end pe-3 font-monospace">
                                                        {match ? (
                                                            <span className="text-danger fw-medium">
                                                                -{formatCurrency(match.amount)}
                                                            </span>
                                                        ) : (
                                                            <span className="text-muted opacity-50">—</span>
                                                        )}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={comparisonList.length + 1} className="ps-3 text-muted py-2">
                                            No deductions configured.
                                        </td>
                                    </tr>
                                )}

                                {/* Total Deductions Row */}
                                <tr className="border-top border-bottom border-danger-subtle bg-danger bg-opacity-10">
                                    <td className="ps-3 fw-semibold text-danger">Total Deductions</td>
                                    {comparisonList.map((struct) => (
                                        <td key={struct.structure_id} className="text-end pe-3 font-monospace fw-bold text-danger">
                                            -{formatCurrency(struct.breakdown?.totals?.total_deductions)}
                                        </td>
                                    ))}
                                </tr>

                                {/* Gross Salary Row */}
                                <tr className="border-top">
                                    <td className="ps-3 fw-bold">Gross Earnings</td>
                                    {comparisonList.map((struct) => (
                                        <td key={struct.structure_id} className="text-end pe-3 font-monospace fw-bold">
                                            {formatCurrency(struct.breakdown?.totals?.gross_salary)}
                                        </td>
                                    ))}
                                </tr>

                                {/* Final Net Take-Home Row */}
                                <tr className="border-top border-2 border-primary bg-primary bg-opacity-10">
                                    <td className="ps-3 fw-bolder text-primary fs-13 py-2.5">
                                        Estimated Net Take-Home Salary
                                    </td>
                                    {comparisonList.map((struct) => {
                                        const isHighest =
                                            Number(summary.highest_net_salary?.structure_id) === struct.structure_id;
                                        return (
                                            <td
                                                key={struct.structure_id}
                                                className={`text-end pe-3 font-monospace fw-bolder fs-14 py-2.5 ${
                                                    isHighest ? 'text-primary' : 'text-light-emphasis'
                                                }`}
                                            >
                                                {formatCurrency(struct.breakdown?.totals?.net_salary)}
                                            </td>
                                        );
                                    })}
                                </tr>
                            </tbody>
                        </Table>
                    </div>
                </>
            ) : (
                <Alert variant="info" className="text-center my-4 py-4">
                    <IconifyIcon icon="solar:scale-broken" className="fs-28 mb-2 d-block mx-auto text-primary" />
                    <h6>Select At Least 2 Salary Structures</h6>
                    <p className="fs-12 text-muted mb-0">
                        Click on the structure tags above to compare their net salary, allowances, and deductions side-by-side.
                    </p>
                </Alert>
            )}
        </AppModal>
    );
};

export default CompareSalaryStructuresModal;
