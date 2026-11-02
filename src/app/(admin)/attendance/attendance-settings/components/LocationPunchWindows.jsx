'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardHeader, CardTitle, CardBody, Table, Badge, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import { guideAnchor } from '@/guidance/anchor';
import { showToast } from '@/utils/toast';
import { locationAttendanceSettingsApi } from '../utils/attendanceSettingsApi';
import LocationPunchWindowModal from '../modals/LocationPunchWindowModal';
import { formatPunchLimit } from './PunchWindowFields';

const formatDayStart = (value) => (value || '00:00').slice(0, 5);

// Per-location punch windows. A location without an override uses the company's.
const LocationPunchWindows = ({ companyId, settings, can }) => {
    const [locations, setLocations] = useState([]);
    const [loading, setLoading] = useState(false);
    const [editing, setEditing] = useState(null);
    const [removing, setRemoving] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const fetchLocations = useCallback(async () => {
        if (!companyId) return;
        setLoading(true);
        try {
            setLocations((await locationAttendanceSettingsApi.list(companyId)) || []);
        } catch (err) {
            showToast(err.message || 'Failed to load location punch windows.', 'danger');
        } finally {
            setLoading(false);
        }
    }, [companyId]);

    useEffect(() => {
        fetchLocations();
    }, [fetchLocations]);

    const handleSave = async (data) => {
        setSubmitting(true);
        try {
            if (editing.override) {
                await locationAttendanceSettingsApi.update(editing.override.id, data);
            } else {
                await locationAttendanceSettingsApi.create({ ...data, company: companyId, location: editing.location });
            }
            showToast('Location punch window saved. Attendance is being recalculated.', 'success');
            setEditing(null);
            fetchLocations();
        } catch (err) {
            showToast(err.message || 'Failed to save the location punch window.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleRemove = async () => {
        setSubmitting(true);
        try {
            await locationAttendanceSettingsApi.delete(removing.override.id);
            showToast('Override removed. The location now uses the company punch window.', 'success');
            setRemoving(null);
            fetchLocations();
        } catch (err) {
            showToast(err.message || 'Failed to remove the override.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const describe = (row) => {
        const source = row.override || settings;
        return {
            before: formatPunchLimit(source?.punch_before_shift_minutes, 'before'),
            after: formatPunchLimit(source?.punch_after_shift_minutes, 'after'),
            dayStart: formatDayStart(source?.day_start_time),
        };
    };

    return (
        <Card className="card-settings" {...guideAnchor('attendance-settings.locations')}>
            <CardHeader className="card-header-custom d-flex align-items-center py-3">
                <div className="avatar avatar-sm bg-info-subtle text-info rounded-circle me-2 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>
                    <IconifyIcon icon="ri:map-pin-time-line" className="fs-18" />
                </div>
                <CardTitle className="mb-0 fs-14 fw-bold text-dark">Punch Window by Location</CardTitle>
            </CardHeader>
            <CardBody className="p-0">
                {loading ? (
                    <div className="text-center py-4"><Spinner size="sm" /></div>
                ) : locations.length === 0 ? (
                    <p className="text-muted fs-13 text-center py-4 mb-0">No locations for this company.</p>
                ) : (
                    <div className="table-responsive">
                        <Table className="mb-0 align-middle fs-13" hover>
                            <thead className="bg-light-subtle">
                                <tr>
                                    <th>Location</th>
                                    <th>Before shift</th>
                                    <th>After shift</th>
                                    <th>Day starts at</th>
                                    <th>Source</th>
                                    <th className="text-end">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {locations.map((row) => {
                                    const shown = describe(row);
                                    return (
                                        <tr key={row.location}>
                                            <td className="fw-semibold">{row.location_name}</td>
                                            <td>{shown.before}</td>
                                            <td>{shown.after}</td>
                                            <td>{shown.dayStart}</td>
                                            <td>
                                                {row.override ? (
                                                    <Badge bg="info-subtle" className="text-info">Location override</Badge>
                                                ) : (
                                                    <Badge bg="secondary-subtle" className="text-secondary">Company default</Badge>
                                                )}
                                            </td>
                                            <td className="text-end text-nowrap">
                                                {(row.override ? can.update : can.create) && (
                                                    <AppButton size="sm" variant="light" onClick={() => setEditing(row)}>
                                                        {row.override ? 'Edit' : 'Override'}
                                                    </AppButton>
                                                )}
                                                {row.override && can.delete && (
                                                    <AppButton size="sm" variant="light" className="ms-1 text-danger" onClick={() => setRemoving(row)}>
                                                        Remove
                                                    </AppButton>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </Table>
                    </div>
                )}
            </CardBody>

            <LocationPunchWindowModal
                show={!!editing}
                onHide={() => setEditing(null)}
                onSubmit={handleSave}
                location={editing}
                companySettings={settings}
                submitting={submitting}
            />

            <ActionConfirmModal
                show={!!removing}
                onHide={() => setRemoving(null)}
                onConfirm={handleRemove}
                actionName="Remove"
                variant="danger"
                irreversible={false}
                message="Remove this location's punch window? It will use the company's punch window again, and its attendance will be recalculated."
                itemName={removing?.location_name || ''}
                submitting={submitting}
            />
        </Card>
    );
};

export default LocationPunchWindows;
