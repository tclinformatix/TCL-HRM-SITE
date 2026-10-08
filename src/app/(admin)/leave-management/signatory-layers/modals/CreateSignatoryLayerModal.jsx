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
import { guideAnchor } from '@/guidance/anchor';

const CreateSignatoryLayerModal = ({
    show,
    onHide,
    onSubmit,
    preselectedCompany = '',
    preselectedLocation = '',
    preselectedPolicy = '',
    submitting = false,
}) => {
    const [selectedCompany, setSelectedCompany] = useState(
        preselectedCompany ? String(preselectedCompany) : ''
    );
    const [companyOptions, setCompanyOptions] = useState([]);
    const [companiesLoading, setCompaniesLoading] = useState(false);

    useEffect(() => {
        const fetchCompanyOptions = async () => {
            setCompaniesLoading(true);
            try {
                const res = await signatoryLayerApi.getUtils({ static: 'true' });
                const raw = res?.companies || res?.company || [];
                const list = Array.isArray(raw)
                    ? raw
                    : typeof raw === 'object'
                    ? Object.entries(raw).map(([k, v]) => ({ id: k, name: typeof v === 'string' ? v : v?.name || k }))
                    : [];
                setCompanyOptions(
                    list.map((c) => ({
                        id: String(c.id),
                        name: c.name || c.company_name || `Company #${c.id}`,
                    }))
                );
            } catch (err) {
                console.error('Failed to load companies in create modal:', err);
            } finally {
                setCompaniesLoading(false);
            }
        };
        fetchCompanyOptions();
    }, []);

    const [formData, setFormData] = useState({
        company_leave_policy: preselectedPolicy ? String(preselectedPolicy) : '',
        signatory_location: preselectedLocation ? String(preselectedLocation) : '',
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
        autoFetch: Boolean(show && selectedCompany),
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
            };
            if (search) {
                params.employee_search = search;
            }
            const empRes = await signatoryLayerApi.getUtils(params);
            const rawResults =
                empRes?.employees?.results ||
                (Array.isArray(empRes?.employees) ? empRes?.employees : null) ||
                (Array.isArray(empRes?.employee) ? empRes?.employee : null) ||
                empRes?.results ||
                (Array.isArray(empRes) ? empRes : []);

            const formatted = rawResults.map((item) => {
                const empId = String(item.id || item.employee_id || item.pk);
                const officialCode = item.employee_id || item.employee_code || item.code || empId;

                let fullName = '';
                if (item.name) {
                    fullName = item.name;
                } else {
                    fullName = [
                        item.employee_first_name,
                        item.employee_middle_name,
                        item.employee_last_name,
                    ]
                        .filter(Boolean)
                        .join(' ');
                }
                if (!fullName) fullName = `Employee ${officialCode}`;

                const designation =
                    item.employee_designation__title ||
                    (typeof item.designation === 'object'
                        ? item.designation?.name || item.designation?.title
                        : item.designation) ||
                    (typeof item.employee_designation === 'object'
                        ? item.employee_designation?.title || item.employee_designation?.name
                        : item.employee_designation) ||
                    '';

                const department =
                    item.employee_department__name ||
                    (typeof item.department === 'object'
                        ? item.department?.name
                        : item.department) ||
                    (typeof item.employee_department === 'object'
                        ? item.employee_department?.name
                        : item.employee_department) ||
                    '';

                const subtitle = [designation, department].filter(Boolean).join(' • ');

                const empObj = {
                    id: empId,
                    name: `${fullName} (${officialCode})`,
                    subtitle: subtitle || 'Employee',
                };
                cachedEmployeesRef.current.set(empObj.id, empObj);
                return empObj;
            });

            setEmployeesList(formatted);
            setEmployeeNextUrl(empRes?.employees?.next || empRes?.next || null);
        } catch (err) {
            console.error('Failed to load employees:', err);
        } finally {
            setLoadingEmployees(false);
        }
    }, []);

    // Load initial employees on mount
    useEffect(() => {
        if (selectedCompany) {
            loadEmployees(selectedCompany, '');
        }
    }, [selectedCompany, loadEmployees]);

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
            if (!params.employee) {
                params.employee = 'true';
            }

            const empRes = await signatoryLayerApi.getUtils(params);
            const rawResults =
                empRes?.employees?.results ||
                (Array.isArray(empRes?.employees) ? empRes?.employees : null) ||
                (Array.isArray(empRes?.employee) ? empRes?.employee : null) ||
                empRes?.results ||
                [];

            const newItems = rawResults.map((item) => {
                const empId = String(item.id || item.employee_id || item.pk);
                const officialCode = item.employee_id || item.employee_code || item.code || empId;

                let fullName = '';
                if (item.name) {
                    fullName = item.name;
                } else {
                    fullName = [
                        item.employee_first_name,
                        item.employee_middle_name,
                        item.employee_last_name,
                    ]
                        .filter(Boolean)
                        .join(' ');
                }
                if (!fullName) fullName = `Employee ${officialCode}`;

                const designation =
                    item.employee_designation__title ||
                    (typeof item.designation === 'object'
                        ? item.designation?.name || item.designation?.title
                        : item.designation) ||
                    (typeof item.employee_designation === 'object'
                        ? item.employee_designation?.title || item.employee_designation?.name
                        : item.employee_designation) ||
                    '';

                const department =
                    item.employee_department__name ||
                    (typeof item.department === 'object'
                        ? item.department?.name
                        : item.department) ||
                    (typeof item.employee_department === 'object'
                        ? item.employee_department?.name
                        : item.employee_department) ||
                    '';

                const subtitle = [designation, department].filter(Boolean).join(' • ');

                const empObj = {
                    id: empId,
                    name: `${fullName} (${officialCode})`,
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
            setEmployeeNextUrl(empRes?.employees?.next || empRes?.next || null);
        } catch (err) {
            console.error('Failed to load more employees:', err);
        } finally {
            setLoadingMoreEmployees(false);
        }
    };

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
        if (!formData.company_leave_policy) newErrors.company_leave_policy = 'Leave policy is required';
        if (!formData.signatory_location) newErrors.signatory_location = 'Location is required';
        if (!selectedSignatories || selectedSignatories.length === 0) {
            newErrors.signatories = 'At least one signatory is required';
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        const payload = {
            company: parseInt(selectedCompany, 10),
            company_leave_policy: parseInt(formData.company_leave_policy, 10),
            signatory_location: parseInt(formData.signatory_location, 10),
            signatories: selectedSignatories
                .map((id) => {
                    const str = String(id).trim();
                    return /^\d+$/.test(str) ? parseInt(str, 10) : str;
                })
                .filter(Boolean),
        };

        if (formData.signatory_department) {
            payload.signatory_department = parseInt(formData.signatory_department, 10);
        }

        onSubmit(payload);
    };

    const handleFormChange = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
        if (errors[field]) {
            setErrors((prev) => ({ ...prev, [field]: null }));
        }
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Signatory Layer"
            guideId="leave-signatory-layers.create"
            size="lg"
            submitLabel="Create Layer"
            onSubmit={handleSubmit}
            isSubmitting={submitting}
        >
            <Form onSubmit={handleSubmit} noValidate>
                <Row className="g-3">
                    {/* 1. Company Selection */}
                    <Col {...guideAnchor('leave-signatory-layers.create.field.company')} xs={12} md={6}>
                        <CompanyFilter
                            options={companyOptions}
                            value={selectedCompany}
                            onChange={handleCompanyChange}
                            required
                            disabled={submitting || Boolean(preselectedCompany) || companiesLoading}
                        />
                        {errors.company && (
                            <div className="text-danger fs-12 mt-1">{errors.company}</div>
                        )}
                    </Col>

                    {/* 2. Leave Policy */}
                    <Col {...guideAnchor('leave-signatory-layers.create.field.company_leave_policy')} xs={12} md={6}>
                        <UniversalSearchableDropdown
                            label="Leave Policy"
                            options={policyField?.options || []}
                            value={formData.company_leave_policy}
                            onChange={(e) => handleFormChange('company_leave_policy', e.target.value)}
                            placeholder={
                                !selectedCompany
                                    ? 'Select company first...'
                                    : policyField?.loading
                                    ? 'Loading policies...'
                                    : 'Select leave policy...'
                            }
                            disabled={Boolean(preselectedPolicy) || !selectedCompany || policyField?.disabled || submitting}
                            required
                            clearable={!preselectedPolicy}
                            fetchOptions={policyField?.fetchOptions}
                            hasMore={policyField?.hasMore}
                            error={errors.company_leave_policy}
                        />
                    </Col>

                    {/* 3. Signatory Location */}
                    <Col {...guideAnchor('leave-signatory-layers.create.field.signatory_location')} xs={12} md={6}>
                        <UniversalSearchableDropdown
                            label="Signatory Location"
                            options={locationField?.options || []}
                            value={formData.signatory_location}
                            onChange={(e) => handleFormChange('signatory_location', e.target.value)}
                            placeholder={
                                !selectedCompany
                                    ? 'Select company first...'
                                    : locationField?.loading
                                    ? 'Loading locations...'
                                    : 'Select location...'
                            }
                            disabled={Boolean(preselectedLocation) || !selectedCompany || locationField?.disabled || submitting}
                            required
                            clearable={!preselectedLocation}
                            fetchOptions={locationField?.fetchOptions}
                            hasMore={locationField?.hasMore}
                            error={errors.signatory_location}
                        />
                    </Col>

                    {/* 4. Signatory Department (Optional) */}
                    <Col {...guideAnchor('leave-signatory-layers.create.field.signatory_department')} xs={12} md={6}>
                        <UniversalSearchableDropdown
                            label="Signatory Department (Optional)"
                            options={departmentField?.options || []}
                            value={formData.signatory_department}
                            onChange={(e) => handleFormChange('signatory_department', e.target.value)}
                            placeholder={
                                !selectedCompany
                                    ? 'Select company first...'
                                    : departmentField?.loading
                                    ? 'Loading departments...'
                                    : 'No department (Leave blank)'
                            }
                            disabled={!selectedCompany || departmentField?.disabled || submitting}
                            clearable={true}
                            fetchOptions={departmentField?.fetchOptions}
                            hasMore={departmentField?.hasMore}
                        />
                        <Form.Text className="text-muted fs-11">
                            A label for this layer. It does not narrow whose requests the layer approves: every employee at the location goes through it.
                        </Form.Text>
                    </Col>

                    {/* 5. Signatories Multi-Select Employee List */}
                    <Col {...guideAnchor('leave-signatory-layers.create.field.signatories')} xs={12}>
                        <Form.Label className="fw-semibold text-dark fs-13 d-flex justify-content-between align-items-center">
                            <span>
                                Select Signatories <span className="text-danger">*</span>
                            </span>
                            <span className="badge bg-light text-primary border">
                                {selectedSignatories.length} Selected
                            </span>
                        </Form.Label>

                        {!selectedCompany ? (
                            <div className="text-center py-4 border rounded text-muted fs-13">
                                Please select a company to view eligible signatory employees.
                            </div>
                        ) : (
                            <div className="border rounded p-2">
                                <SearchableCheckboxList
                                    items={displayEmployeesList}
                                    selectedIds={selectedSignatories}
                                    onToggle={toggleEmployee}
                                    onSelectAll={handleSelectAll}
                                    placeholder="Search employees by name or ID..."
                                    showSelectAll={true}
                                    loading={loadingEmployees}
                                    onSearchChange={(query) => {
                                        if (selectedCompany) {
                                            loadEmployees(selectedCompany, query);
                                        }
                                    }}
                                    hasMore={Boolean(employeeNextUrl)}
                                    onLoadMore={handleLoadMoreEmployees}
                                    loadMoreLoading={loadingMoreEmployees}
                                    maxHeight="260px"
                                    dropdown={false}
                                />
                            </div>
                        )}
                        {errors.signatories && (
                            <div className="text-danger fs-12 mt-1">{errors.signatories}</div>
                        )}
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
};

export default CreateSignatoryLayerModal;
