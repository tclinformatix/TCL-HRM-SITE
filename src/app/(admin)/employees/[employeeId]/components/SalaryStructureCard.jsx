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
import { useLayoutContext } from '@/context/useLayoutContext';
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
    const { theme } = useLayoutContext();
    const isDark = theme === 'dark';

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
                        variant="soft-danger"
                        size="xs"
                        onClick={handleCancelEdit}
                        disabled={submitting}
                        icon="solar:close-circle-broken"
                        className="px-2.5 fw-semibold rounded-2"
                        style={{ height: '30px', fontSize: '0.78rem' }}
                        type="button"
                    >
                        Cancel
                    </AppButton>
                    <AppButton
                        variant="primary"
                        size="xs"
                        onClick={handleSave}
                        disabled={submitting || loadingChoices}
                        loading={submitting}
                        icon="solar:diskette-bold"
                        className="px-3 fw-semibold rounded-2"
                        style={{
                            height: '30px',
                            fontSize: '0.78rem',
                            background: 'linear-gradient(135deg, #1e3a8a 0%, #3b5bdb 100%)',
                            borderColor: '#1e3a8a',
                            boxShadow: '0 2px 6px rgba(30, 58, 138, 0.25)'
                        }}
                        type="button"
                    >
                        Save
                    </AppButton>
                </div>
            );
        }

        return (
            <AppButton
                variant="outline-primary"
                size="xs"
                onClick={handleStartEdit}
                icon={hasSalaryAssignment ? "solar:pen-2-broken" : "solar:add-circle-broken"}
                type="button"
            >
                {hasSalaryAssignment ? 'Edit Info' : 'Add Info'}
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
        <div style={{
            borderRadius: '14px',
            border: isDark ? '1px solid #2a3550' : '1px solid #e2e8f0',
            borderLeft: '4px solid #10b981',
            background: isDark ? '#1a2236' : '#ffffff',
            overflow: 'hidden',
            boxShadow: isDark ? '0 2px 12px rgba(0,0,0,0.2)' : '0 2px 12px rgba(16,185,129,0.06)'
        }}>
            {/* Section header */}
            <div style={{
                padding: '12px 18px',
                background: isDark
                    ? 'linear-gradient(90deg, #132a22 0%, #1a2236 100%)'
                    : 'linear-gradient(90deg, #ecfdf5 0%, #f8faff 100%)',
                borderBottom: isDark ? '1px solid #2a3550' : '1px solid #e2e8f0',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10
            }}>
                <div className="d-flex align-items-center gap-2">
                    <div style={{
                        width: 30, height: 30, borderRadius: '8px', flexShrink: 0,
                        background: 'linear-gradient(135deg, #10b981, #059669)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                        <IconifyIcon icon="solar:dollar-bold-duotone" style={{ fontSize: '0.9rem', color: '#fff' }} />
                    </div>
                    <span style={{ fontWeight: 700, fontSize: '0.82rem', color: isDark ? '#6ee7b7' : '#065f46', letterSpacing: '-0.1px' }}>
                        Salary Structure Assignment
                    </span>
                </div>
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
            </div>

            {isEditing ? (
                <div className="p-3">
                    {renderEditForm()}
                </div>
            ) : (
                loading ? (
                    <div className="text-center py-4">
                        <div className="spinner-border spinner-border-sm me-2 text-primary" />
                        <span style={{ color: isDark ? '#94a3b8' : '#64748b' }}>Loading salary structure...</span>
                    </div>
                ) : salaryStructureData ? (
                    <div style={{
                        padding: '16px 18px',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                        gap: '16px 20px'
                    }}>
                        {[
                            { label: 'Structure Name', value: salaryStructureData.structure_name || salaryStructureData.salary_structure_details?.structure_name },
                            { label: 'Company', value: salaryStructureData.company_name || salaryStructureData.salary_structure_details?.company_name },
                            { label: 'Base Salary', value: salaryStructureData.base_salary ? `৳${parseFloat(salaryStructureData.base_salary).toLocaleString()}` : '—' },
                            {
                                label: 'Salary Type',
                                custom: salaryStructureData.salary_type ? (
                                    <span style={{
                                        display: 'inline-flex', alignItems: 'center',
                                        padding: '2px 10px', borderRadius: '20px',
                                        background: isDark ? 'rgba(59,130,246,0.15)' : '#eff6ff',
                                        color: '#3b82f6', border: isDark ? '1px solid rgba(59,130,246,0.3)' : '1px solid #bfdbfe',
                                        fontSize: '0.75rem', fontWeight: 700
                                    }}>
                                        {salaryStructureData.salary_type}
                                    </span>
                                ) : <span style={{ color: isDark ? '#64748b' : '#94a3b8' }}>—</span>
                            },
                            { label: 'Effective From', value: salaryStructureData.effective_from ? new Date(salaryStructureData.effective_from).toLocaleDateString() : '—' },
                            { label: 'Effective To', value: salaryStructureData.effective_to ? new Date(salaryStructureData.effective_to).toLocaleDateString() : 'Active' },
                            ...(salaryStructureData.custom_base_salary ? [{
                                label: 'Custom Base Salary',
                                custom: (
                                    <span style={{
                                        display: 'inline-flex', alignItems: 'center',
                                        padding: '2px 10px', borderRadius: '20px',
                                        background: isDark ? 'rgba(245,158,11,0.15)' : '#fffbeb',
                                        color: '#d97706', border: isDark ? '1px solid rgba(245,158,11,0.3)' : '1px solid #fde68a',
                                        fontSize: '0.78rem', fontWeight: 700
                                    }}>
                                        ৳{parseFloat(salaryStructureData.custom_base_salary).toLocaleString()}
                                    </span>
                                )
                            }] : []),
                            ...(salaryStructureData.custom_hourly_rate ? [{
                                label: 'Custom Hourly Rate',
                                custom: (
                                    <span style={{
                                        display: 'inline-flex', alignItems: 'center',
                                        padding: '2px 10px', borderRadius: '20px',
                                        background: isDark ? 'rgba(59,130,246,0.15)' : '#eff6ff',
                                        color: '#3b82f6', border: isDark ? '1px solid rgba(59,130,246,0.3)' : '1px solid #bfdbfe',
                                        fontSize: '0.78rem', fontWeight: 700
                                    }}>
                                        ৳{parseFloat(salaryStructureData.custom_hourly_rate).toLocaleString()}/hr
                                    </span>
                                )
                            }] : []),
                            {
                                label: 'Status',
                                custom: (
                                    <span style={{
                                        display: 'inline-flex', alignItems: 'center', gap: 5,
                                        padding: '2px 10px', borderRadius: '20px',
                                        background: salaryStructureData.is_active
                                            ? (isDark ? 'rgba(34,197,94,0.15)' : '#ecfdf5')
                                            : (isDark ? 'rgba(100,116,139,0.15)' : '#f1f5f9'),
                                        color: salaryStructureData.is_active ? '#10b981' : '#64748b',
                                        border: salaryStructureData.is_active
                                            ? (isDark ? '1px solid rgba(34,197,94,0.3)' : '1px solid #a7f3d0')
                                            : (isDark ? '1px solid #334155' : '1px solid #e2e8f0'),
                                        fontSize: '0.75rem', fontWeight: 700
                                    }}>
                                        <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'currentColor' }} />
                                        {salaryStructureData.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                )
                            },
                            ...(salaryStructureData.remarks ? [{ label: 'Remarks', value: salaryStructureData.remarks }] : [])
                        ].map((f, i) => (
                            <div key={i} style={f.label === 'Remarks' ? { gridColumn: 'span 2' } : {}}>
                                <div style={{ fontSize: '0.65rem', fontWeight: 700, color: isDark ? '#64748b' : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                                    {f.label}
                                </div>
                                {f.custom || (
                                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: isDark ? '#e2e8f0' : '#1e293b' }}>
                                        {f.value || '—'}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <div style={{ padding: '20px 18px' }}>
                        <Alert variant="info" className="mb-0">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            No salary structure has been assigned to this employee.
                        </Alert>
                    </div>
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
        </div>
    );
};

export default SalaryStructureCard;
