'use client';

import React from 'react';
import { Row, Col, Badge } from 'react-bootstrap';
import SettingsCard from './SettingsCard';
import LocationPunchWindows from './LocationPunchWindows';
import { formatPunchLimit } from './PunchWindowFields';

const AttendanceSettingsDashboard = ({ settings, choices, companyId, can = {} }) => {
    const formatBoolean = (val) => {
        return val ? (
            <Badge bg="success-subtle" className="text-success fs-12 px-2 py-1">Enabled</Badge>
        ) : (
            <Badge bg="secondary-subtle" className="text-secondary fs-12 px-2 py-1">Disabled</Badge>
        );
    };

    const formatTrackingMethods = (methods) => {
        if (!methods || methods.length === 0) return '-';
        return methods
            .map((m) => choices.tracking_methods?.[m.toLowerCase()] || m)
            .join(', ');
    };

    const formatWorkingDays = (days) => {
        if (!days || days.length === 0) return '-';
        return `${days.length} Days (${days
            .map((d) => choices.day_choices?.[d.toLowerCase()] || d)
            .join(', ')})`;
    };

    const getWeekStartLabel = (val) => {
        if (val === undefined || val === null) return '-';
        if (typeof val === 'number') {
            const days = Object.keys(choices.day_choices || {});
            const dayKey = days[val];
            return choices.day_choices?.[dayKey] || val;
        }
        return choices.day_choices?.[val.toLowerCase()] || val;
    };

    return (
        <Row className="g-4">
            <style dangerouslySetInnerHTML={{
                __html: `
                .card-settings {
                    border: 1px solid rgba(96, 75, 235, 0.08) !important;
                    border-radius: 16px !important;
                    box-shadow: 0 10px 30px -10px rgba(96, 75, 235, 0.06), 0 1px 3px rgba(0, 0, 0, 0.03) !important;
                    overflow: hidden;
                    transition: all 0.3s ease;
                }
                .card-settings:hover {
                    transform: translateY(-4px);
                    box-shadow: 0 15px 35px -12px rgba(96, 75, 235, 0.12), 0 1px 4px rgba(0, 0, 0, 0.04) !important;
                }
                .card-header-custom {
                    border-bottom: 1px solid rgba(96, 75, 235, 0.08) !important;
                    background: transparent !important;
                }
                .setting-row {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    padding: 11px 16px;
                    border-bottom: 1px solid rgba(0, 0, 0, 0.03);
                    transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
                }
                .setting-row:last-child {
                    border-bottom: none;
                }
                .setting-row:hover {
                    background-color: rgba(96, 75, 235, 0.04);
                }
            `
            }} />

            <Col lg={4} md={6}>
                <SettingsCard
                    guideId="attendance-settings.card.general"
                    title="General & Shifts"
                    icon="ri:calendar-line"
                    variant="primary"
                    items={[
                        {
                            icon: 'ri:time-line',
                            label: 'Standard Work Hours',
                            value: `${settings.standard_work_hours || '8.00'} hrs`
                        },
                        {
                            icon: 'ri:calendar-todo-line',
                            label: 'Week Start Date',
                            value: getWeekStartLabel(settings.week_start_date)
                        },
                        {
                            icon: 'ri:split-cells-horizontal',
                            label: 'Working Days',
                            value: formatWorkingDays(settings.working_days)
                        }
                    ]}
                />
            </Col>

            <Col lg={4} md={6}>
                <SettingsCard
                    guideId="attendance-settings.card.tracking"
                    title="Tracking & Access"
                    icon="ri:scan-line"
                    variant="success"
                    items={[
                        {
                            icon: 'ri:map-pin-user-line',
                            label: 'Geolocation Required',
                            value: formatBoolean(settings.geolocation_required)
                        },
                        {
                            icon: 'ri:alarm-warning-line',
                            label: 'Strict Attendance',
                            value: formatBoolean(settings.strict_attendance)
                        },
                        {
                            icon: 'ri:fingerprint-line',
                            label: 'Tracking Methods',
                            value: formatTrackingMethods(settings.tracking_methods)
                        }
                    ]}
                />
            </Col>

            <Col lg={4} md={6}>
                <SettingsCard
                    guideId="attendance-settings.card.rules"
                    title="Rules & Control"
                    icon="ri:lock-line"
                    variant="danger"
                    items={[
                        {
                            icon: 'ri:time-line',
                            label: 'Overtime Enabled',
                            value: formatBoolean(settings.overtime_enabled)
                        },
                        {
                            icon: 'ri:lock-unlock-line',
                            label: 'Auto Lock Enabled',
                            value: formatBoolean(settings.auto_lock_enabled)
                        },
                        {
                            icon: 'ri:calendar-line',
                            label: 'Lock Day of Month',
                            value: settings.auto_lock_enabled ? `Day ${settings.lock_day_of_month}` : 'Disabled',
                            show: settings.auto_lock_enabled
                        }
                    ]}
                />
            </Col>

            <Col lg={4} md={6}>
                <SettingsCard
                    guideId="attendance-settings.card.punch-window"
                    title="Punch Window"
                    icon="ri:fingerprint-2-line"
                    variant="warning"
                    items={[
                        {
                            icon: 'ri:login-box-line',
                            label: 'Before Shift Start',
                            value: formatPunchLimit(settings.punch_before_shift_minutes, 'before')
                        },
                        {
                            icon: 'ri:logout-box-r-line',
                            label: 'After Shift End',
                            value: formatPunchLimit(settings.punch_after_shift_minutes, 'after')
                        },
                        {
                            icon: 'ri:sun-line',
                            label: 'Day Starts At',
                            value: (settings.day_start_time || '00:00').slice(0, 5)
                        }
                    ]}
                />
            </Col>

            <Col lg={8}>
                <LocationPunchWindows companyId={companyId} settings={settings} can={can} />
            </Col>
        </Row>
    );
};

export default AttendanceSettingsDashboard;
