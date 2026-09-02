'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Row, Col, Form, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import { useDependencyDropdowns } from '@/hooks/useDependencyDropdowns';
import { toggleEmployeeId } from '@/utils/employeeToggle';
import { signatoryLayerApi } from '../utils/signatoryLayerApi';

const CreateSignatoryLayerModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    preselectedLocation = '',
    preselectedPolicy = '',
    submitting = false,
}) => {
    const [selectedCompany, setSelectedCompany] = useState(preselectedCompany || '');
    const [formData, setFormData] = useState({
        company_leave_policy: preselectedPolicy || '',
        signatory_location: preselectedLocation || '',
        signatory_department: '',
    });
    const [employeesList, setEmployeesList] = useState([]);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [loadingMoreEmployees, setLoadingMoreEmployees] = useState(false);
    const [employeeNextUrl, setEmployeeNextUrl] = useState(null);
    const [selectedSignatories, setSelectedSignatories] = useState([]);
    const [errors, setErrors] = useState({});
    const cachedEmployeesRef = useRef(new Map());

    // 1. Cascading Dependency Dropdowns Schema
    const dropdownFieldsConfig = useMemo(
        () => ({
            company: {
                value: selectedCompany,
                queryParamKey: 'company_id',
            },
            policy: {
                dependsOn: 'company',
                apiKey: 'leave',
                responseKey: 'leave',
                queryParamKey: 'policy_id',
                label: 'Leave Policy',
                valueKey: 'id',
                labelKey: 'leave_type',
            },
            location: {
                dependsOn: 'company',
                apiKey: 'location',
                responseKey: 'locations',
                queryParamKey: 'location_id',
                label: 'Location',
                valueKey: 'id',
                labelKey: (item) =>
                    item.location_code ? `${item.name} (${item.location_code})` : item.name,
            },
            department: {
                dependsOn: 'company',
                optionalDependsOn: 'location',
                apiKey: 'department',
                responseKey: 'departments',
                queryParamKey: 'department_id',
                label: 'Department',
                valueKey: 'id',
                labelKey: (item) =>
                    item.department_code ? `${item.name} (${item.department_code})` : item.name,
                extraParams: formData.signatory_location
                    ? { location_id: formData.signatory_location }
                    : {},
            },
        }),
        [selectedCompany, formData.signatory_location]
    );

    const {
        fields = [],
    } = useDependencyDropdowns(signatoryLayerApi.getUtils, dropdownFieldsConfig, {
        syncUrl: false,
    });

    const policyField = fields.find((f) => f.name === 'policy' || f.queryParamKey === 'policy_id');
    const locationField = fields.find((f) => f.name === 'location' || f.queryParamKey === 'location_id');
    const departmentField = fields.find((f) => f.name === 'department' || f.queryParamKey === 'department_id');

    // 2. Load Employees when Company changes
    const loadEmployees = useCallback(async (companyId, search = '') => {
        if (!companyId) {
            setEmployeesList([]);
            return;
        }
        setLoadingEmployees(true);
        try {
            const params = {
                company_id: companyId,
                employee: 'true',
                employees_page: 1,
            };
            if (search) {
                params.employee_search = search;
            }
            const empRes = await signatoryLayerApi.getUtils(params);
            const empData = empRes?.employees || {};
            const rawResults = empData.results || empData || [];

            const formatted = rawResults.map((item) => {
                const fullName = [
                    item.employee_first_name,
                    item.employee_middle_name,
                    item.employee_last_name,
                ]
                    .filter(Boolean)
                    .join(' ') || item.name || item.employee_id;

                const subtitle = [
                    item.employee_designation__title || item.designation,
                    item.employee_department__name || item.department,
                ]
                    .filter(Boolean)
                    .join(' • ');

                const empObj = {
                    id: String(item.employee_id),
                    name: `${fullName} (${item.employee_id})`,
                    subtitle: subtitle || 'Employee',
                };
                cachedEmployeesRef.current.set(empObj.id, empObj);
                return empObj;
            });

            setEmployeesList(formatted);
            setEmployeeNextUrl(empData.next || null);
        } catch (err) {
            console.error('Failed to load employees:', err);
        } finally {
            setLoadingEmployees(false);
        }
    }, []);

    // 3. Load More Employees for pagination
    const handleLoadMoreEmployees = async () => {
        if (!employeeNextUrl || loadingMoreEmployees) return;
        setLoadingMoreEmployees(true);
        try {
            const urlObj = new URL(
                employeeNextUrl,
                typeof window !== 'undefined' ? window.location.origin : undefined
            );
            const params = {};
            urlObj.searchParams.forEach((v, k) => {
                params[k] = v;
            });
            if (selectedCompany && !params.company_id) {
                params.company_id = selectedCompany;
            }

            const empRes = await signatoryLayerApi.getUtils(params);
            const empData = empRes?.employees || {};
            const rawResults = empData.results || [];

            const newItems = rawResults.map((item) => {
                const fullName = [
                    item.employee_first_name,
                    item.employee_middle_name,
                    item.employee_last_name,
                ]
                    .filter(Boolean)
                    .join(' ') || item.name || item.employee_id;

                const subtitle = [
                    item.employee_designation__title || item.designation,
                    item.employee_department__name || item.department,
                ]
                    .filter(Boolean)
                    .join(' • ');

                const empObj = {
                    id: String(item.employee_id),
                    name: `${fullName} (${item.employee_id})`,
                    subtitle: subtitle || 'Employee',
                };
                cachedEmployeesRef.current.set(empObj.id, empObj);
                return empObj;
            });

            setEmployeesList((prev) => {
                const existingIds = new Set(prev.map((e) => e.id));
                const uniqueNew = newItems.filter((e) => !existingIds.has(e.id));
                return [...prev, ...uniqueNew];
            });
            setEmployeeNextUrl(empData.next || null);
        } catch (err) {
            console.error('Failed to load more employees:', err);
        } finally {
            setLoadingMoreEmployees(false);
        }
    };

    // Reset when modal opens
    useEffect(() => {
        if (show) {
            const comp = preselectedCompany || (companies[0]?.id ? String(companies[0].id) : '');
            setSelectedCompany(comp);
            setFormData({
                company_leave_policy: preselectedPolicy ? String(preselectedPolicy) : '',
                signatory_location: preselectedLocation ? String(preselectedLocation) : '',
                signatory_department: '',
            });
            setSelectedSignatories([]);
            setErrors({});
            cachedEmployeesRef.current = new Map();
            if (comp) {
                loadEmployees(comp, '');
            }
        }
    }, [show, preselectedCompany, preselectedLocation, preselectedPolicy, companies, loadEmployees]);

    const handleCompanyChange = (e) => {
        const newComp = e.target.value;
        setSelectedCompany(newComp);
        setFormData({
            company_leave_policy: '',
            signatory_location: '',
            signatory_department: '',
        });
        setSelectedSignatories([]);
        if (newComp) {
            loadEmployees(newComp, '');
        }
    };

    const toggleEmployee = (empId) => {
        const updated = toggleEmployeeId(empId, selectedSignatories);
        setSelectedSignatories(updated);
        if (errors.signatories && updated.length > 0) {
            setErrors((prev) => ({ ...prev, signatories: null }));
        }
    };

    const handleSelectAll = (ids, select) => {
        const stringIds = ids.map(String);
        const currentStringIds = selectedSignatories.map(String);
        let newSelection;
        if (select) {
            newSelection = Array.from(new Set([...currentStringIds, ...stringIds]));
        } else {
            newSelection = currentStringIds.filter((id) => !stringIds.includes(id));
        }
        setSelectedSignatories(newSelection);
        if (errors.signatories && newSelection.length > 0) {
            setErrors((prev) => ({ ...prev, signatories: null }));
        }
    };

    const displayEmployeesList = useMemo(() => {
        const list = [...employeesList];
        const listIds = new Set(list.map((e) => e.id));

        selectedSignatories.forEach((id) => {
            const strId = String(id);
            if (!listIds.has(strId)) {
                const cached = cachedEmployeesRef.current.get(strId) || {
                    id: strId,
                    name: `Employee (${strId})`,
                    subtitle: '',
                };
                list.push(cached);
            }
        });
        return list;
    }, [employeesList, selectedSignatories]);

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();

        const newErrors = {};
        if (!selectedCompany) newErrors.company = 'Company is required';
        if (!formData.company_leave_policy) newErrors.company_leave_policy = 'Leave Policy is required';
        if (!formData.signatory_location) newErrors.signatory_location = 'Signatory Location is required';
        if (!selectedSignatories || selectedSignatories.length === 0) {
            newErrors.signatories = 'At least one signatory employee is required';
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        const payload = {
            company: Number(selectedCompany),
            company_leave_policy: Number(formData.company_leave_policy),
            signatory_location: Number(formData.signatory_location),
            signatories: selectedSignatories.map(String),
            signatory_department: formData.signatory_department ? Number(formData.signatory_department) : null,
        };

        onSubmit(payload);
    };

    const isSubmitDisabled =
        !selectedCompany ||
        !formData.company_leave_policy ||
        !formData.signatory_location ||
        selectedSignatories.length === 0 ||
        submitting;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Signatory Layer"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Create Signatory Layer"
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Row className="g-3">
                {/* 1. Company Selector */}
                {companies.length > 0 && (
                    <Col md={12}>
                        <CompanyFilter
                            options={companies}
                            value={selectedCompany}
                            onChange={handleCompanyChange}
                            required
                            disabled={Boolean(preselectedCompany) || submitting}
                        />
                        {errors.company && (
                            <div className="text-danger fs-12 mt-1">{errors.company}</div>
                        )}
                    </Col>
                )}

                {/* 2. Leave Policy */}
                <Col md={6}>
                    <Form.Group>
                        <UniversalSearchableDropdown
                            label="Leave Policy"
                            options={policyField?.options || []}
                            value={formData.company_leave_policy}
                            onChange={(e) => {
                                setFormData((prev) => ({
                                    ...prev,
                                    company_leave_policy: e.target.value,
                                }));
                                if (errors.company_leave_policy) {
                                    setErrors((prev) => ({ ...prev, company_leave_policy: null }));
                                }
                            }}
                            placeholder="Select Leave Policy"
                            required
                            disabled={!selectedCompany || policyField?.disabled || submitting}
                            loading={policyField?.loading}
                            fetchOptions={policyField?.fetchOptions}
                            hasMore={policyField?.hasMore}
                        />
                        {errors.company_leave_policy && (
                            <div className="text-danger fs-12 mt-1">
                                {errors.company_leave_policy}
                            </div>
                        )}
                    </Form.Group>
                </Col>

                {/* 3. Signatory Location */}
                <Col md={6}>
                    <Form.Group>
                        <UniversalSearchableDropdown
                            label="Signatory Location"
                            options={locationField?.options || []}
                            value={formData.signatory_location}
                            onChange={(e) => {
                                setFormData((prev) => ({
                                    ...prev,
                                    signatory_location: e.target.value,
                                    signatory_department: '',
                                }));
                                if (errors.signatory_location) {
                                    setErrors((prev) => ({ ...prev, signatory_location: null }));
                                }
                            }}
                            placeholder="Select Location"
                            required
                            disabled={!selectedCompany || locationField?.disabled || submitting}
                            loading={locationField?.loading}
                            fetchOptions={locationField?.fetchOptions}
                            hasMore={locationField?.hasMore}
                        />
                        {errors.signatory_location && (
                            <div className="text-danger fs-12 mt-1">
                                {errors.signatory_location}
                            </div>
                        )}
                    </Form.Group>
                </Col>

                {/* 4. Signatory Department (Optional) */}
                <Col md={12}>
                    <Form.Group>
                        <UniversalSearchableDropdown
                            label="Signatory Department (Optional)"
                            options={departmentField?.options || []}
                            value={formData.signatory_department}
                            onChange={(e) =>
                                setFormData((prev) => ({
                                    ...prev,
                                    signatory_department: e.target.value,
                                }))
                            }
                            placeholder="All Departments (Default)"
                            disabled={!selectedCompany || departmentField?.disabled || submitting}
                            loading={departmentField?.loading}
                            fetchOptions={departmentField?.fetchOptions}
                            hasMore={departmentField?.hasMore}
                            clearable={true}
                        />
                        <Form.Text className="text-muted">
                            Leave unselected to apply this signatory layer across all departments at the selected location.
                        </Form.Text>
                    </Form.Group>
                </Col>

                {/* 5. Signatories Multi-Select */}
                <Col md={12}>
                    {loadingEmployees ? (
                        <div className="text-center py-4 border rounded bg-light bg-opacity-50">
                            <Spinner animation="border" variant="primary" size="sm" />
                            <div className="text-muted fs-12 mt-1">Loading employees...</div>
                        </div>
                    ) : (
                        <SearchableCheckboxList
                            label="Signatories"
                            labelText="Assigned Signatory Employees"
                            required
                            items={displayEmployeesList}
                            selectedIds={selectedSignatories.map(String)}
                            onToggle={toggleEmployee}
                            onSelectAll={handleSelectAll}
                            onSearchChange={(search) => loadEmployees(selectedCompany, search)}
                            placeholder="Search employees by name or ID..."
                            disabled={!selectedCompany || submitting}
                            maxHeight="250px"
                            hasMore={Boolean(employeeNextUrl)}
                            onLoadMore={handleLoadMoreEmployees}
                            loadMoreLoading={loadingMoreEmployees}
                            dropdown={false}
                        />
                    )}
                    {errors.signatories && (
                        <div className="text-danger fs-12 mt-1">{errors.signatories}</div>
                    )}
                </Col>
            </Row>
        </AppModal>
    );
};

export default CreateSignatoryLayerModal;
