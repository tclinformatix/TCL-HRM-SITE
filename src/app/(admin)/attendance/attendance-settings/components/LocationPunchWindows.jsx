'use client';

import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardBody, Table, Spinner } from 'react-bootstrap';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  AppBadge,
  ActionConfirmModal,
  IconifyIcon,
  guideAnchor,
  showToast,
  applyServerErrors,
} from '@/core';
import { ATTENDANCE_SETTINGS_CONFIG } from '../config/module.config';
import { locationAttendanceSettingsApi } from '../utils/attendanceSettingsApi';
import LocationPunchWindowModal from '../modals/LocationPunchWindowModal';
import { formatPunchLimit } from './PunchWindowFields';

const formatDayStart = (value) => (value || '00:00').slice(0, 5);

// Per-location punch windows. A location without an override uses the company's.
export default function LocationPunchWindows({ companyId, settings, can }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);

  const queryKey = [ATTENDANCE_SETTINGS_CONFIG.queryKey, 'location-punch-windows', companyId];

  const { data: locations = [], isLoading: loading } = useQuery({
    queryKey,
    queryFn: async () => (await locationAttendanceSettingsApi.list(companyId)) || [],
    enabled: Boolean(companyId),
    refetchOnWindowFocus: false,
  });

  const saveMutation = useMutation({
    mutationFn: async ({ target, data }) => {
      if (target.override) {
        return locationAttendanceSettingsApi.update(target.override.id, data);
      }
      return locationAttendanceSettingsApi.create({
        ...data,
        company: companyId,
        location: target.location,
      });
    },
    onSuccess: () => {
      showToast('Location punch window saved. Attendance is being recalculated.', 'success');
      setEditing(null);
      queryClient.invalidateQueries({ queryKey });
    },
    onError: (err, variables) => {
      const mapped =
        variables?.form?.setError ? applyServerErrors(err, variables.form.setError) : false;
      if (!mapped) {
        showToast(err?.message || 'Failed to save the location punch window.', 'danger');
      }
    },
  });

  const removeMutation = useMutation({
    mutationFn: (overrideId) => locationAttendanceSettingsApi.delete(overrideId),
    onSuccess: () => {
      showToast('Override removed. The location now uses the company punch window.', 'success');
      setRemoving(null);
      queryClient.invalidateQueries({ queryKey });
    },
    onError: (err) => {
      showToast(err?.message || 'Failed to remove the override.', 'danger');
    },
  });

  const submitting = saveMutation.isPending || removeMutation.isPending;

  const handleSave = (data, form) => {
    if (!editing) return;
    saveMutation.mutate({ target: editing, data, form });
  };

  const handleRemove = () => {
    if (!removing?.override?.id) return;
    removeMutation.mutate(removing.override.id);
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
      <CardHeader className="card-header-custom d-flex align-items-center flex-wrap gap-2 py-3">
        <div
          className="avatar avatar-sm bg-info-subtle text-info rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
          style={{ width: '32px', height: '32px' }}
        >
          <IconifyIcon icon="ri:map-pin-time-line" className="fs-18" />
        </div>
        <CardTitle className="mb-0 fs-14 fw-bold text-body">Punch Window by Location</CardTitle>
      </CardHeader>
      <CardBody className="p-0">
        {loading ? (
          <div className="text-center py-4">
            <Spinner size="sm" />
          </div>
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
                          <AppBadge variant="info" size="sm">
                            Location override
                          </AppBadge>
                        ) : (
                          <AppBadge variant="secondary" size="sm">
                            Company default
                          </AppBadge>
                        )}
                      </td>
                      <td className="text-end text-nowrap">
                        {(row.override ? can.update : can.create) && (
                          <AppButton size="sm" variant="soft-primary" onClick={() => setEditing(row)}>
                            {row.override ? 'Edit' : 'Override'}
                          </AppButton>
                        )}
                        {row.override && can.delete && (
                          <AppButton
                            size="sm"
                            variant="soft-danger"
                            className="ms-1"
                            onClick={() => setRemoving(row)}
                          >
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
        show={Boolean(editing)}
        onHide={() => setEditing(null)}
        onSubmit={handleSave}
        location={editing}
        companySettings={settings}
        submitting={submitting}
      />

      <ActionConfirmModal
        show={Boolean(removing)}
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
}
