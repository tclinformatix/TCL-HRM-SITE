'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Alert, Form, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import { showToast } from '@/utils/toast';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { employeeDetailAPI } from '../utils/employeeDetailApi';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';

import { useBulkPagePermissions } from '@/hooks/usePermissions';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryButton from '@/components/ui/HistoryButton';

const SalaryStructureCard = ({
    employee,
    salaryStructureData,
    loading,
    onRefresh,
    uiPermissions: parentPermissions = {}
}) => {
    const { loading: subPermissionsLoading, hasPermission: hasSubPermission } = useBulkPagePermissions({
        'employee-salary-structure': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']
    });

    const uiPermissions = {
        ...parentPermissions,
        canView: subPermissionsLoading ? true : hasSubPermission('employee-salary-structure', 'view'),
        canCreate: subPermissionsLoading ? false : hasSubPermission('employee-salary-structure', 'create'),
        canUpdate: subPermissionsLoading ? false : hasSubPermission('employee-salary-structure', 'update'),
        canDelete: subPermissionsLoading ? false : hasSubPermission('employee-salary-structure', 'delete'),
        canAuditView: subPermissionsLoading ? false : hasSubPermission('employee-salary-structure', 'audit-view'),
        canAuditViewModel: subPermissionsLoading ? false : hasSubPermission('employee-salary-structure', 'audit-view-model')
    };

    const [isEditing, setIsEditing] = useState(false);
    const [structures, setStructures] = useState([]);
    const [loadingChoices, setLoadingChoices] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [salaryError, setSalaryError] = useState('');
    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);
    const [showModelHistoryModal, setShowModelHistoryModal] = useState(false);

    const [salaryForm, setSalaryForm] = useState({
        salary_structure: '',
        custom_base_salary: '',
        custom_hourly_rate: '',
        effective_from: '',
        effective_to: '',
        is_active: true,
        remarks: ''
    });

    const handleStartEdit = async () => {
        setSalaryError('');
        setIsEditing(true);
        setLoadingChoices(true);
        try {
            // Load salary structures choices
            const res = await employeeDetailAPI.getSalaryStructureRelatedData(employee?.employee_company);
            setStructures(res && Array.isArray(res.salary_structures) ? res.salary_structures : []);

            if (salaryStructureData) {
                setSalaryForm({
                    salary_structure: salaryStructureData.salary_structure?.id || salaryStructureData.salary_structure || '',
                    custom_base_salary: salaryStructureData.custom_base_salary || '',
                    custom_hourly_rate: salaryStructureData.custom_hourly_rate || '',
                    effective_from: salaryStructureData.effective_from || '',
                    effective_to: salaryStructureData.effective_to || '',
                    is_active: salaryStructureData.is_active !== undefined ? !!salaryStructureData.is_active : true,
                    remarks: salaryStructureData.remarks || ''
                });
            } else {
                setSalaryForm({
                    salary_structure: '',
                    custom_base_salary: '',
                    custom_hourly_rate: '',
                    effective_from: new Date().toISOString().split('T')[0],
                    effective_to: '',
                    is_active: true,
                    remarks: ''
                });
            }
        } catch (err) {
            console.error('[SalaryStructureCard] Failed to load structures list:', err);
            setSalaryError('Failed to load salary structures list.');
        } finally {
            setLoadingChoices(false);
        }
    };

    const handleCancelEdit = () => {
        setIsEditing(false);
    };

    // Determine current structure type
    const selectedStructure = structures.find(s => s.id === parseInt(salaryForm.salary_structure));
    const isHourlyType = selectedStructure
        ? (selectedStructure.hourly_rate !== null && selectedStructure.hourly_rate !== undefined)
        : (salaryStructureData?.hourly_rate !== null && salaryStructureData?.hourly_rate !== undefined);

    const handleSave = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setSubmitting(true);
        setSalaryError('');

        try {
            if (!salaryForm.salary_structure) {
                throw new Error('Please select a salary structure.');
            }
            if (!salaryForm.effective_from) {
                throw new Error('Effective From date is required.');
            }
            if (salaryForm.effective_to && salaryForm.effective_from) {
                if (new Date(salaryForm.effective_to) < new Date(salaryForm.effective_from)) {
                    throw new Error('Effective To date must be greater than or equal to Effective From date.');
                }
            }

            const body = {
                salary_structure: parseInt(salaryForm.salary_structure),
                effective_from: salaryForm.effective_from,
                effective_to: salaryForm.effective_to || null,
                is_active: salaryForm.is_active,
                remarks: salaryForm.remarks?.trim() || '',
                custom_base_salary: null,
                custom_hourly_rate: null
            };

            // Conditionally require/format overrides depending on the structure type
            if (isHourlyType) {
                if (salaryForm.custom_hourly_rate) {
                    const rate = parseFloat(salaryForm.custom_hourly_rate);
                    if (isNaN(rate) || rate < 0) {
                        throw new Error('Custom hourly rate must be a valid positive number.');
                    }
                    body.custom_hourly_rate = rate.toFixed(2);
                }
            } else {
                if (salaryForm.custom_base_salary) {
                    const base = parseFloat(salaryForm.custom_base_salary);
                    if (isNaN(base) || base < 0) {
                        throw new Error('Custom base salary must be a valid positive number.');
                    }
                    body.custom_base_salary = base.toFixed(2);
                }
            }

            if (salaryStructureData) {
                // Update utilizes the alphanumeric employee_id in URL
                await employeeDetailAPI.updateSalaryStructureAssignment(employee.employee_id, body);
            } else {
                // Create utilizes the integer primary key
                body.employee = employee.employee_id || employee.id;
                await employeeDetailAPI.createSalaryStructureAssignment(body);
            }

            showToast('Salary structure assignment updated successfully', 'success');
            setIsEditing(false);
            if (onRefresh) {
                await onRefresh();
            }
        } catch (err) {
            console.error('[SalaryStructureCard] Save error:', err);
            setSalaryError(err.message || 'Failed to save salary structure details.');
            showToast(err.message || 'Failed to save salary structure details', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const renderHeaderActions = () => {
        const hasSalaryAssignment = !!salaryStructureData;
        const canAction = hasSalaryAssignment ? uiPermissions.canUpdate : uiPermissions.canCreate;
        if (!canAction) return null;

        if (isEditing) {
            return (
                <div className="d-flex gap-2">
                    <AppButton
                        variant="primary"
                        size="sm"
                        onClick={handleSave}
                        disabled={submitting || loadingChoices}
                        loading={submitting}
                        icon="solar:diskette-broken"
                    >
                        Save
                    </AppButton>
                    <AppButton
                        variant="light"
                        size="sm"
                        onClick={handleCancelEdit}
                        disabled={submitting}
                    >
                        Cancel
                    </AppButton>
                </div>
            );
        }

        return (
            <AppButton
                variant="soft-warning"
                size="sm"
                onClick={handleStartEdit}
                icon={hasSalaryAssignment ? "solar:pen-2-broken" : "solar:add-circle-broken"}
            >
                {hasSalaryAssignment ? 'Edit' : 'Add'}
            </AppButton>
        );
    };

    const renderEditForm = () => {
        if (loadingChoices) {
            return (
                <Col xl={12} className="text-center py-4">
                    <Spinner animation="border" variant="primary" size="sm" />
                    <p className="mt-2 mb-0 text-muted">Loading structures...</p>
                </Col>
            );
        }

        return (
            <Form onSubmit={handleSave} className="w-100 px-2">
                <Row className="gy-3">
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Salary Structure *</Form.Label>
                            <UniversalSearchableDropdown
                                options={structures.map(struct => {
                                    const details = [];
                                    if (struct.base_salary) details.push(`Base: ৳${parseFloat(struct.base_salary).toLocaleString()}`);
                                    if (struct.hourly_rate) details.push(`Hourly: ৳${parseFloat(struct.hourly_rate).toLocaleString()}`);
                                    return {
                                        value: struct.id?.toString(),
                                        label: `${struct.structure_name} (${details.join(', ') || 'No base value'})`
                                    };
                                })}
                                value={salaryForm.salary_structure}
                                onChange={(e) => setSalaryForm(prev => ({
                                    ...prev,
                                    salary_structure: e.target.value,
                                    custom_base_salary: '',
                                    custom_hourly_rate: ''
                                }))}
                                valueKey="value"
                                labelKey="label"
                                placeholder="Select Salary Structure"
                                isClearable={false}
                            />
                        </Form.Group>
                    </Col>

                    {isHourlyType ? (
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Custom Hourly Rate (Override)</Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="Enter Custom Hourly Rate"
                                    value={salaryForm.custom_hourly_rate}
                                    onChange={(e) => setSalaryForm(prev => ({ ...prev, custom_hourly_rate: e.target.value }))}
                                />
                            </Form.Group>
                        </Col>
                    ) : (
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Custom Base Salary (Override)</Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="Enter Custom Base Salary"
                                    value={salaryForm.custom_base_salary}
                                    onChange={(e) => setSalaryForm(prev => ({ ...prev, custom_base_salary: e.target.value }))}
                                />
                            </Form.Group>
                        </Col>
                    )}

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Effective From *</Form.Label>
                            <UniversalDatePicker
                                type="date"
                                name="effective_from"
                                value={salaryForm.effective_from}
                                onChange={(e) => setSalaryForm(prev => ({ ...prev, effective_from: e.target.value }))}
                                required
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Effective To</Form.Label>
                            <UniversalDatePicker
                                type="date"
                                name="effective_to"
                                value={salaryForm.effective_to}
                                onChange={(e) => setSalaryForm(prev => ({ ...prev, effective_to: e.target.value }))}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={12}>
                        <Form.Group>
                            <Form.Check
                                type="switch"
                                id="is_active_salary"
                                label="Is Assignment Active?"
                                checked={salaryForm.is_active}
                                onChange={(e) => setSalaryForm(prev => ({ ...prev, is_active: e.target.checked }))}
                                className="fs-13 text-dark fw-semibold"
                            />
                        </Form.Group>
                    </Col>

                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Remarks</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                placeholder="Enter assignment remarks/notes"
                                value={salaryForm.remarks}
                                onChange={(e) => setSalaryForm(prev => ({ ...prev, remarks: e.target.value }))}
                            />
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        );
    };

    if (!subPermissionsLoading && !uiPermissions.canView) {
        return (
            <Alert variant="danger" className="mb-0">
                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                You do not have permission to view salary structure.
            </Alert>
        );
    }

    return (
        <DetailsCard
            title={
                <span className="d-flex align-items-center">
                    <IconifyIcon icon="solar:dollar-broken" className="me-2 text-primary fs-18" />
                    Salary Structure Assignment
                </span>
            }
            titleTrailing={
                <div className="d-flex gap-2 align-items-center">
                    {!isEditing && uiPermissions.canAuditView && (
                        <HistoryButton
                            variant="outline-secondary"
                            size="xs"
                            onClick={() => setShowRecordHistoryModal(true)}
                            label="Salary Assignment History"
                            type="button"
                        />
                    )}
                    {!isEditing && uiPermissions.canAuditViewModel && (
                        <HistoryButton
                            variant="outline-secondary"
                            size="xs"
                            onClick={() => setShowModelHistoryModal(true)}
                            label="Audit History"
                            type="button"
                        />
                    )}
                    {renderHeaderActions()}
                </div>
            }
        >
            {isEditing ? (
                renderEditForm()
            ) : (
                loading ? (
                    <Col xl={12} className="text-center py-3">
                        <div className="spinner-border spinner-border-sm me-2 text-primary" />
                        Loading salary structure...
                    </Col>
                ) : salaryStructureData ? (
                    <>
                        <DetailsField label="Structure Name" value={salaryStructureData.structure_name || salaryStructureData.salary_structure_details?.structure_name} lg={6} />
                        <DetailsField label="Company" value={salaryStructureData.company_name || salaryStructureData.salary_structure_details?.company_name} lg={6} />
                        <DetailsField label="Base Salary" value={salaryStructureData.base_salary ? `৳${parseFloat(salaryStructureData.base_salary).toLocaleString()}` : '—'} lg={6} />
                        <DetailsField label="Salary Type" lg={6}>
                            {salaryStructureData.salary_type ? (
                                <span className="badge bg-info text-white fs-12 px-2 py-1 select-none">
                                    {salaryStructureData.salary_type}
                                </span>
                            ) : '—'}
                        </DetailsField>
                        <DetailsField label="Effective From" value={salaryStructureData.effective_from ? new Date(salaryStructureData.effective_from).toLocaleDateString() : '—'} lg={6} />
                        <DetailsField label="Effective To" value={salaryStructureData.effective_to ? new Date(salaryStructureData.effective_to).toLocaleDateString() : 'Active'} lg={6} />

                        {salaryStructureData.custom_base_salary && (
                            <DetailsField label="Custom Base Salary" lg={6}>
                                <span className="badge bg-warning text-dark fs-12 px-2 py-1 select-none">
                                    ৳{parseFloat(salaryStructureData.custom_base_salary).toLocaleString()}
                                </span>
                            </DetailsField>
                        )}

                        {salaryStructureData.custom_hourly_rate && (
                            <DetailsField label="Custom Hourly Rate" lg={6}>
                                <span className="badge bg-primary text-white fs-12 px-2 py-1 select-none">
                                    ৳{parseFloat(salaryStructureData.custom_hourly_rate).toLocaleString()}/hr
                                </span>
                            </DetailsField>
                        )}

                        <DetailsField label="Status" lg={6}>
                            <span className={`badge fs-12 px-2 py-1 select-none ${salaryStructureData.is_active ? 'bg-success text-white' : 'bg-secondary text-white'}`}>
                                {salaryStructureData.is_active ? 'Active' : 'Inactive'}
                            </span>
                        </DetailsField>

                        {salaryStructureData.remarks && (
                            <DetailsField label="Remarks" value={salaryStructureData.remarks} lg={12} />
                        )}
                    </>
                ) : (
                    <Col xl={12}>
                        <Alert variant="info" className="mb-0">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            No salary structure has been assigned to this employee.
                        </Alert>
                    </Col>
                )
            )}
            
            {/* Employee Salary Structure Record History Modal */}
            {showRecordHistoryModal && (
                <RecordHistoryModal
                    show={showRecordHistoryModal}
                    onHide={() => setShowRecordHistoryModal(false)}
                    fetchData={() => employeeDetailAPI.getSalaryStructureAssignmentHistory(employee.employee_id)}
                    modelName="Salary Structure Assignment"
                />
            )}

            {/* Global Salary Structure Model History Modal */}
            {showModelHistoryModal && (
                <HistoryViewModal
                    show={showModelHistoryModal}
                    onHide={() => setShowModelHistoryModal(false)}
                    fetchData={() => employeeDetailAPI.getSalaryStructureAssignmentModelHistory()}
                    modelName="Salary Structure Assignment"
                />
            )}
        </DetailsCard>
    );
};

export default SalaryStructureCard;
