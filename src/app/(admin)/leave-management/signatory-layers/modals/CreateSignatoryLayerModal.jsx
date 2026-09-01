'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Row, Col, Form, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import { toggleEmployeeId } from '@/utils/employeeToggle';
import { signatoryLayerApi } from '../utils/signatoryLayerApi';

const CreateSignatoryLayerModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [selectedCompany, setSelectedCompany] = useState(preselectedCompany || '');
    const [policyOptions, setPolicyOptions] = useState([]);
    const [locationOptions, setLocationOptions] = useState([]);
    const [departmentOptions, setDepartmentOptions] = useState([]);
    const [employeesList, setEmployeesList] = useState([]);

    const [loadingUtils, setLoadingUtils] = useState(false);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [loadingMoreEmployees, setLoadingMoreEmployees] = useState(false);
    const [employeeNextUrl, setEmployeeNextUrl] = useState(null);
    const [employeeSearch, setEmployeeSearch] = useState('');

    const [formData, setFormData] = useState({
        company_leave_policy: '',
        signatory_location: '',
        signatory_department: '',
        signatories: [],
    });

    const [errors, setErrors] = useState({});
    const cachedEmployeesRef = useRef(new Map());

    // Reset and initialize when modal opens
    useEffect(() => {
        if (show) {
            const comp = preselectedCompany || (companies[0]?.id ? String(companies[0].id) : '');
            setSelectedCompany(comp);
            setFormData({
                company_leave_policy: '',
                signatory_location: '',
                signatory_department: '',
                signatories: [],
            });
            setErrors({});
            setEmployeeSearch('');
            cachedEmployeesRef.current = new Map();
        }
    }, [show, preselectedCompany, companies]);

    // Load Policies, Locations, and Employees when Company changes
    const loadCompanyDropdowns = useCallback(async (companyId) => {
        if (!companyId) return;
        setLoadingUtils(true);
        try {
            const [policyRes, locRes] = await Promise.all([
                signatoryLayerApi.getUtils({ company_id: companyId, leave: 'true' }),
                signatoryLayerApi.getUtils({ company_id: companyId, location: 'true' }),
            ]);

            const policies = policyRes?.leave?.results || policyRes?.leave || [];
            const locations = locRes?.locations?.results || locRes?.locations || [];

            setPolicyOptions(
                policies.map((p) => ({
                    value: String(p.id),
                    label: p.leave_type || p.name || String(p.id),
                }))
            );

            setLocationOptions(
                locations.map((loc) => ({
                    value: String(loc.id),
                    label: loc.location_code
                        ? `${loc.name} (${loc.location_code})`
                        : loc.name,
                }))
            );
        } catch (err) {
            console.error('Failed to load company dropdown utils:', err);
        } finally {
            setLoadingUtils(false);
        }
    }, []);

    // Load Departments when Company or Location changes
    const loadDepartments = useCallback(async (companyId, locationId) => {
        if (!companyId) {
            setDepartmentOptions([]);
            return;
        }
        try {
            const params = { company_id: companyId, department: 'true' };
            if (locationId) {
                params.location_id = locationId;
            }
            const deptRes = await signatoryLayerApi.getUtils(params);
            const departments = deptRes?.departments?.results || deptRes?.departments || [];
            setDepartmentOptions(
                departments.map((d) => ({
                    value: String(d.id),
                    label: d.department_code
                        ? `${d.name} (${d.department_code})`
                        : d.name,
                }))
            );
        } catch (err) {
            console.error('Failed to load departments:', err);
        }
    }, []);

    // Load initial employees list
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

    // Load more employees for infinite scroll / pagination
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

    useEffect(() => {
        if (show && selectedCompany) {
            loadCompanyDropdowns(selectedCompany);
            loadDepartments(selectedCompany, formData.signatory_location);
            loadEmployees(selectedCompany, '');
        }
    }, [show, selectedCompany, loadCompanyDropdowns, loadDepartments, loadEmployees, formData.signatory_location]);

    const handleLocationChange = (locId) => {
        setFormData((prev) => ({
            ...prev,
            signatory_location: locId,
            signatory_department: '',
        }));
        if (errors.signatory_location) {
            setErrors((prev) => ({ ...prev, signatory_location: null }));
        }
        loadDepartments(selectedCompany, locId);
    };

    const handleEmployeeSearchChange = (searchTerm) => {
        setEmployeeSearch(searchTerm);
        loadEmployees(selectedCompany, searchTerm);
    };

    const toggleEmployee = (empId) => {
        const updated = toggleEmployeeId(empId, formData.signatories);
        setFormData((prev) => ({ ...prev, signatories: updated }));
        if (errors.signatories && updated.length > 0) {
            setErrors((prev) => ({ ...prev, signatories: null }));
        }
    };

    const handleSelectAll = (ids, select) => {
        const stringIds = ids.map(String);
        const currentStringIds = formData.signatories.map(String);
        let newSelection;
        if (select) {
            newSelection = Array.from(new Set([...currentStringIds, ...stringIds]));
        } else {
            newSelection = currentStringIds.filter((id) => !stringIds.includes(id));
        }
        setFormData((prev) => ({ ...prev, signatories: newSelection }));
        if (errors.signatories && newSelection.length > 0) {
            setErrors((prev) => ({ ...prev, signatories: null }));
        }
    };

    // Combine loaded employees list with cached selected employees
    const displayEmployeesList = useMemo(() => {
        const list = [...employeesList];
        const listIds = new Set(list.map((e) => e.id));

        formData.signatories.forEach((id) => {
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
    }, [employeesList, formData.signatories]);

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();

        const newErrors = {};
        if (!formData.company_leave_policy) {
            newErrors.company_leave_policy = 'Leave policy is required';
        }
        if (!formData.signatory_location) {
            newErrors.signatory_location = 'Signatory location is required';
        }
        if (!formData.signatories || formData.signatories.length === 0) {
            newErrors.signatories = 'At least one signatory employee is required';
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        const payload = {
            company_leave_policy: Number(formData.company_leave_policy),
            signatory_location: Number(formData.signatory_location),
            signatories: formData.signatories.map(String),
        };
        if (formData.signatory_department) {
            payload.signatory_department = Number(formData.signatory_department);
        }

        onSubmit(payload);
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Signatory Layer"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Create Layer"
            submitting={submitting}
            submitDisabled={
                !formData.company_leave_policy ||
                !formData.signatory_location ||
                formData.signatories.length === 0 ||
                submitting
            }
        >
            <Row className="g-3">
                {/* 1. Company selector */}
                {companies.length > 0 && (
                    <Col md={12}>
                        <CompanyFilter
                            options={companies}
                            value={selectedCompany}
                            onChange={(e) => {
                                setSelectedCompany(e.target.value);
                                setFormData({
                                    company_leave_policy: '',
                                    signatory_location: '',
                                    signatory_department: '',
                                    signatories: [],
                                });
                            }}
                            disabled={true}
                            valueKey="id"
                            labelKey="name"
                        />
                    </Col>
                )}

                {/* 2. Leave Policy */}
                <Col md={6}>
                    <Form.Group>
                        <UniversalSearchableDropdown
                            label="Leave Policy"
                            required
                            options={policyOptions}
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
                            disabled={loadingUtils || submitting}
                            isInvalid={Boolean(errors.company_leave_policy)}
                        />
                        {errors.company_leave_policy && (
                            <div className="text-danger fs-12 mt-1">
                                {errors.company_leave_policy}
                            </div>
                        )}
                    </Form.Group>
                </Col>

                {/* 3. Location */}
                <Col md={6}>
                    <Form.Group>
                        <UniversalSearchableDropdown
                            label="Signatory Location"
                            required
                            options={locationOptions}
                            value={formData.signatory_location}
                            onChange={(e) => handleLocationChange(e.target.value)}
                            placeholder="Select Location"
                            disabled={loadingUtils || submitting}
                            isInvalid={Boolean(errors.signatory_location)}
                        />
                        {errors.signatory_location && (
                            <div className="text-danger fs-12 mt-1">
                                {errors.signatory_location}
                            </div>
                        )}
                    </Form.Group>
                </Col>

                {/* 4. Department (Optional) */}
                <Col md={12}>
                    <Form.Group>
                        <UniversalSearchableDropdown
                            label="Signatory Department (Optional)"
                            options={departmentOptions}
                            value={formData.signatory_department}
                            onChange={(e) =>
                                setFormData((prev) => ({
                                    ...prev,
                                    signatory_department: e.target.value,
                                }))
                            }
                            placeholder="All Departments (Default)"
                            disabled={submitting}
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
                            labelText="Select Signatory Employees"
                            required
                            items={displayEmployeesList}
                            selectedIds={formData.signatories.map(String)}
                            onToggle={toggleEmployee}
                            onSelectAll={handleSelectAll}
                            onSearchChange={handleEmployeeSearchChange}
                            placeholder="Search employees by name or ID..."
                            disabled={submitting}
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
