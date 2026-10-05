'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Row, Col, Form, Card, Badge } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import { subAnchor } from '@/guidance/anchor';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { companyDesignationApi } from '../utils/companyDesignationApi';

const AssignEmployeeModal = ({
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
    const [selectedEmployee, setSelectedEmployee] = useState('');

    const [lookupLoading, setLookupLoading] = useState(false);
    const [errors, setErrors] = useState({});

    const [employeesList, setEmployeesList] = useState([]);
    const [departmentsList, setDepartmentsList] = useState([]);

    const loadLookups = useCallback(async (companyId, empSearch = '', deptSearch = '') => {
        if (!companyId) {
            setEmployeesList([]);
            setDepartmentsList([]);
            return;
        }

        setLookupLoading(true);
        try {
            const res = await companyDesignationApi.getUtils({
                company_id: companyId,
                employee: 'true',
                employee_search: empSearch,
                department: 'true',
                department_search: deptSearch,
            });

            const emps = (res?.employees?.results || res?.employees || []).map((e) => {
                const fullName = [e.employee_first_name, e.employee_middle_name, e.employee_last_name]
                    .filter(Boolean)
                    .join(' ');
                return {
                    value: e.employee_id,
                    label: `${fullName} (${e.employee_id})`,
                    raw: e,
                };
            });

            const depts = (res?.departments?.results || res?.departments || []).map((d) => ({
                value: String(d.id),
                label: d.department_code ? `${d.name} (${d.department_code})` : d.name,
            }));

            setEmployeesList(emps);
            setDepartmentsList(depts);
        } catch (err) {
            console.error('Failed to load employee assignment lookups:', err);
        } finally {
            setLookupLoading(false);
        }
    }, []);

    useEffect(() => {
        if (show) {
            const initialCompany = preselectedCompany || targetDesignation?.company || (companies[0]?.id ? String(companies[0].id) : '');
            setSelectedCompany(String(initialCompany || ''));
            setSelectedDesignation(targetDesignation?.id ? String(targetDesignation.id) : '');
            setSelectedDepartment('');
            setSelectedEmployee('');
            setErrors({});

            if (initialCompany) {
                loadLookups(initialCompany);
            }
        }
    }, [show, targetDesignation, preselectedCompany, companies, loadLookups]);

    const handleCompanyChange = (newCompanyId) => {
        setSelectedCompany(newCompanyId);
        if (!targetDesignation) {
            setSelectedDesignation('');
        }
        setSelectedDepartment('');
        setSelectedEmployee('');
        loadLookups(newCompanyId);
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

    const selectedEmployeeObj = useMemo(() => {
        return employeesList.find((e) => String(e.value) === String(selectedEmployee))?.raw || null;
    }, [employeesList, selectedEmployee]);

    const validate = () => {
        const newErrors = {};
        if (!selectedCompany) newErrors.company = 'Company is required.';
        if (!selectedDesignation) newErrors.designation = 'Target designation is required.';
        if (!selectedEmployee) newErrors.employee = 'Employee is required.';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!validate()) return;

        const payload = {
            company_id: Number(selectedCompany),
            designation_id: Number(selectedDesignation),
            employee_id: selectedEmployee,
            department_id: selectedDepartment ? Number(selectedDepartment) : undefined,
        };

        onSubmit(payload);
    };

    return (
        <AppModal
            guideId={guideId}
            show={show}
            onHide={onHide}
            title={targetDesignation ? `Assign Employee to ${targetDesignation.title}` : 'Assign Employee to Designation'}
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Assign Employee"
            submitting={submitting || lookupLoading}
            submitDisabled={!selectedCompany || !selectedDesignation || !selectedEmployee}
        >
            <Form onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* Company */}
                    <Col md={targetDesignation ? 12 : 6}>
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
                        <Col md={6}>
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

                    {/* Employee Selector */}
                    <Col md={6} {...subAnchor(guideId, 'field.employee')}>
                        <UniversalSearchableDropdown
                            label="Select Employee"
                            options={employeesList}
                            value={selectedEmployee}
                            onChange={(e) => {
                                setSelectedEmployee(e.target.value);
                                if (errors.employee) {
                                    setErrors((prev) => {
                                        const next = { ...prev };
                                        delete next.employee;
                                        return next;
                                    });
                                }
                            }}
                            placeholder="Search & Select Employee"
                            showIcon={false}
                            required={true}
                            disabled={submitting || lookupLoading || !selectedCompany}
                        />
                        {errors.employee && (
                            <small className="text-danger d-block mt-1">{errors.employee}</small>
                        )}
                    </Col>

                    {/* Department (Optional) */}
                    <Col md={6} {...subAnchor(guideId, 'field.department')}>
                        <UniversalSearchableDropdown
                            label="Department (Optional)"
                            options={departmentsList}
                            value={selectedDepartment}
                            onChange={(e) => setSelectedDepartment(e.target.value)}
                            placeholder="Keep Current or Select Department"
                            showIcon={false}
                            disabled={submitting || lookupLoading || !selectedCompany}
                        />
                    </Col>

                    {/* Selected Employee Info Summary */}
                    {selectedEmployeeObj && (
                        <Col md={12}>
                            <Card className="bg-light-subtle border mb-0">
                                <Card.Body className="p-3">
                                    <div className="d-flex justify-content-between align-items-center mb-2">
                                        <span className="fw-semibold text-dark fs-13">
                                            {[selectedEmployeeObj.employee_first_name, selectedEmployeeObj.employee_middle_name, selectedEmployeeObj.employee_last_name].filter(Boolean).join(' ')}
                                        </span>
                                        <Badge bg="secondary" className="font-monospace fs-11">
                                            {selectedEmployeeObj.employee_id}
                                        </Badge>
                                    </div>
                                    <Row className="g-2 text-muted fs-12">
                                        <Col sm={6}>
                                            <strong>Current Designation:</strong>{' '}
                                            {selectedEmployeeObj.employee_designation__title || 'None / Unassigned'}
                                        </Col>
                                        <Col sm={6}>
                                            <strong>Current Department:</strong>{' '}
                                            {selectedEmployeeObj.employee_department__name || 'None / Unassigned'}
                                        </Col>
                                    </Row>
                                </Card.Body>
                            </Card>
                        </Col>
                    )}
                </Row>
            </Form>
        </AppModal>
    );
};

export default AssignEmployeeModal;
