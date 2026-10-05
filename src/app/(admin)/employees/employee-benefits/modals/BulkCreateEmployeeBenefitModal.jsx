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
import { employeeBenefitApi } from '../utils/employeeBenefitApi';
import { guideAnchor } from '@/guidance/anchor';

const BulkCreateEmployeeBenefitModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    allowanceTypeOptions = [],
    submitting = false,
}) => {
    // Mode: 'batch' (multi-employee) or 'custom' (multi-row table)
    const [activeTab, setActiveTab] = useState('batch');

    // Shared / batch mode state
    const [batchForm, setBatchForm] = useState({
        allowance_type: '',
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
            allowance_type: '',
            effective_from: new Date().toISOString().split('T')[0],
            amount: '',
        },
    ]);

    const [validated, setValidated] = useState(false);

    // Cascading Dependency Dropdowns via useDependencyDropdowns
    const {
        fields: modalFields,
        handleClearFilters: handleModalClearFilters,
    } = useDependencyDropdowns(
        employeeBenefitApi.getUtils,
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
            allowance_type: {
                dependsOn: 'company',
                apiKey: 'allowance_type',
                queryParamKey: 'allowance_type_id',
                responseKey: 'allowance_type',
                label: 'Benefit Type',
                valueKey: 'id',
                labelKey: (item) => `${item.allowance_name} (${item.allowance_code})`,
            },
        },
        { syncUrl: false }
    );

    const employeeField = modalFields.find((f) => f.queryParamKey === 'employee_id');
    const allowanceTypeField = modalFields.find((f) => f.queryParamKey === 'allowance_type_id');

    const resolvedAllowanceOptions = useMemo(() => {
        if (allowanceTypeField?.options?.length) return allowanceTypeField.options;
        if (allowanceTypeOptions?.length) return allowanceTypeOptions;
        return [];
    }, [allowanceTypeField?.options, allowanceTypeOptions]);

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
            console.error('[BulkCreateEmployeeBenefitModal] Failed to load more employees for checkbox list:', err);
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
                console.error('[BulkCreateEmployeeBenefitModal] Checkbox search error:', err);
            }
        }
    };

    useEffect(() => {
        if (show) {
            setValidated(false);
            setBatchForm({
                allowance_type: '',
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
                    allowance_type: '',
                    effective_from: new Date().toISOString().split('T')[0],
                    amount: '',
                },
            ]);
        }
    }, [show]);

    // Handle Custom Line Items
    const handleAddRow = () => {
        setCustomRows((prev) => [
            ...prev,
            {
                id: `row-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
                employee: '',
                employeeLabel: '',
                allowance_type: batchForm.allowance_type || (prev[prev.length - 1]?.allowance_type || ''),
                effective_from: batchForm.effective_from || (prev[prev.length - 1]?.effective_from || new Date().toISOString().split('T')[0]),
                amount: batchForm.amount || '',
            },
        ]);
    };

    const handleRemoveRow = (id) => {
        setCustomRows((prev) => {
            if (prev.length <= 1) return prev;
            return prev.filter((r) => r.id !== id);
        });
    };

    const handleRowChange = (id, field, value, payload) => {
        setCustomRows((prev) =>
            prev.map((r) => {
                if (r.id !== id) return r;
                const updated = { ...r, [field]: value };
                if (field === 'employee' && payload) {
                    updated.employeeLabel = payload.label || payload.name || '';
                }
                return updated;
            })
        );
    };

    // Calculate total count of payload items
    const payloadAllowances = useMemo(() => {
        if (activeTab === 'batch') {
            if (!batchForm.allowance_type || !batchForm.effective_from || !batchForm.amount) {
                return [];
            }
            return selectedEmployeeIds.map((empId) => ({
                employee: empId,
                allowance_type: Number(batchForm.allowance_type),
                effective_from: batchForm.effective_from,
                amount: Number(batchForm.amount),
            }));
        } else {
            return customRows
                .filter((r) => r.employee && r.allowance_type && r.effective_from && Number(r.amount) > 0)
                .map((r) => ({
                    employee: r.employee,
                    allowance_type: Number(r.allowance_type),
                    effective_from: r.effective_from,
                    amount: Number(r.amount),
                }));
        }
    }, [activeTab, batchForm, selectedEmployeeIds, customRows]);

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        setValidated(true);

        if (payloadAllowances.length === 0) {
            return;
        }

        const payload = {
            allowances: payloadAllowances,
        };

        onSubmit(payload);
    };

    const isSubmitDisabled = payloadAllowances.length === 0 || submitting;

    return (
        <AppModal
            guideId="employee-allowances.bulk-create"
            show={show}
            onHide={onHide}
            title="Bulk Assign Employee Benefits"
            size="xl"
            onSubmit={handleSubmit}
            submitLabel={`Bulk Create (${payloadAllowances.length})`}
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <div className="d-flex flex-column gap-3">
                {/* 1. Preselected Company Display */}
                {companies.length > 0 && (
                    <CompanyFilter
                        options={companies}
                        value={preselectedCompany}
                        onChange={() => {}}
                        disabled
                        placeholder="Selected Company"
                    />
                )}

                {/* 2. Mode Navigation Tabs */}
                <Nav {...guideAnchor('employee-allowances.bulk-create.tabs')} variant="pills" className="bg-light p-1 rounded-3 nav-justified">
                    <Nav.Item>
                        <Nav.Link
                            active={activeTab === 'batch'}
                            onClick={() => setActiveTab('batch')}
                            className="py-2 cursor-pointer fw-semibold fs-13 d-flex align-items-center justify-content-center gap-2"
                        >
                            <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-16" />
                            Multi-Employee Batch Assign
                        </Nav.Link>
                    </Nav.Item>
                    <Nav.Item>
                        <Nav.Link
                            active={activeTab === 'custom'}
                            onClick={() => setActiveTab('custom')}
                            className="py-2 cursor-pointer fw-semibold fs-13 d-flex align-items-center justify-content-center gap-2"
                        >
                            <IconifyIcon icon="solar:list-check-broken" className="fs-16" />
                            Custom Line Items Table
                        </Nav.Link>
                    </Nav.Item>
                </Nav>

                {/* 3. Tab 1 Content: Multi-Employee Batch Assign */}
                {activeTab === 'batch' && (
                    <Card className="border shadow-none mb-0">
                        <Card.Body className="p-3">
                            <Row className="g-3 mb-3">
                                <Col md={4} {...guideAnchor('employee-allowances.bulk-create.field.benefit_allowance_type')}>
                                    <UniversalSearchableDropdown
                                        label="Benefit / Allowance Type"
                                        required
                                        placeholder="Select benefit..."
                                        options={resolvedAllowanceOptions}
                                        value={batchForm.allowance_type}
                                        onChange={(e) =>
                                            setBatchForm((prev) => ({ ...prev, allowance_type: e.target.value }))
                                        }
                                        showIcon={false}
                                        disabled={submitting || !preselectedCompany}
                                        isInvalid={validated && !batchForm.allowance_type}
                                    />
                                    {validated && !batchForm.allowance_type && (
                                        <div className="text-danger fs-12 mt-1">Benefit type is required.</div>
                                    )}
                                </Col>
                                <Col md={4} {...guideAnchor('employee-allowances.bulk-create.field.effective_from')}>
                                    <Form.Group>
                                        <Form.Label className="fw-medium">
                                            Effective From <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Control
                                            type="date"
                                            value={batchForm.effective_from}
                                            onChange={(e) =>
                                                setBatchForm((prev) => ({ ...prev, effective_from: e.target.value }))
                                            }
                                            required
                                            isInvalid={validated && !batchForm.effective_from}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={4} {...guideAnchor('employee-allowances.bulk-create.field.amount_bdt')}>
                                    <Form.Group>
                                        <Form.Label className="fw-medium">
                                            Amount (BDT) <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            placeholder="5000"
                                            value={batchForm.amount}
                                            onChange={(e) =>
                                                setBatchForm((prev) => ({ ...prev, amount: e.target.value }))
                                            }
                                            required
                                            isInvalid={validated && (!batchForm.amount || Number(batchForm.amount) <= 0)}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Form.Label className="fw-semibold text-dark fs-13 mb-1">
                                Select Target Employees <span className="text-danger">*</span>
                                {selectedEmployeeIds.length > 0 && (
                                    <Badge bg="primary" className="ms-2">
                                        {selectedEmployeeIds.length} Selected
                                    </Badge>
                                )}
                            </Form.Label>

                            <div {...guideAnchor('employee-allowances.bulk-create.field.employees')}>
                            <SearchableCheckboxList
                                items={checkboxItems}
                                selectedIds={selectedEmployeeIds}
                                onToggle={(id) => {
                                    const idStr = String(id);
                                    setSelectedEmployeeIds((prev) =>
                                        prev.some((x) => String(x) === idStr)
                                            ? prev.filter((x) => String(x) !== idStr)
                                            : [...prev, id]
                                    );
                                }}
                                onSelectAll={(ids, selectAll) => {
                                    if (selectAll) {
                                        setSelectedEmployeeIds((prev) => {
                                            const existingSet = new Set(prev.map(String));
                                            const newItems = ids.filter((id) => !existingSet.has(String(id)));
                                            return [...prev, ...newItems];
                                        });
                                    } else {
                                        const removeSet = new Set(ids.map(String));
                                        setSelectedEmployeeIds((prev) => prev.filter((x) => !removeSet.has(String(x))));
                                    }
                                }}
                                onSearchChange={handleCheckboxSearch}
                                hasMore={employeeField?.hasMore}
                                onLoadMore={handleCheckboxLoadMore}
                                loadMoreLoading={checkboxLoadingMore}
                                placeholder="Search active employees by name, ID, or designation..."
                                searchPlaceholder="Search active employees by name, ID, or designation..."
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
                            {validated && selectedEmployeeIds.length === 0 && (
                                <div className="text-danger fs-12 mt-1">
                                    Please select at least one employee.
                                </div>
                            )}
                        </Card.Body>
                    </Card>
                )}

                {/* 4. Tab 2 Content: Custom Line Items Table */}
                {activeTab === 'custom' && (
                    <Card className="border shadow-none mb-0">
                        <Card.Body className="p-2 p-sm-3">
                            <div className="table-responsive" style={{ maxHeight: '360px' }}>
                                <Table hover size="sm" className="align-middle mb-2">
                                    <thead className="table-light">
                                        <tr>
                                            <th style={{ minWidth: '220px' }}>Employee *</th>
                                            <th style={{ minWidth: '180px' }}>Benefit Type *</th>
                                            <th style={{ width: '150px' }}>Effective From *</th>
                                            <th style={{ width: '130px' }}>Amount *</th>
                                            <th style={{ width: '40px' }} className="text-center"></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {customRows.map((row, idx) => (
                                            <tr key={row.id}>
                                                <td>
                                                    <UniversalSearchableDropdown
                                                        placeholder={employeeField?.placeholder || 'Select employee...'}
                                                        options={employeeField?.options || []}
                                                        fetchOptions={employeeField?.fetchOptions}
                                                        value={row.employee}
                                                        initialLabel={row.employeeLabel}
                                                        onChange={(e, payload) => handleRowChange(row.id, 'employee', e.target.value, payload)}
                                                        showIcon={false}
                                                        size="sm"
                                                        isInvalid={validated && !row.employee}
                                                        hasMore={employeeField?.hasMore}
                                                        nextUrl={employeeField?.nextUrl}
                                                        disabled={employeeField?.disabled || !preselectedCompany}
                                                    />
                                                </td>
                                                <td>
                                                    <UniversalSearchableDropdown
                                                        placeholder="Select benefit..."
                                                        options={resolvedAllowanceOptions}
                                                        value={row.allowance_type}
                                                        onChange={(e) => handleRowChange(row.id, 'allowance_type', e.target.value)}
                                                        showIcon={false}
                                                        size="sm"
                                                        isInvalid={validated && !row.allowance_type}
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
                                    Total Valid Entries: <strong>{payloadAllowances.length}</strong>
                                </span>
                            </div>
                        </Card.Body>
                    </Card>
                )}

                {/* 5. Summary Info Banner */}
                {payloadAllowances.length > 0 && (
                    <div className="alert alert-info py-2 px-3 fs-13 mb-0 d-flex justify-content-between align-items-center">
                        <div className="d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:info-circle-broken" className="fs-18 text-info" />
                            <span>
                                Ready to assign <strong>{payloadAllowances.length}</strong> benefits to employees.
                            </span>
                        </div>
                        <span className="fw-semibold font-monospace">
                            Total: {formatCurrency(payloadAllowances.reduce((acc, x) => acc + (Number(x.amount) || 0), 0))}
                        </span>
                    </div>
                )}
            </div>
        </AppModal>
    );
};

export default BulkCreateEmployeeBenefitModal;
