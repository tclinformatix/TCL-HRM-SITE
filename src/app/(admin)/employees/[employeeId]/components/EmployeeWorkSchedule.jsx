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
                        variant="primary"
                        size="sm"
                        onClick={handleSave}
                        disabled={submitting || loadingShifts}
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
                icon="solar:pen-2-broken"
            >
                Edit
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
        <Card className="mb-3">
            <CardHeader className="d-flex align-items-center justify-content-between py-2 bg-light">
                <CardTitle as={'h5'} className="mb-0 fs-13 text-uppercase tracking-wider fw-bold text-muted">
                    Work Schedule
                </CardTitle>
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
            </CardHeader>
            <CardBody>
                {isEditing ? (
                    renderEditForm()
                ) : (
                    hasSchedule && scheduleData ? (
                        <div>
                            {/* Current Schedule */}
                            <div className="d-flex align-items-center gap-3 mb-4">
                                <div className="avatar bg-primary bg-opacity-10 rounded flex-centered" style={{ width: 44, height: 44 }}>
                                    <IconifyIcon icon="solar:clock-circle-broken" width={24} height={24} className="text-primary" />
                                </div>
                                <div>
                                    <h6 className="mb-1 fw-bold text-dark fs-14">
                                        {scheduleData.workshift_name || scheduleData.workshift_details?.name || 'Assigned Shift'}
                                    </h6>
                                    <div className="d-flex align-items-center gap-2">
                                        <p className="text-muted mb-0 fs-12 font-mono">
                                            {formatTime(scheduleData.workshift_details?.start_time)} - {formatTime(scheduleData.workshift_details?.end_time)}
                                        </p>
                                        {scheduleData.is_current ? (
                                            <span className="badge bg-success text-white fs-10 px-2 py-0.5 select-none rounded">Current</span>
                                        ) : (
                                            <span className="badge bg-secondary text-white fs-10 px-2 py-0.5 select-none rounded">Inactive</span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Effective Period */}
                            <div className="bg-light rounded p-3">
                                <h6 className="mb-2 fs-12 fw-bold text-muted text-uppercase tracking-wider">Effective Period</h6>
                                <div className="d-flex justify-content-between align-items-center">
                                    <div>
                                        <p className="text-muted mb-0 fs-11">From</p>
                                        <p className="mb-0 fw-semibold text-dark fs-12">{formatDate(scheduleData.effective_from)}</p>
                                    </div>
                                    <IconifyIcon icon="solar:arrow-right-broken" className="text-muted fs-18" />
                                    <div>
                                        <p className="text-muted mb-0 fs-11">To</p>
                                        <p className="mb-0 fw-semibold text-dark fs-12">{formatDate(scheduleData.effective_to)}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center py-4">
                            <IconifyIcon icon="solar:calendar-broken" className="fs-48 text-muted mb-3" />
                            <h6 className="text-muted fs-14 fw-bold">No Schedule Assigned</h6>
                            <p className="text-muted mb-3 fs-12">This employee doesn&apos;t have a work schedule assigned.</p>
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
            </CardBody>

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
        </Card>
    );
};

export default EmployeeWorkSchedule;