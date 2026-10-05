'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Row, Col, Form, Card, Badge } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import { subAnchor } from '@/guidance/anchor';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { companyDepartmentApi } from '../utils/companyDepartmentApi';

const AssignEmployeeModal = ({
    show,
    onHide,
    onSubmit,
    targetDepartment = null,
    departments = [],
    companies = [],
    preselectedCompany = '',
    submitting = false,
    guideId,
}) => {
    const [selectedCompany, setSelectedCompany] = useState('');
    const [selectedDepartment, setSelectedDepartment] = useState('');
    const [selectedEmployee, setSelectedEmployee] = useState('');
    const [selectedDesignation, setSelectedDesignation] = useState('');

    const [employeeSearch, setEmployeeSearch] = useState('');
    const [designationSearch, setDesignationSearch] = useState('');
    const [lookupLoading, setLookupLoading] = useState(false);
    const [errors, setErrors] = useState({});

    const [employeesList, setEmployeesList] = useState([]);
    const [designationsList, setDesignationsList] = useState([]);

    const loadLookups = useCallback(async (companyId, empSearch = '', desSearch = '') => {
        if (!companyId) {
            setEmployeesList([]);
            setDesignationsList([]);
            return;
        }

        setLookupLoading(true);
        try {
            const res = await companyDepartmentApi.getUtils({
                company_id: companyId,
                employee: 'true',
                employee_search: empSearch,
                designation: 'true',
                designation_search: desSearch,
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

            const des = (res?.designations?.results || res?.designations || []).map((d) => ({
                value: String(d.id),
                label: d.designation_code ? `${d.title} (${d.designation_code})` : d.title,
            }));

            setEmployeesList(emps);
            setDesignationsList(des);
        } catch (err) {
            console.error('Failed to load employee assignment lookups:', err);
        } finally {
            setLookupLoading(false);
        }
    }, []);

    useEffect(() => {
        if (show) {
            const initialCompany = preselectedCompany || targetDepartment?.company || (companies[0]?.id ? String(companies[0].id) : '');
            setSelectedCompany(String(initialCompany || ''));
            setSelectedDepartment(targetDepartment?.id ? String(targetDepartment.id) : '');
            setSelectedEmployee('');
            setSelectedDesignation('');
            setErrors({});

            if (initialCompany) {
                loadLookups(initialCompany);
            }
        }
    }, [show, targetDepartment, preselectedCompany, companies, loadLookups]);

    const handleCompanyChange = (newCompanyId) => {
        setSelectedCompany(newCompanyId);
        if (!targetDepartment) {
            setSelectedDepartment('');
        }
        setSelectedEmployee('');
        setSelectedDesignation('');
        loadLookups(newCompanyId);
    };

    const departmentOptions = useMemo(() => {
        const list = Array.isArray(departments) ? departments : [];
        const filtered = selectedCompany
            ? list.filter((d) => String(d.company) === String(selectedCompany))
            : list;
        return filtered.map((d) => ({
            value: String(d.id),
            label: d.department_code ? `${d.name} (${d.department_code})` : d.name,
        }));
    }, [departments, selectedCompany]);

    const selectedEmployeeObj = useMemo(() => {
        return employeesList.find((e) => String(e.value) === String(selectedEmployee))?.raw || null;
    }, [employeesList, selectedEmployee]);

    const validate = () => {
        const newErrors = {};
        if (!selectedCompany) newErrors.company = 'Company is required.';
        if (!selectedDepartment) newErrors.department = 'Target department is required.';
        if (!selectedEmployee) newErrors.employee = 'Employee is required.';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!validate()) return;

        const payload = {
            company_id: Number(selectedCompany),
            department_id: Number(selectedDepartment),
            employee_id: selectedEmployee,
            designation_id: selectedDesignation ? Number(selectedDesignation) : null,
        };

        onSubmit(payload);
    };

    return (
        <AppModal
            guideId={guideId}
            show={show}
            onHide={onHide}
            title={targetDepartment ? `Assign Employee to ${targetDepartment.name}` : 'Assign Employee to Department'}
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Assign Employee"
            submitting={submitting || lookupLoading}
            submitDisabled={!selectedCompany || !selectedDepartment || !selectedEmployee}
        >
            <Form onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* Target Company */}
                    <Col md={targetDepartment ? 12 : 6}>
                        <CompanyFilter
                            options={companies}
                            value={selectedCompany}
                            onChange={(e) => handleCompanyChange(e.target.value)}
                            label="Target Company"
                            required={true}
                            disabled={submitting || Boolean(targetDepartment?.company)}
                        />
                        {errors.company && (
                            <small className="text-danger d-block mt-1">{errors.company}</small>
                        )}
                    </Col>

                    {/* Target Department - hidden when passed internally */}
                    {!targetDepartment && (
                        <Col md={6}>
                            <UniversalSearchableDropdown
                                label="Target Department"
                                options={departmentOptions}
                                value={selectedDepartment}
                                onChange={(e) => {
                                    setSelectedDepartment(e.target.value);
                                    if (errors.department) {
                                        setErrors((prev) => {
                                            const next = { ...prev };
                                            delete next.department;
                                            return next;
                                        });
                                    }
                                }}
                                placeholder="Select Target Department"
                                showIcon={false}
                                required={true}
                                disabled={submitting || !selectedCompany || Boolean(targetDepartment?.id)}
                            />
                            {errors.department && (
                                <small className="text-danger d-block mt-1">{errors.department}</small>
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

                    {/* New Designation (Optional) */}
                    <Col md={6} {...subAnchor(guideId, 'field.designation')}>
                        <UniversalSearchableDropdown
                            label="New Designation (Optional)"
                            options={designationsList}
                            value={selectedDesignation}
                            onChange={(e) => setSelectedDesignation(e.target.value)}
                            placeholder="Keep Current or Select New Designation"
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
                                            <strong>Current Department:</strong>{' '}
                                            {selectedEmployeeObj.employee_department__name || 'None / Unassigned'}
                                        </Col>
                                        <Col sm={6}>
                                            <strong>Current Designation:</strong>{' '}
                                            {selectedEmployeeObj.employee_designation__title || 'None / Unassigned'}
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
