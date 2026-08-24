'use client';

import React, { useState } from 'react';
import { Card, CardBody, CardHeader, CardTitle, Form, Alert, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import { showToast } from '@/utils/toast';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { employeeDetailAPI } from '../utils/employeeDetailApi';
import { useBulkPagePermissions } from '@/hooks/usePermissions';
import { useLayoutContext } from '@/context/useLayoutContext';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryButton from '@/components/ui/HistoryButton';

const EmployeeWorkSchedule = ({
    employeeId,
    scheduleData,
    hasSchedule,
    onRefresh,
    uiPermissions: parentPermissions = {}
}) => {
    const { theme } = useLayoutContext();
    const isDark = theme === 'dark';

    const { loading: subPermissionsLoading, hasPermission: hasSubPermission } = useBulkPagePermissions({
        'employee-work-schedule': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']
    });

    const uiPermissions = {
        ...parentPermissions,
        canView: subPermissionsLoading ? true : hasSubPermission('employee-work-schedule', 'view'),
        canCreate: subPermissionsLoading ? false : hasSubPermission('employee-work-schedule', 'create'),
        canUpdate: subPermissionsLoading ? false : hasSubPermission('employee-work-schedule', 'update'),
        canDelete: subPermissionsLoading ? false : hasSubPermission('employee-work-schedule', 'delete'),
        canAuditView: subPermissionsLoading ? false : hasSubPermission('employee-work-schedule', 'audit-view'),
        canAuditViewModel: subPermissionsLoading ? false : hasSubPermission('employee-work-schedule', 'audit-view-model')
    };

    const [isEditing, setIsEditing] = useState(false);
    const [shifts, setShifts] = useState([]);
    const [loadingShifts, setLoadingShifts] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [scheduleError, setScheduleError] = useState('');
    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);
    const [showModelHistoryModal, setShowModelHistoryModal] = useState(false);

    const [scheduleForm, setScheduleForm] = useState({
        workshift: '',
        effective_from: '',
        effective_to: '',
        is_current: false
    });

    const formatDate = (dateString) => {
        if (!dateString) return 'Ongoing';
        return new Date(dateString).toLocaleDateString('en-US', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    const formatTime = (timeString) => {
        if (!timeString) return 'Not Set';
        const time = timeString.split(':');
        const hours = parseInt(time[0]);
        const minutes = time[1];
        const ampm = hours >= 12 ? 'PM' : 'AM';
        const displayHours = hours % 12 || 12;
        return `${displayHours}:${minutes} ${ampm}`;
    };

    const handleStartEdit = async () => {
        setScheduleError('');
        setIsEditing(true);
        setLoadingShifts(true);
        try {
            const data = await employeeDetailAPI.getWorkShifts();
            setShifts(Array.isArray(data) ? data : []);

            if (hasSchedule && scheduleData) {
                setScheduleForm({
                    workshift: scheduleData.workshift || scheduleData.workshift_details?.id || '',
                    effective_from: scheduleData.effective_from || '',
                    effective_to: scheduleData.effective_to || '',
                    is_current: !!scheduleData.is_current
                });
            } else {
                setScheduleForm({
                    workshift: '',
                    effective_from: new Date().toISOString().split('T')[0],
                    effective_to: '',
                    is_current: true
                });
            }
        } catch (err) {
            console.error('[EmployeeWorkSchedule] Failed to load shifts:', err);
            setScheduleError('Failed to load work shifts list');
        } finally {
            setLoadingShifts(false);
        }
    };

    const handleCancelEdit = () => {
        setIsEditing(false);
    };

    const handleSave = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setSubmitting(true);
        setScheduleError('');

        try {
            if (!scheduleForm.workshift) {
                throw new Error('Please select a work shift.');
            }
            if (!scheduleForm.effective_from) {
                throw new Error('Effective From date is required.');
            }
            if (scheduleForm.effective_to && scheduleForm.effective_from) {
                if (new Date(scheduleForm.effective_to) < new Date(scheduleForm.effective_from)) {
                    throw new Error('Effective To date must be greater than or equal to Effective From date.');
                }
            }

            const body = {
                employee: employeeId,
                workshift: parseInt(scheduleForm.workshift),
                effective_from: scheduleForm.effective_from,
                effective_to: scheduleForm.effective_to || null,
                is_current: scheduleForm.is_current
            };

            if (hasSchedule && scheduleData?.id) {
                await employeeDetailAPI.updateWorkSchedule(scheduleData.id, body);
            } else {
                await employeeDetailAPI.createWorkSchedule(body);
            }

            showToast('Work schedule updated successfully', 'success');
            setIsEditing(false);
            if (onRefresh) {
                await onRefresh();
            }
        } catch (err) {
            console.error('[EmployeeWorkSchedule] Error saving work schedule:', err);
            setScheduleError(err.message || 'Failed to save work schedule.');
            showToast(err.message || 'Failed to save work schedule', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const renderHeaderActions = () => {
        if (!uiPermissions.canUpdate) return null;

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
                        disabled={submitting || loadingShifts}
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
                icon="solar:pen-2-broken"
                type="button"
            >
                Edit Info
            </AppButton>
        );
    };

    const renderEditForm = () => {
        if (loadingShifts) {
            return (
                <div className="text-center py-4">
                    <Spinner animation="border" variant="primary" size="sm" />
                    <p className="mt-2 mb-0 text-muted">Loading shifts...</p>
                </div>
            );
        }

        return (
            <Form onSubmit={handleSave}>
                <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold text-dark fs-13">Work Shift *</Form.Label>
                    <UniversalSearchableDropdown
                        options={shifts.map(shift => ({ value: shift.id?.toString(), label: `${shift.name} (${formatTime(shift.start_time)} - ${formatTime(shift.end_time)})` }))}
                        value={scheduleForm.workshift}
                        onChange={(e) => setScheduleForm(prev => ({ ...prev, workshift: e.target.value }))}
                        valueKey="value"
                        labelKey="label"
                        placeholder="Select Work Shift"
                        isClearable={false}
                    />
                </Form.Group>

                <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold text-dark fs-13">Effective From *</Form.Label>
                    <UniversalDatePicker
                        type="date"
                        name="effective_from"
                        placement="top"
                        value={scheduleForm.effective_from}
                        onChange={(e) => setScheduleForm(prev => ({ ...prev, effective_from: e.target.value }))}
                        required
                    />
                </Form.Group>

                <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold text-dark fs-13">Effective To</Form.Label>
                    <UniversalDatePicker
                        type="date"
                        name="effective_to"
                        placement="top"
                        value={scheduleForm.effective_to}
                        onChange={(e) => setScheduleForm(prev => ({ ...prev, effective_to: e.target.value }))}
                    />
                </Form.Group>

                <Form.Group className="mb-2">
                    <Form.Check
                        type="switch"
                        id="is_current"
                        label="Set as Current Schedule"
                        checked={scheduleForm.is_current}
                        onChange={(e) => setScheduleForm(prev => ({ ...prev, is_current: e.target.checked }))}
                        className="fs-13 text-dark fw-semibold"
                    />
                </Form.Group>
            </Form>
        );
    };

    if (!subPermissionsLoading && !uiPermissions.canView) {
        return (
            <Alert variant="danger" className="mb-0">
                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                You do not have permission to view work schedule.
            </Alert>
        );
    }

    return (
        <div style={{
            borderRadius: '14px',
            border: isDark ? '1px solid #2a3550' : '1px solid #e2e8f0',
            borderLeft: '4px solid #7c3aed',
            background: isDark ? '#1a2236' : '#ffffff',
            overflow: 'hidden',
            boxShadow: isDark ? '0 2px 12px rgba(0,0,0,0.2)' : '0 2px 12px rgba(124,58,237,0.06)'
        }}>
            {/* Section header */}
            <div style={{
                padding: '12px 18px',
                background: isDark
                    ? 'linear-gradient(90deg, #231b3d 0%, #1a2236 100%)'
                    : 'linear-gradient(90deg, #faf5ff 0%, #f8faff 100%)',
                borderBottom: isDark ? '1px solid #2a3550' : '1px solid #e2e8f0',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10
            }}>
                <div className="d-flex align-items-center gap-2">
                    <div style={{
                        width: 30, height: 30, borderRadius: '8px', flexShrink: 0,
                        background: 'linear-gradient(135deg, #7c3aed, #9333ea)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                        <IconifyIcon icon="solar:clock-circle-bold-duotone" style={{ fontSize: '0.9rem', color: '#fff' }} />
                    </div>
                    <span style={{ fontWeight: 700, fontSize: '0.82rem', color: isDark ? '#c4b5fd' : '#6d28d9', letterSpacing: '-0.1px' }}>
                        Work Schedule
                    </span>
                </div>
                <div className="d-flex gap-2 align-items-center">
                    {!isEditing && uiPermissions.canAuditView && (
                        <HistoryButton
                            variant="outline-secondary"
                            size="xs"
                            onClick={() => setShowRecordHistoryModal(true)}
                            label="Schedule History"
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

            <div className="p-3 p-md-4">
                {isEditing ? (
                    renderEditForm()
                ) : (
                    hasSchedule && scheduleData ? (
                        <div>
                            {/* Current Schedule Info Box */}
                            <div
                                className="d-flex align-items-center justify-content-between p-3 mb-3"
                                style={{
                                    borderRadius: '12px',
                                    border: isDark ? '1px solid #2a3550' : '1px solid #e2e8f0',
                                    background: isDark ? '#172033' : '#f8fafc'
                                }}
                            >
                                <div className="d-flex align-items-center gap-3">
                                    <div style={{
                                        width: 44, height: 44, borderRadius: '10px',
                                        background: isDark ? 'rgba(124,58,237,0.2)' : '#ede9fe',
                                        color: '#7c3aed',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                                    }}>
                                        <IconifyIcon icon="solar:clock-circle-bold-duotone" style={{ fontSize: '1.4rem' }} />
                                    </div>
                                    <div>
                                        <div style={{ fontWeight: 700, fontSize: '0.95rem', color: isDark ? '#f1f5f9' : '#0f172a', marginBottom: 2 }}>
                                            {scheduleData.workshift_name || scheduleData.workshift_details?.name || 'Assigned Shift'}
                                        </div>
                                        <div style={{ fontSize: '0.8rem', color: isDark ? '#94a3b8' : '#64748b', fontFamily: 'monospace' }}>
                                            {formatTime(scheduleData.workshift_details?.start_time)} - {formatTime(scheduleData.workshift_details?.end_time)}
                                        </div>
                                    </div>
                                </div>
                                <span style={{
                                    display: 'inline-flex', alignItems: 'center', gap: 5,
                                    fontSize: '0.75rem', fontWeight: 700, padding: '3px 10px',
                                    borderRadius: '20px',
                                    background: scheduleData.is_current
                                        ? (isDark ? 'rgba(34,197,94,0.15)' : '#ecfdf5')
                                        : (isDark ? 'rgba(100,116,139,0.15)' : '#f1f5f9'),
                                    color: scheduleData.is_current ? '#10b981' : '#64748b',
                                    border: scheduleData.is_current
                                        ? (isDark ? '1px solid rgba(34,197,94,0.3)' : '1px solid #a7f3d0')
                                        : (isDark ? '1px solid #334155' : '1px solid #e2e8f0')
                                }}>
                                    <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'currentColor' }} />
                                    {scheduleData.is_current ? 'Current Shift' : 'Inactive'}
                                </span>
                            </div>

                            {/* Effective Period timeline */}
                            <div style={{
                                padding: '14px 16px',
                                borderRadius: '12px',
                                border: isDark ? '1px solid #2a3550' : '1px solid #e2e8f0',
                                background: isDark ? '#172033' : '#f8fafc'
                            }}>
                                <div style={{ fontSize: '0.65rem', fontWeight: 700, color: isDark ? '#64748b' : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>
                                    Effective Period
                                </div>
                                <div className="d-flex justify-content-between align-items-center">
                                    <div>
                                        <div style={{ fontSize: '0.7rem', color: isDark ? '#64748b' : '#94a3b8' }}>From</div>
                                        <div style={{ fontWeight: 700, fontSize: '0.85rem', color: isDark ? '#e2e8f0' : '#1e293b' }}>
                                            {formatDate(scheduleData.effective_from)}
                                        </div>
                                    </div>
                                    <IconifyIcon icon="solar:arrow-right-broken" style={{ color: isDark ? '#475569' : '#94a3b8', fontSize: '1.1rem' }} />
                                    <div>
                                        <div style={{ fontSize: '0.7rem', color: isDark ? '#64748b' : '#94a3b8' }}>To</div>
                                        <div style={{ fontWeight: 700, fontSize: '0.85rem', color: isDark ? '#e2e8f0' : '#1e293b' }}>
                                            {formatDate(scheduleData.effective_to)}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center py-4">
                            <IconifyIcon icon="solar:calendar-broken" style={{ fontSize: '2.5rem', color: isDark ? '#475569' : '#94a3b8', marginBottom: 12 }} />
                            <h6 style={{ fontWeight: 700, color: isDark ? '#cbd5e1' : '#475569', fontSize: '0.9rem' }}>No Schedule Assigned</h6>
                            <p style={{ color: isDark ? '#64748b' : '#94a3b8', fontSize: '0.8rem', marginBottom: 16 }}>This employee doesn&apos;t have a work schedule assigned.</p>
                            {uiPermissions.canUpdate && (
                                <AppButton
                                    variant="primary"
                                    size="sm"
                                    onClick={handleStartEdit}
                                    icon="solar:calendar-add-broken"
                                >
                                    Assign Schedule
                                </AppButton>
                            )}
                        </div>
                    )
                )}
            </div>

            {/* Employee Work Schedule Record History Modal */}
            {showRecordHistoryModal && (
                <RecordHistoryModal
                    show={showRecordHistoryModal}
                    onHide={() => setShowRecordHistoryModal(false)}
                    fetchData={() => employeeDetailAPI.getWorkScheduleHistory(scheduleData?.id)}
                    modelName="Work Schedule Assignment"
                />
            )}

            {/* Global Work Schedule Model History Modal */}
            {showModelHistoryModal && (
                <HistoryViewModal
                    show={showModelHistoryModal}
                    onHide={() => setShowModelHistoryModal(false)}
                    fetchData={() => employeeDetailAPI.getWorkScheduleModelHistory()}
                    modelName="Work Schedule Assignment"
                />
            )}
        </div>
    );
};

export default EmployeeWorkSchedule;