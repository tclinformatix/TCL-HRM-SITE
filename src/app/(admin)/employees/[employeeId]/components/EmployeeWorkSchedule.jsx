'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardHeader, CardTitle } from 'react-bootstrap';
import { useState, useEffect } from 'react';

const EmployeeWorkSchedule = ({ employeeId }) => {
    const [scheduleData, setScheduleData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchWorkSchedule();
    }, [employeeId]);

    const fetchWorkSchedule = async () => {
        try {
            setLoading(true);
            // Mock API call - replace with actual API
            // const response = await fetch(`/api/employee-work-schedule/${employeeId}/current/`);
            // const data = await response.json();

            // Mock data for now
            const mockData = {
                workshift_name: 'Morning Shift',
                effective_from: '2024-01-01',
                effective_to: '2024-12-31',
                is_current: true,
                workshift_details: {
                    start_time: '09:00',
                    end_time: '17:00',
                    break_duration: '1 hour',
                    weekly_hours: '40 hours'
                }
            };

            setTimeout(() => {
                setScheduleData(mockData);
                setLoading(false);
            }, 1000);
        } catch (error) {
            console.error('Error fetching work schedule:', error);
            setLoading(false);
        }
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    return (
        <Card>
            <CardHeader className="d-flex align-items-center justify-content-between">
                <CardTitle as={'h4'}>Work Schedule</CardTitle>
                <Button variant="outline-primary" size="sm">
                    <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                    Manage
                </Button>
            </CardHeader>
            <CardBody>
                {loading ? (
                    <div className="text-center py-4">
                        <div className="spinner-border spinner-border-sm text-primary" role="status">
                            <span className="visually-hidden">Loading...</span>
                        </div>
                        <p className="text-muted mt-2 mb-0">Loading schedule...</p>
                    </div>
                ) : scheduleData ? (
                    <div>
                        {/* Current Schedule */}
                        <div className="d-flex align-items-center gap-3 mb-4">
                            <div className="avatar bg-primary bg-opacity-10 rounded flex-centered">
                                <IconifyIcon icon="solar:clock-circle-broken" width={24} height={24} className="text-primary" />
                            </div>
                            <div>
                                <h6 className="mb-1">{scheduleData.workshift_name}</h6>
                                <p className="text-muted mb-0">
                                    {scheduleData.is_current ? (
                                        <span className="badge bg-success text-white fs-11">Current</span>
                                    ) : (
                                        <span className="badge bg-secondary text-white fs-11">Inactive</span>
                                    )}
                                </p>
                            </div>
                        </div>

                        {/* Schedule Details */}
                        <div className="border rounded p-3 mb-3">
                            <div className="row g-3">
                                <div className="col-6">
                                    <div className="d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:sunrise-broken" className="text-success" />
                                        <div>
                                            <p className="text-muted mb-0 fs-12">Start Time</p>
                                            <p className="mb-0 fw-semibold">{scheduleData.workshift_details.start_time}</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="col-6">
                                    <div className="d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:sunset-broken" className="text-warning" />
                                        <div>
                                            <p className="text-muted mb-0 fs-12">End Time</p>
                                            <p className="mb-0 fw-semibold">{scheduleData.workshift_details.end_time}</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="col-6">
                                    <div className="d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:cup-broken" className="text-info" />
                                        <div>
                                            <p className="text-muted mb-0 fs-12">Break</p>
                                            <p className="mb-0 fw-semibold">{scheduleData.workshift_details.break_duration}</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="col-6">
                                    <div className="d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:calendar-date-broken" className="text-primary" />
                                        <div>
                                            <p className="text-muted mb-0 fs-12">Weekly</p>
                                            <p className="mb-0 fw-semibold">{scheduleData.workshift_details.weekly_hours}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Effective Period */}
                        <div className="bg-light rounded p-3">
                            <h6 className="mb-2">Effective Period</h6>
                            <div className="d-flex justify-content-between align-items-center">
                                <div>
                                    <p className="text-muted mb-0 fs-12">From</p>
                                    <p className="mb-0 fw-semibold">{formatDate(scheduleData.effective_from)}</p>
                                </div>
                                <IconifyIcon icon="solar:arrow-right-broken" className="text-muted" />
                                <div>
                                    <p className="text-muted mb-0 fs-12">To</p>
                                    <p className="mb-0 fw-semibold">{formatDate(scheduleData.effective_to)}</p>
                                </div>
                            </div>
                        </div>

                        {/* Quick Actions */}
                        <div className="mt-3 d-grid gap-2">
                            <Button variant="outline-primary" size="sm">
                                <IconifyIcon icon="solar:calendar-add-broken" className="me-1" />
                                Schedule Change
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-4">
                        <IconifyIcon icon="solar:calendar-broken" className="fs-48 text-muted mb-3" />
                        <h6 className="text-muted">No Schedule Assigned</h6>
                        <p className="text-muted mb-3">This employee doesn't have a work schedule assigned.</p>
                        <Button variant="primary" size="sm">
                            <IconifyIcon icon="solar:calendar-add-broken" className="me-1" />
                            Assign Schedule
                        </Button>
                    </div>
                )}
            </CardBody>
        </Card>
    );
};

export default EmployeeWorkSchedule;