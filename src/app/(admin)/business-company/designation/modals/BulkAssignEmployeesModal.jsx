'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import { subAnchor } from '@/guidance/anchor';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import { companyDesignationApi } from '../utils/companyDesignationApi';

const BulkAssignEmployeesModal = ({
    show,
    onHide,
    onSubmit,
    targetDesignation = null,
    designations = [],
    companies = [],
    preselectedCompany = '',
    submitting = false,
    guideId,
}) => {
    const [selectedCompany, setSelectedCompany] = useState('');
    const [selectedDesignation, setSelectedDesignation] = useState('');
    const [selectedDepartment, setSelectedDepartment] = useState('');
    const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([]);

    const [employeesList, setEmployeesList] = useState([]);
    const [employeesPage, setEmployeesPage] = useState(1);
    const [employeesHasMore, setEmployeesHasMore] = useState(false);
    const [employeesSearchTerm, setEmployeesSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [departmentsList, setDepartmentsList] = useState([]);
    const [errors, setErrors] = useState({});

    const fetchEmployeesData = useCallback(async (companyId, page = 1, search = '', append = false) => {
        if (!companyId) {
            setEmployeesList([]);
            setEmployeesHasMore(false);
            return;
        }

        if (append) {
            setLoadingMore(true);
        } else {
            setLoading(true);
        }

        try {
            const params = {
                company_id: companyId,
                employee: 'true',
                employees_page: page,
            };
            if (search) {
                params.employee_search = search;
            }
            if (page === 1) {
                params.department = 'true';
            }

            const res = await companyDesignationApi.getUtils(params);
            const employeeData = res?.employees;
            const newEmps = employeeData?.results || (Array.isArray(employeeData) ? employeeData : []);
            const hasNext = Boolean(employeeData?.next);

            setEmployeesHasMore(hasNext);
            setEmployeesPage(page);

            setEmployeesList((prev) => {
                if (!append) return newEmps;
                const existingIds = new Set(prev.map((e) => e.employee_id));
                const filteredNew = newEmps.filter((e) => !existingIds.has(e.employee_id));
                return [...prev, ...filteredNew];
            });

            if (page === 1 && res?.departments) {
                const depts = (res?.departments?.results || res?.departments || []).map((d) => ({
                    value: String(d.id),
                    label: d.department_code ? `${d.name} (${d.department_code})` : d.name,
                }));
                setDepartmentsList(depts);
            }
        } catch (err) {
            console.error('Failed to load employees for bulk assignment:', err);
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    }, []);

    useEffect(() => {
        if (show) {
            const initialCompany = preselectedCompany || targetDesignation?.company || (companies[0]?.id ? String(companies[0].id) : '');
            setSelectedCompany(String(initialCompany || ''));
            setSelectedDesignation(targetDesignation?.id ? String(targetDesignation.id) : '');
            setSelectedDepartment('');
            setSelectedEmployeeIds([]);
            setEmployeesSearchTerm('');
            setEmployeesPage(1);
            setErrors({});

            if (initialCompany) {
                fetchEmployeesData(initialCompany, 1, '', false);
            } else {
                setEmployeesList([]);
                setEmployeesHasMore(false);
            }
        }
    }, [show, targetDesignation, preselectedCompany, companies, fetchEmployeesData]);

    const handleCompanyChange = (newCompanyId) => {
        setSelectedCompany(newCompanyId);
        if (!targetDesignation) {
            setSelectedDesignation('');
        }
        setSelectedDepartment('');
        setSelectedEmployeeIds([]);
        setEmployeesSearchTerm('');
        setEmployeesPage(1);
        fetchEmployeesData(newCompanyId, 1, '', false);
    };

    const handleSearchChange = (searchTerm) => {
        setEmployeesSearchTerm(searchTerm);
        setEmployeesPage(1);
        if (selectedCompany) {
            fetchEmployeesData(selectedCompany, 1, searchTerm, false);
        }
    };

    const handleLoadMore = () => {
        if (loadingMore || !employeesHasMore || !selectedCompany) return;
        const nextPage = employeesPage + 1;
        fetchEmployeesData(selectedCompany, nextPage, employeesSearchTerm, true);
    };

    const designationOptions = useMemo(() => {
        const list = Array.isArray(designations) ? designations : [];
        const filtered = selectedCompany
            ? list.filter((d) => String(d.company) === String(selectedCompany))
            : list;
        return filtered.map((d) => ({
            value: String(d.id),
            label: d.designation_code ? `${d.title} (${d.designation_code})` : d.title,
        }));
    }, [designations, selectedCompany]);

    const employeeCheckboxItems = useMemo(() => {
        return employeesList.map((emp) => {
            const fullName = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
                .filter(Boolean)
                .join(' ');
            return {
                id: emp.employee_id,
                name: fullName || 'Unnamed Employee',
                subtitle: emp.employee_department__name ? `Department: ${emp.employee_department__name}` : 'No Department',
                badgeText: emp.employee_id,
                pills: [
                    {
                        text: emp.employee_designation__title ? `Des: ${emp.employee_designation__title}` : 'Unassigned Des',
                        variant: emp.employee_designation__title ? 'primary' : 'secondary',
                    },
                ],
            };
        });
    }, [employeesList]);

    const handleToggleEmployee = (employeeId) => {
        setSelectedEmployeeIds((prev) => {
            if (prev.includes(employeeId)) {
                return prev.filter((id) => id !== employeeId);
            }
            return [...prev, employeeId];
        });
        if (errors.employees) {
            setErrors((prev) => {
                const next = { ...prev };
                delete next.employees;
                return next;
            });
        }
    };

    const handleSelectAll = (ids, select) => {
        if (select) {
            setSelectedEmployeeIds((prev) => Array.from(new Set([...prev, ...ids])));
        } else {
            setSelectedEmployeeIds((prev) => prev.filter((id) => !ids.includes(id)));
        }
        if (errors.employees) {
            setErrors((prev) => {
                const next = { ...prev };
                delete next.employees;
                return next;
            });
        }
    };

    const validate = () => {
        const newErrors = {};
        if (!selectedCompany) newErrors.company = 'Company is required.';
        if (!selectedDesignation) newErrors.designation = 'Target designation is required.';
        if (selectedEmployeeIds.length === 0) newErrors.employees = 'Select at least one employee to assign.';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!validate()) return;

        const payload = {
            company_id: Number(selectedCompany),
            designation_id: Number(selectedDesignation),
            employee_ids: selectedEmployeeIds,
            department_id: selectedDepartment ? Number(selectedDepartment) : undefined,
        };

        onSubmit(payload);
    };

    return (
        <AppModal
            guideId={guideId}
            show={show}
            onHide={onHide}
            title={targetDesignation ? `Bulk Assign Employees to ${targetDesignation.title}` : 'Bulk Assign Employees to Designation'}
            size="xl"
            onSubmit={handleSubmit}
            submitLabel={`Assign ${selectedEmployeeIds.length} Employee${selectedEmployeeIds.length !== 1 ? 's' : ''}`}
            submitting={submitting || loading}
            submitDisabled={!selectedCompany || !selectedDesignation || selectedEmployeeIds.length === 0}
        >
            <Form onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* Company */}
                    <Col md={targetDesignation ? 6 : 4}>
                        <CompanyFilter
                            options={companies}
                            value={selectedCompany}
                            onChange={(e) => handleCompanyChange(e.target.value)}
                            label="Company"
                            required={true}
                            disabled={submitting || Boolean(targetDesignation?.company)}
                        />
                        {errors.company && (
                            <small className="text-danger d-block mt-1">{errors.company}</small>
                        )}
                    </Col>

                    {/* Target Designation - hidden when target passed internally */}
                    {!targetDesignation && (
                        <Col md={4}>
                            <UniversalSearchableDropdown
                                label="Target Designation"
                                options={designationOptions}
                                value={selectedDesignation}
                                onChange={(e) => {
                                    setSelectedDesignation(e.target.value);
                                    if (errors.designation) {
                                        setErrors((prev) => {
                                            const next = { ...prev };
                                            delete next.designation;
                                            return next;
                                        });
                                    }
                                }}
                                placeholder="Select Target Designation"
                                showIcon={false}
                                required={true}
                                disabled={submitting || !selectedCompany || Boolean(targetDesignation?.id)}
                            />
                            {errors.designation && (
                                <small className="text-danger d-block mt-1">{errors.designation}</small>
                            )}
                        </Col>
                    )}

                    {/* Department (Optional) */}
                    <Col md={targetDesignation ? 6 : 4} {...subAnchor(guideId, 'field.department')}>
                        <UniversalSearchableDropdown
                            label="Department (Optional)"
                            options={departmentsList}
                            value={selectedDepartment}
                            onChange={(e) => setSelectedDepartment(e.target.value)}
                            placeholder="Keep Current or Select Department"
                            showIcon={false}
                            disabled={submitting || loading || !selectedCompany}
                        />
                    </Col>

                    {/* Searchable Checkbox List for Active Employees */}
                    <Col md={12} {...subAnchor(guideId, 'field.employees')}>
                        <SearchableCheckboxList
                            label="Select Active Employees"
                            items={employeeCheckboxItems}
                            selectedIds={selectedEmployeeIds}
                            onToggle={handleToggleEmployee}
                            onSelectAll={handleSelectAll}
                            onSearchChange={handleSearchChange}
                            hasMore={employeesHasMore}
                            onLoadMore={handleLoadMore}
                            loadMoreLoading={loadingMore}
                            loading={loading}
                            placeholder="Search active employees by name, employee ID, current department, or designation..."
                            emptyText={!selectedCompany ? 'Select a company first to load active employees.' : 'No active employees found for the selected company.'}
                            maxHeight="380px"
                            dropdown={false}
                            showIdBadge={true}
                            disabled={submitting || !selectedCompany}
                        />
                        {errors.employees && (
                            <small className="text-danger d-block mt-1">{errors.employees}</small>
                        )}
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
};

export default BulkAssignEmployeesModal;
