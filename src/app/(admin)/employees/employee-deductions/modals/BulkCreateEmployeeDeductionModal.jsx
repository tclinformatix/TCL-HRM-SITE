'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Table, Card, Badge, Nav } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import AppButton from '@/components/ui/AppButton';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { employeeDeductionApi } from '../utils/employeeDeductionApi';
import { guideAnchor } from '@/guidance/anchor';

const BulkCreateEmployeeDeductionModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    deductionTypeOptions = [],
    submitting = false,
}) => {
    // Mode: 'batch' (multi-employee with shared deduction type) or 'custom' (multi-row table)
    const [activeTab, setActiveTab] = useState('batch');

    // Shared / batch mode state
    const [batchForm, setBatchForm] = useState({
        deduction_type: '',
        effective_from: new Date().toISOString().split('T')[0],
        amount: '',
    });
    const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([]);

    // Custom line items mode state: array of rows
    const [customRows, setCustomRows] = useState([
        {
            id: 'row-1',
            employee: '',
            employeeLabel: '',
            deduction_type: '',
            effective_from: new Date().toISOString().split('T')[0],
            amount: '',
        },
    ]);

    const [validated, setValidated] = useState(false);

    // 1. Cascading Dependency Dropdowns via useDependencyDropdowns
    const {
        fields: modalFields,
        handleClearFilters: handleModalClearFilters,
    } = useDependencyDropdowns(
        employeeDeductionApi.getUtils,
        {
            company: {
                value: show ? preselectedCompany : '',
                queryParamKey: 'company_id',
            },
            employee: {
                dependsOn: 'company',
                apiKey: 'employee',
                queryParamKey: 'employee_id',
                responseKey: 'employees',
                searchParam: 'employee_search',
                pageParam: 'employees_page',
                label: 'Employee',
                valueKey: 'employee_id',
                labelKey: (emp) => {
                    const name = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
                        .filter(Boolean)
                        .join(' ');
                    const meta = [emp.employee_designation__title, emp.employee_department__name]
                        .filter(Boolean)
                        .join(' • ');
                    return `${name} (${emp.employee_id})${meta ? ' — ' + meta : ''}`;
                },
            },
            deduction_type: {
                dependsOn: 'company',
                apiKey: 'deduction_type',
                queryParamKey: 'deduction_type_id',
                responseKey: 'deduction_type',
                label: 'Deduction Type',
                valueKey: 'id',
                labelKey: (item) => `${item.deduction_name} (${item.deduction_code})`,
            },
        },
        { syncUrl: false }
    );

    const employeeField = modalFields.find((f) => f.queryParamKey === 'employee_id');
    const deductionTypeField = modalFields.find((f) => f.queryParamKey === 'deduction_type_id');

    const effectiveDeductionOptions = useMemo(() => {
        if (deductionTypeField?.options?.length) return deductionTypeField.options;
        if (deductionTypeOptions?.length) return deductionTypeOptions;
        return [];
    }, [deductionTypeField?.options, deductionTypeOptions]);

    // Batch mode SearchableCheckboxList helpers
    const [checkboxSearch, setCheckboxSearch] = useState('');
    const [checkboxSearchResults, setCheckboxSearchResults] = useState(null);
    const [checkboxPage, setCheckboxPage] = useState(1);
    const [checkboxLoadingMore, setCheckboxLoadingMore] = useState(false);

    const checkboxItems = useMemo(() => {
        const rawOptions = employeeField?.options || [];
        let sourceList = checkboxSearchResults || rawOptions;
        if (checkboxSearchResults && selectedEmployeeIds.length > 0) {
            const searchIds = new Set(sourceList.map((e) => String(e.employee_id || e.value || e.id)));
            const selectedFromAll = rawOptions.filter((e) =>
                selectedEmployeeIds.includes(String(e.employee_id || e.value || e.id)) &&
                !searchIds.has(String(e.employee_id || e.value || e.id))
            );
            sourceList = [...selectedFromAll, ...sourceList];
        }
        return sourceList.map((emp) => {
            const name = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
                .filter(Boolean)
                .join(' ');
            const meta = [emp.employee_designation__title, emp.employee_department__name]
                .filter(Boolean)
                .join(' • ');
            const idVal = String(emp.employee_id || emp.value || emp.id);
            return {
                id: idVal,
                name: `${name} (${idVal})`,
                subtitle: meta,
                badgeText: idVal,
                raw: emp,
            };
        });
    }, [checkboxSearchResults, employeeField?.options, selectedEmployeeIds]);

    const handleCheckboxLoadMore = async () => {
        if (checkboxLoadingMore || !employeeField?.hasMore) return;
        setCheckboxLoadingMore(true);
        try {
            const nextPage = checkboxPage + 1;
            await employeeField?.fetchOptions?.('', nextPage);
            setCheckboxPage(nextPage);
        } catch (err) {
            console.error('[BulkCreateEmployeeDeductionModal] Failed to load more employees for checkbox list:', err);
        } finally {
            setCheckboxLoadingMore(false);
        }
    };

    const handleCheckboxSearch = async (searchTerm) => {
        setCheckboxSearch(searchTerm);
        if (!searchTerm?.trim()) {
            setCheckboxSearchResults(null);
            return;
        }
        if (employeeField?.fetchOptions) {
            try {
                const res = await employeeField.fetchOptions(searchTerm.trim(), 1);
                setCheckboxSearchResults(res?.results || []);
            } catch (err) {
                console.error('[BulkCreateEmployeeDeductionModal] Checkbox search error:', err);
            }
        }
    };

    useEffect(() => {
        if (show) {
            setValidated(false);
            setBatchForm({
                deduction_type: '',
                effective_from: new Date().toISOString().split('T')[0],
                amount: '',
            });
            setSelectedEmployeeIds([]);
            setCheckboxSearch('');
            setCheckboxSearchResults(null);
            setCheckboxPage(1);
            setCustomRows([
                {
                    id: 'row-1',
                    employee: '',
                    employeeLabel: '',
                    deduction_type: '',
                    effective_from: new Date().toISOString().split('T')[0],
                    amount: '',
                },
            ]);
        }
    }, [show]);

    // Batch form change
    const handleBatchChange = (field, val) => {
        setBatchForm((prev) => ({ ...prev, [field]: val }));
    };

    // Custom rows handlers
    const handleAddRow = () => {
        setCustomRows((prev) => [
            ...prev,
            {
                id: `row-${Date.now()}-${Math.random()}`,
                employee: '',
                employeeLabel: '',
                deduction_type: batchForm.deduction_type || '',
                effective_from: batchForm.effective_from || new Date().toISOString().split('T')[0],
                amount: batchForm.amount || '',
            },
        ]);
    };

    const handleRemoveRow = (rowId) => {
        if (customRows.length <= 1) return;
        setCustomRows((prev) => prev.filter((r) => r.id !== rowId));
    };

    const handleRowChange = (rowId, field, val, payload) => {
        setCustomRows((prev) =>
            prev.map((r) => {
                if (r.id !== rowId) return r;
                const updated = { ...r, [field]: val };
                if (field === 'employee' && payload) {
                    updated.employeeLabel = payload.label || payload.name || '';
                }
                return updated;
            })
        );
    };

    // Employee checkbox selection handlers
    const handleToggleEmployee = (employeeId) => {
        setSelectedEmployeeIds((prev) => {
            const idStr = String(employeeId);
            if (prev.some((id) => String(id) === idStr)) {
                return prev.filter((id) => String(id) !== idStr);
            }
            return [...prev, employeeId];
        });
    };

    const handleSelectAllEmployees = (ids, select) => {
        if (select) {
            setSelectedEmployeeIds((prev) => {
                const existingSet = new Set(prev.map(String));
                const newItems = ids.filter((id) => !existingSet.has(String(id)));
                return [...prev, ...newItems];
            });
        } else {
            const removeSet = new Set(ids.map(String));
            setSelectedEmployeeIds((prev) => prev.filter((id) => !removeSet.has(String(id))));
        }
    };

    // Prepare payload
    const payloadDeductions = useMemo(() => {
        if (activeTab === 'batch') {
            if (
                !batchForm.deduction_type ||
                !batchForm.amount ||
                !batchForm.effective_from ||
                !selectedEmployeeIds.length
            ) {
                return [];
            }
            return selectedEmployeeIds.map((empId) => ({
                employee: empId,
                deduction_type: Number(batchForm.deduction_type),
                effective_from: batchForm.effective_from,
                amount: Number(batchForm.amount),
            }));
        } else {
            return customRows
                .filter(
                    (r) =>
                        r.employee &&
                        r.deduction_type &&
                        r.amount &&
                        Number(r.amount) > 0 &&
                        r.effective_from
                )
                .map((r) => ({
                    employee: r.employee,
                    deduction_type: Number(r.deduction_type),
                    effective_from: r.effective_from,
                    amount: Number(r.amount),
                }));
        }
    }, [activeTab, batchForm, selectedEmployeeIds, customRows]);

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        setValidated(true);

        if (!payloadDeductions.length) {
            return;
        }

        const payload = {
            deductions: payloadDeductions,
        };

        onSubmit(payload);
    };

    const isSubmitDisabled = !payloadDeductions.length || submitting;

    return (
        <AppModal
            guideId="employee-deductions.bulk-create"
            show={show}
            onHide={onHide}
            title="Bulk Assign Employee Deductions"
            size="xl"
            onSubmit={handleSubmit}
            submitLabel={`Bulk Assign (${payloadDeductions.length} Deductions)`}
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <div className="d-flex flex-column gap-3">
                {/* 1. Preselected Company Info */}
                <Row className="g-2 align-items-center">
                    <Col md={12}>
                        <CompanyFilter
                            options={companies}
                            value={preselectedCompany}
                            valueKey="id"
                            labelKey="name"
                            disabled
                            placeholder="Target Company"
                        />
                    </Col>
                </Row>

                {/* 2. Mode Selector Navigation Tabs */}
                <Nav {...guideAnchor('employee-deductions.bulk-create.tabs')} variant="pills" className="bg-light p-1 rounded border">
                    <Nav.Item className="flex-fill text-center">
                        <Nav.Link
                            active={activeTab === 'batch'}
                            onClick={() => setActiveTab('batch')}
                            className="cursor-pointer py-1 fs-13 fw-semibold"
                        >
                            <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-1 fs-16" />
                            Multi-Employee Batch Mode
                        </Nav.Link>
                    </Nav.Item>
                    <Nav.Item className="flex-fill text-center">
                        <Nav.Link
                            active={activeTab === 'custom'}
                            onClick={() => setActiveTab('custom')}
                            className="cursor-pointer py-1 fs-13 fw-semibold"
                        >
                            <IconifyIcon icon="solar:list-check-broken" className="me-1 fs-16" />
                            Custom Line Items Mode
                        </Nav.Link>
                    </Nav.Item>
                </Nav>

                {/* 3. Batch Mode View */}
                {activeTab === 'batch' && (
                    <Row className="g-3">
                        <Col lg={5} md={12} {...guideAnchor('employee-deductions.bulk-create.field.amount')}>
                            <Card className="border shadow-none h-100">
                                <Card.Header className="bg-light py-2 px-3 border-bottom">
                                    <h6 className="mb-0 fs-13 fw-bold text-dark">
                                        1. Shared Deduction Parameters
                                    </h6>
                                </Card.Header>
                                <Card.Body className="p-3">
                                    <div className="d-flex flex-column gap-3">
                                        <UniversalSearchableDropdown
                                            label="Deduction Type"
                                            required
                                            options={effectiveDeductionOptions}
                                            value={batchForm.deduction_type}
                                            onChange={(e) => handleBatchChange('deduction_type', e.target.value)}
                                            placeholder="Select deduction type"
                                            disabled={submitting || !preselectedCompany}
                                            isInvalid={validated && !batchForm.deduction_type}
                                            feedback="Deduction type is required."
                                        />

                                        <Form.Group controlId="batch-deduction-amount">
                                            <Form.Label className="fs-13 fw-semibold">
                                                Amount <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Control
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                placeholder="0.00"
                                                value={batchForm.amount}
                                                onChange={(e) => handleBatchChange('amount', e.target.value)}
                                                isInvalid={validated && (!batchForm.amount || Number(batchForm.amount) <= 0)}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                Valid deduction amount is required.
                                            </Form.Control.Feedback>
                                        </Form.Group>

                                        <Form.Group controlId="batch-deduction-effective-from">
                                            <Form.Label className="fs-13 fw-semibold">
                                                Effective From <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Control
                                                type="date"
                                                value={batchForm.effective_from}
                                                onChange={(e) => handleBatchChange('effective_from', e.target.value)}
                                                isInvalid={validated && !batchForm.effective_from}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                Effective start date is required.
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </div>
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col lg={7} md={12}>
                            <Card className="border shadow-none h-100">
                                <Card.Header className="bg-light py-2 px-3 border-bottom d-flex justify-content-between align-items-center">
                                    <h6 className="mb-0 fs-13 fw-bold text-dark">
                                        2. Select Beneficiary Employees
                                    </h6>
                                    <Badge bg="primary" className="font-monospace">
                                        {selectedEmployeeIds.length} Selected
                                    </Badge>
                                </Card.Header>
                                <Card.Body className="p-2">
                                    <div {...guideAnchor('employee-deductions.bulk-create.field.employees')}>
                            <SearchableCheckboxList
                                        items={checkboxItems}
                                        selectedIds={selectedEmployeeIds}
                                        onToggle={handleToggleEmployee}
                                        onSelectAll={handleSelectAllEmployees}
                                        onSearchChange={handleCheckboxSearch}
                                        hasMore={employeeField?.hasMore}
                                        onLoadMore={handleCheckboxLoadMore}
                                        loadMoreLoading={checkboxLoadingMore}
                                        placeholder="Search active employees by name, ID, department..."
                                        searchPlaceholder="Search active employees by name, ID, department..."
                                        maxHeight="320px"
                                        dropdown={false}
                                        showIdBadge={true}
                                        disabled={submitting || !preselectedCompany}
                                        emptyText={
                                            !preselectedCompany
                                                ? 'Select a company first to load active employees.'
                                                : 'No active employees found.'
                                        }
                                    />
                            </div>
                                    {validated && !selectedEmployeeIds.length && (
                                        <div className="text-danger fs-12 mt-1 px-1">
                                            Please select at least one employee.
                                        </div>
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* 4. Custom Line Items Table View */}
                {activeTab === 'custom' && (
                    <Card className="border shadow-none">
                        <Card.Header className="bg-light py-2 px-3 border-bottom d-flex justify-content-between align-items-center">
                            <h6 className="mb-0 fs-13 fw-bold text-dark">
                                Individual Employee Deduction Entries
                            </h6>
                            <Badge bg="secondary" className="font-monospace">
                                {customRows.length} Row{customRows.length === 1 ? '' : 's'}
                            </Badge>
                        </Card.Header>
                        <Card.Body className="p-2">
                            <div className="table-responsive" style={{ maxHeight: '380px' }}>
                                <Table bordered hover size="sm" className="align-middle mb-0">
                                    <thead className="table-light sticky-top">
                                        <tr className="fs-12">
                                            <th style={{ width: '40px' }} className="text-center">#</th>
                                            <th style={{ minWidth: '220px' }}>Employee</th>
                                            <th style={{ minWidth: '180px' }}>Deduction Type</th>
                                            <th style={{ width: '150px' }}>Effective From</th>
                                            <th style={{ width: '130px' }}>Amount</th>
                                            <th style={{ width: '50px' }} className="text-center">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {customRows.map((row, idx) => (
                                            <tr key={row.id}>
                                                <td className="text-center text-muted fs-12 font-monospace">
                                                    {idx + 1}
                                                </td>
                                                <td>
                                                    <UniversalSearchableDropdown
                                                        options={employeeField?.options || []}
                                                        fetchOptions={employeeField?.fetchOptions}
                                                        value={row.employee}
                                                        initialLabel={row.employeeLabel}
                                                        onChange={(e, payload) => handleRowChange(row.id, 'employee', e.target.value, payload)}
                                                        placeholder={employeeField?.placeholder || 'Select employee'}
                                                        size="sm"
                                                        isInvalid={validated && !row.employee}
                                                        hasMore={employeeField?.hasMore}
                                                        nextUrl={employeeField?.nextUrl}
                                                        disabled={employeeField?.disabled || !preselectedCompany}
                                                    />
                                                </td>
                                                <td>
                                                    <UniversalSearchableDropdown
                                                        options={effectiveDeductionOptions}
                                                        value={row.deduction_type}
                                                        onChange={(e) => handleRowChange(row.id, 'deduction_type', e.target.value)}
                                                        placeholder="Select type"
                                                        size="sm"
                                                        isInvalid={validated && !row.deduction_type}
                                                        disabled={!preselectedCompany}
                                                    />
                                                </td>
                                                <td>
                                                    <Form.Control
                                                        type="date"
                                                        size="sm"
                                                        value={row.effective_from}
                                                        onChange={(e) => handleRowChange(row.id, 'effective_from', e.target.value)}
                                                        isInvalid={validated && !row.effective_from}
                                                    />
                                                </td>
                                                <td>
                                                    <Form.Control
                                                        type="number"
                                                        size="sm"
                                                        step="0.01"
                                                        min="0"
                                                        placeholder="0.00"
                                                        value={row.amount}
                                                        onChange={(e) => handleRowChange(row.id, 'amount', e.target.value)}
                                                        isInvalid={validated && (!row.amount || Number(row.amount) <= 0)}
                                                    />
                                                </td>
                                                <td className="text-center">
                                                    <AppButton
                                                        variant="ghost-danger"
                                                        size="sm"
                                                        className="p-1"
                                                        onClick={() => handleRemoveRow(row.id)}
                                                        disabled={customRows.length <= 1}
                                                    >
                                                        <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-16" />
                                                    </AppButton>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </div>

                            <div className="d-flex justify-content-between align-items-center mt-2">
                                <AppButton
                                    variant="soft-secondary"
                                    size="sm"
                                    onClick={handleAddRow}
                                    icon="solar:add-circle-broken"
                                >
                                    Add Another Row
                                </AppButton>
                                <span className="text-muted fs-12 font-monospace">
                                    Total Valid Entries: <strong>{payloadDeductions.length}</strong>
                                </span>
                            </div>
                        </Card.Body>
                    </Card>
                )}

                {/* 5. Summary Info Banner */}
                {payloadDeductions.length > 0 && (
                    <div className="alert alert-info py-2 px-3 fs-13 mb-0 d-flex justify-content-between align-items-center">
                        <div className="d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:info-circle-broken" className="fs-18 text-info" />
                            <span>
                                Ready to assign <strong>{payloadDeductions.length}</strong> employee deduction record{payloadDeductions.length === 1 ? '' : 's'}.
                            </span>
                        </div>
                        <span className="fw-semibold font-monospace">
                            Total Value: {formatCurrency(payloadDeductions.reduce((sum, d) => sum + (Number(d.amount) || 0), 0))}
                        </span>
                    </div>
                )}
            </div>
        </AppModal>
    );
};

export default BulkCreateEmployeeDeductionModal;
