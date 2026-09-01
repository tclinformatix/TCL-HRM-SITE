'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Row, Col, Form, Spinner, Badge } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import { toggleEmployeeId } from '@/utils/employeeToggle';
import { signatoryLayerApi } from '../utils/signatoryLayerApi';

const EditSignatoryLayerModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    submitting = false,
}) => {
    const [departmentOptions, setDepartmentOptions] = useState([]);
    const [employeesList, setEmployeesList] = useState([]);
    const [loadingDetails, setLoadingDetails] = useState(false);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [loadingMoreEmployees, setLoadingMoreEmployees] = useState(false);
    const [employeeNextUrl, setEmployeeNextUrl] = useState(null);

    const [formData, setFormData] = useState({
        signatory_department: '',
        signatories: [],
    });

    const [detailedRecord, setDetailedRecord] = useState(null);
    const [errors, setErrors] = useState({});
    const cachedEmployeesRef = useRef(new Map());

    // Fetch full layer details (including full signatories list) when modal opens
    const fetchFullDetails = useCallback(async (recordId) => {
        if (!recordId) return;
        setLoadingDetails(true);
        try {
            const data = await signatoryLayerApi.getById(recordId);
            setDetailedRecord(data);
            const deptId = data.signatory_department?.id || data.signatory_department || '';
            const sigIds = (data.signatories || []).map((s) => String(s.employee_id || s));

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

            setFormData({
                signatory_department: deptId ? String(deptId) : '',
                signatories: sigIds,
            });
        } catch (err) {
            console.error('Failed to load layer details for edit:', err);
        } finally {
            setLoadingDetails(false);
        }
    }, []);

    // Load departments for the record's location
    const loadDepartments = useCallback(async (locationId) => {
        try {
            const params = { department: 'true' };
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
    const loadEmployees = useCallback(async (search = '') => {
        setLoadingEmployees(true);
        try {
            const params = {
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

    // Load more employees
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
        if (show && record?.id) {
            setErrors({});
            fetchFullDetails(record.id);
            const locId = record.signatory_location?.id || record.signatory_location || '';
            loadDepartments(locId);
            loadEmployees('');
        }
    }, [show, record?.id, fetchFullDetails, loadDepartments, loadEmployees, record?.signatory_location]);

    const activeRecord = detailedRecord || record;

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
        if (!formData.signatories || formData.signatories.length === 0) {
            newErrors.signatories = 'At least one signatory employee is required';
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        const payload = {
            signatories: formData.signatories.map(String),
        };
        if (formData.signatory_department) {
            payload.signatory_department = Number(formData.signatory_department);
        } else {
            payload.signatory_department = null;
        }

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
            submitDisabled={formData.signatories.length === 0 || submitting || loadingDetails}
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
                                selectedIds={formData.signatories.map(String)}
                                onToggle={toggleEmployee}
                                onSelectAll={handleSelectAll}
                                onSearchChange={loadEmployees}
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
