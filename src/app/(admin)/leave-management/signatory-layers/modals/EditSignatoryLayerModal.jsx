'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Row, Col, Form, Badge, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import { useDependencyDropdowns } from '@/hooks/useDependencyDropdowns';
import { toggleEmployeeId } from '@/utils/employeeToggle';
import { signatoryLayerApi } from '../utils/signatoryLayerApi';

const EditSignatoryLayerModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    companyId: initialCompanyId = '',
    submitting = false,
}) => {
    const [employeesList, setEmployeesList] = useState([]);
    const [loadingDetails, setLoadingDetails] = useState(false);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [loadingMoreEmployees, setLoadingMoreEmployees] = useState(false);
    const [employeeNextUrl, setEmployeeNextUrl] = useState(null);

    const [formData, setFormData] = useState({
        signatory_department: '',
    });
    const [selectedSignatories, setSelectedSignatories] = useState([]);
    const [detailedRecord, setDetailedRecord] = useState(null);
    const [resolvedCompanyId, setResolvedCompanyId] = useState(initialCompanyId || '');
    const [locationId, setLocationId] = useState('');
    const [errors, setErrors] = useState({});
    const cachedEmployeesRef = useRef(new Map());

    // 1. Cascading Dependency Dropdown for Department
    const dropdownFieldsConfig = useMemo(
        () => ({
            company: {
                value: resolvedCompanyId,
                queryParamKey: 'company_id',
            },
            department: {
                dependsOn: 'company',
                apiKey: 'department',
                responseKey: 'departments',
                queryParamKey: 'department_id',
                label: 'Department',
                valueKey: 'id',
                labelKey: (item) =>
                    item.department_code ? `${item.name} (${item.department_code})` : item.name,
                extraParams: locationId ? { location_id: locationId } : {},
            },
        }),
        [resolvedCompanyId, locationId]
    );

    const {
        fields = [],
    } = useDependencyDropdowns(signatoryLayerApi.getUtils, dropdownFieldsConfig, {
        syncUrl: false,
    });

    const departmentField = fields.find((f) => f.name === 'department' || f.queryParamKey === 'department_id');

    // 2. Load Employees
    const loadEmployees = useCallback(async (companyId, search = '') => {
        if (!companyId) return;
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

    // 3. Load More Employees for Pagination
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

            if (resolvedCompanyId && !params.company_id) {
                params.company_id = resolvedCompanyId;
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

    // 4. Fetch full layer details when modal opens
    const fetchFullDetails = useCallback(async (recordId) => {
        if (!recordId) return;
        setLoadingDetails(true);
        try {
            const data = await signatoryLayerApi.getById(recordId);
            setDetailedRecord(data);
            const compId = data.company_id || data.company?.id || record?.company_id || initialCompanyId || '';
            setResolvedCompanyId(String(compId));

            const locId = data.signatory_location?.id || data.signatory_location || '';
            setLocationId(String(locId));

            const deptId = data.signatory_department?.id || data.signatory_department || '';
            setFormData({
                signatory_department: deptId ? String(deptId) : '',
            });

            const sigIds = (data.signatories || []).map((s) => String(s.employee_id || s));
            setSelectedSignatories(sigIds);

            // Cache current signatories
            (data.signatories || []).forEach((s) => {
                if (s && s.employee_id) {
                    const fullName = s.name || s.employee_id;
                    const subtitle = [s.designation, s.department, s.working_location]
                        .filter(Boolean)
                        .join(' • ');
                    cachedEmployeesRef.current.set(String(s.employee_id), {
                        id: String(s.employee_id),
                        name: `${fullName} (${s.employee_id})`,
                        subtitle: subtitle || 'Signatory',
                    });
                }
            });

            if (compId) {
                loadEmployees(compId, '');
            }
        } catch (err) {
            console.error('Failed to load layer details for edit:', err);
        } finally {
            setLoadingDetails(false);
        }
    }, [initialCompanyId, record?.company_id, loadEmployees]);

    useEffect(() => {
        if (show && record?.id) {
            setErrors({});
            fetchFullDetails(record.id);
        }
    }, [show, record?.id, fetchFullDetails]);

    const activeRecord = detailedRecord || record;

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
        if (!selectedSignatories || selectedSignatories.length === 0) {
            newErrors.signatories = 'At least one signatory employee is required';
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        const payload = {
            signatories: selectedSignatories.map(String),
            signatory_department: formData.signatory_department ? Number(formData.signatory_department) : null,
        };

        onSubmit(activeRecord?.id, payload);
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={`Edit Signatory Layer (Layer ${activeRecord?.signatory_layer || ''})`}
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Update Layer"
            submitting={submitting}
            submitDisabled={selectedSignatories.length === 0 || submitting || loadingDetails}
        >
            {loadingDetails ? (
                <div className="text-center py-5">
                    <Spinner animation="border" variant="primary" />
                    <div className="text-muted fs-13 mt-2">Loading layer details...</div>
                </div>
            ) : (
                <Row className="g-3">
                    {/* Read-Only Context Information Card */}
                    <Col md={12}>
                        <div className="p-3 rounded bg-light border d-flex flex-wrap gap-3 align-items-center justify-content-between">
                            <div>
                                <span className="text-muted fs-12 d-block">Leave Policy</span>
                                <span className="fw-semibold text-dark fs-13">
                                    {activeRecord?.company_leave_policy?.leave_type || '—'}
                                </span>
                            </div>
                            <div>
                                <span className="text-muted fs-12 d-block">Layer Level</span>
                                <Badge bg="primary" className="bg-opacity-10 text-primary fw-semibold px-2 py-1">
                                    Layer {activeRecord?.signatory_layer || '—'}
                                </Badge>
                            </div>
                            <div>
                                <span className="text-muted fs-12 d-block">Location</span>
                                <span className="fw-semibold text-dark fs-13">
                                    {activeRecord?.signatory_location?.name || '—'}
                                </span>
                            </div>
                        </div>
                    </Col>

                    {/* Department (Editable) */}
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
                                disabled={submitting || departmentField?.disabled}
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

                    {/* Signatories Multi-Select (Editable) */}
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
                                onSearchChange={(search) => loadEmployees(resolvedCompanyId, search)}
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
            )}
        </AppModal>
    );
};

export default EditSignatoryLayerModal;
