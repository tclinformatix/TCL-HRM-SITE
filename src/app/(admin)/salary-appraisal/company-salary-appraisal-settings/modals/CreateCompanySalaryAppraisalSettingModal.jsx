'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Row, Col, Form, Badge, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import CompanyFilter from '@/components/ui/CompanyFilter';
import {
    companySalaryAppraisalSettingsApi,
    MONTH_OPTIONS,
    formatEmployeeFullName,
} from '../utils/companySalaryAppraisalSettingsApi';
import { showToast } from '@/utils/toast';

const INITIAL_FORM_DATA = {
    company: '',
    policy: '',
    month: 7, // Default July
    date: 1, // Default 1st
    skip_employees: [],
};

const CreateCompanySalaryAppraisalSettingModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [formData, setFormData] = useState(INITIAL_FORM_DATA);

    // Employees state for skip_employees picker
    const [employeesList, setEmployeesList] = useState([]);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [loadingMoreEmployees, setLoadingMoreEmployees] = useState(false);
    const [employeesPage, setEmployeesPage] = useState(1);
    const [employeesHasMore, setEmployeesHasMore] = useState(false);
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
    const searchDebounceRef = useRef(null);

    // Reset or initialize on modal open
    useEffect(() => {
        if (show) {
            setFormData({
                ...INITIAL_FORM_DATA,
                company: preselectedCompany ? String(preselectedCompany) : '',
            });
            setEmployeesList([]);
            setEmployeesPage(1);
            setEmployeesHasMore(false);
            setEmployeeSearchTerm('');
        }
    }, [show, preselectedCompany]);

    // Fetch employees whenever company changes
    const fetchEmployees = useCallback(
        async (companyId, page = 1, search = '', append = false) => {
            if (!companyId) {
                setEmployeesList([]);
                setEmployeesHasMore(false);
                return;
            }

            if (append) {
                setLoadingMoreEmployees(true);
            } else {
                setLoadingEmployees(true);
            }

            try {
                const params = {
                    employee: 'true',
                    company_id: companyId,
                    employees_page: page,
                };
                if (search.trim()) {
                    params.employee_search = search.trim();
                }

                const res = await companySalaryAppraisalSettingsApi.getUtils(params);
                const results = res?.employees?.results || [];
                const nextUrl = res?.employees?.next;

                setEmployeesList((prev) => {
                    const existingMap = new Map(prev.map((e) => [String(e.employee_id), e]));
                    if (append) {
                        results.forEach((e) => {
                            if (!existingMap.has(String(e.employee_id))) {
                                existingMap.set(String(e.employee_id), e);
                            }
                        });
                        return Array.from(existingMap.values());
                    }

                    // When replacing the list (e.g. on new search or page 1):
                    // Retain any employee objects that are currently in formData.skip_employees
                    // so SearchableCheckboxList can always display them under SELECTED
                    const selectedSet = new Set((formData.skip_employees || []).map(String));
                    const preservedSelected = prev.filter((e) => selectedSet.has(String(e.employee_id)));

                    const resultMap = new Map(results.map((e) => [String(e.employee_id), e]));
                    preservedSelected.forEach((e) => {
                        if (!resultMap.has(String(e.employee_id))) {
                            resultMap.set(String(e.employee_id), e);
                        }
                    });
                    return Array.from(resultMap.values());
                });

                setEmployeesHasMore(Boolean(nextUrl));
                setEmployeesPage(page);
            } catch (err) {
                showToast(err.message || 'Failed to load employees for the selected company', 'warning');
            } finally {
                setLoadingEmployees(false);
                setLoadingMoreEmployees(false);
            }
        },
        []
    );

    // Trigger fetch on company change
    useEffect(() => {
        if (show && formData.company) {
            fetchEmployees(formData.company, 1, '');
        } else {
            setEmployeesList([]);
            setEmployeesHasMore(false);
        }
    }, [show, formData.company, fetchEmployees]);

    // Debounced search for employees
    const handleEmployeeSearch = (searchTerm) => {
        setEmployeeSearchTerm(searchTerm);
        if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);

        searchDebounceRef.current = setTimeout(() => {
            if (formData.company) {
                fetchEmployees(formData.company, 1, searchTerm, false);
            }
        }, 400);
    };

    const handleLoadMoreEmployees = () => {
        if (!loadingMoreEmployees && employeesHasMore && formData.company) {
            fetchEmployees(formData.company, employeesPage + 1, employeeSearchTerm, true);
        }
    };

    // Format employee checklist items (only show id and name per requirement)
    const employeeCheckboxItems = useMemo(() => {
        return employeesList.map((emp) => ({
            id: String(emp.employee_id),
            name: formatEmployeeFullName(emp),
        }));
    }, [employeesList]);

    const handleToggleEmployee = (id) => {
        const idStr = String(id);
        setFormData((prev) => ({
            ...prev,
            skip_employees: prev.skip_employees.includes(idStr)
                ? prev.skip_employees.filter((x) => x !== idStr)
                : [...prev.skip_employees, idStr],
        }));
    };

    const handleSelectAllEmployees = (ids, isSelectAll) => {
        setFormData((prev) => ({
            ...prev,
            skip_employees: isSelectAll
                ? Array.from(new Set([...prev.skip_employees, ...ids.map(String)]))
                : prev.skip_employees.filter((x) => !ids.map(String).includes(x)),
        }));
    };

    const validate = () => {
        if (!formData.company) {
            showToast('Please select a company', 'warning');
            return false;
        }
        if (formData.policy === '' || isNaN(formData.policy) || Number(formData.policy) < 0) {
            showToast('Please enter a valid policy percentage (>= 0)', 'warning');
            return false;
        }
        const monthNum = Number(formData.month);
        if (!formData.month || isNaN(monthNum) || monthNum < 1 || monthNum > 12) {
            showToast('Please select a valid month', 'warning');
            return false;
        }
        if (formData.date === '' || isNaN(formData.date) || Number(formData.date) < 1 || Number(formData.date) > 31) {
            showToast('Please enter a valid day of the month (1-31)', 'warning');
            return false;
        }
        return true;
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!validate()) return;

        onSubmit({
            company: formData.company,
            policy: String(parseFloat(formData.policy).toFixed(2)),
            date: Number(formData.date),
            month: Number(formData.month),
            skip_employees: formData.skip_employees,
        });
    };

    const companyDropdownOptions = useMemo(() => {
        return companies.map((c) => ({
            value: String(c.id),
            label: c.name + (c.short_name ? ` (${c.short_name})` : ''),
        }));
    }, [companies]);

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Salary Appraisal Setting"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Create Setting"
            submitting={submitting}
            submitDisabled={submitting}
        >
            <Row className="g-3">
                {/* 1. Company Selection */}
                <Col md={12}>
                    <CompanyFilter
                        options={companies}
                        value={formData.company}
                        onChange={(e) => {
                            const val = e?.target ? e.target.value : e;
                            setFormData((prev) => ({
                                ...prev,
                                company: val,
                                skip_employees: [],
                            }));
                        }}
                        label="Company"
                        placeholder="Select Company"
                        valueKey="id"
                        labelKey="name"
                        disabled={submitting}
                        required
                    />
                </Col>

                {/* 2. Appraisal Policy Percentage */}
                <Col md={4}>
                    <Form.Group>
                        <Form.Label className="fw-semibold">
                            Appraisal Policy (%) <span className="text-danger">*</span>
                        </Form.Label>
                        <div className="input-group">
                            <Form.Control
                                type="number"
                                step="0.01"
                                min="0"
                                max="100"
                                placeholder="e.g. 5.00"
                                value={formData.policy}
                                onChange={(e) =>
                                    setFormData((prev) => ({ ...prev, policy: e.target.value }))
                                }
                                required
                            />
                            <span className="input-group-text">%</span>
                        </div>
                        <Form.Text className="text-muted fs-11">
                            Annual percentage increment applied to base salary.
                        </Form.Text>
                    </Form.Group>
                </Col>

                {/* 3. Effective Month */}
                <Col md={4}>
                    <Form.Group>
                        <Form.Label className="fw-semibold">
                            Effective Month <span className="text-danger">*</span>
                        </Form.Label>
                        <UniversalSearchableDropdown
                            options={MONTH_OPTIONS.map((m) => ({
                                value: String(m.value),
                                label: m.label,
                            }))}
                            value={formData.month !== undefined && formData.month !== null ? String(formData.month) : ''}
                            onChange={(e) => {
                                const val = e?.target ? e.target.value : e;
                                setFormData((prev) => ({ ...prev, month: val ? Number(val) : '' }));
                            }}
                            placeholder="Select Month..."
                            showIcon={false}
                        />
                    </Form.Group>
                </Col>

                {/* 4. Effective Day of Month */}
                <Col md={4}>
                    <Form.Group>
                        <Form.Label className="fw-semibold">
                            Execution Day <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="number"
                            min="1"
                            max="31"
                            placeholder="e.g. 1"
                            value={formData.date}
                            onChange={(e) =>
                                setFormData((prev) => ({ ...prev, date: e.target.value }))
                            }
                            required
                        />
                        <Form.Text className="text-muted fs-11">
                            Day of the specified month (1-31).
                        </Form.Text>
                    </Form.Group>
                </Col>

                {/* 5. Skip Employees (Exempt from appraisal) */}
                <Col md={12}>
                    <div className="border rounded-2 p-3 bg-light-subtle">
                        <div className="d-flex align-items-center justify-content-between mb-2">
                            <div>
                                <span className="fw-semibold text-dark fs-13">
                                    Exempted Employees (Skip Appraisal)
                                </span>
                                <p className="text-muted fs-11 mb-0">
                                    Employees selected here will not receive automatic appraisals under this policy.
                                </p>
                            </div>
                            <Badge bg="secondary-subtle" className="text-secondary border fs-12 fw-normal px-2 py-1">
                                {formData.skip_employees.length} Exempted
                            </Badge>
                        </div>

                        {!formData.company ? (
                            <div className="text-center py-4 text-muted fs-13">
                                Please select a company first to configure exempted employees.
                            </div>
                        ) : (
                            <SearchableCheckboxList
                                items={employeeCheckboxItems}
                                selectedIds={formData.skip_employees}
                                onToggle={handleToggleEmployee}
                                onSelectAll={handleSelectAllEmployees}
                                onSearchChange={handleEmployeeSearch}
                                loading={loadingEmployees}
                                hasMore={employeesHasMore}
                                onLoadMore={handleLoadMoreEmployees}
                                loadMoreLoading={loadingMoreEmployees}
                                placeholder="Search employees by ID or name..."
                                emptyText={loadingEmployees ? 'Loading employees...' : 'No employees found for this company'}
                                dropdown={false}
                                maxHeight="240px"
                                showIdBadge={true}
                            />
                        )}
                    </div>
                </Col>
            </Row>
        </AppModal>
    );
};

export default React.memo(CreateCompanySalaryAppraisalSettingModal);
