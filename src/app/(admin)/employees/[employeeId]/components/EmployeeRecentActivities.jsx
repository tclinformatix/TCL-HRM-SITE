'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardHeader, CardTitle } from 'react-bootstrap';
import { useState, useEffect } from 'react';

const EmployeeRecentActivities = ({ employeeId }) => {
    const [activities, setActivities] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchRecentActivities();
    }, [employeeId]);

    const fetchRecentActivities = async () => {
        try {
            setLoading(true);
            // Mock API call - replace with actual API
            // const response = await fetch(`/api/employees/${employeeId}/activities/`);
            // const data = await response.json();

            // Mock data for now
            const mockActivities = [
                {
                    id: 1,
                    type: 'attendance',
                    title: 'Checked In',
                    description: 'Employee checked in at 9:15 AM',
                    timestamp: '2024-01-15T09:15:00',
                    icon: 'solar:login-broken',
                    color: 'success'
                },
                {
                    id: 2,
                    type: 'document',
                    title: 'Document Updated',
                    description: 'Updated passport information',
                    timestamp: '2024-01-14T14:30:00',
                    icon: 'solar:document-broken',
                    color: 'info'
                },
                {
                    id: 3,
                    type: 'schedule',
                    title: 'Schedule Changed',
                    description: 'Work schedule updated to Morning Shift',
                    timestamp: '2024-01-13T10:00:00',
                    icon: 'solar:calendar-broken',
                    color: 'warning'
                },
                {
                    id: 4,
                    type: 'profile',
                    title: 'Profile Updated',
                    description: 'Contact information updated',
                    timestamp: '2024-01-12T16:45:00',
                    icon: 'solar:user-broken',
                    color: 'primary'
                },
                {
                    id: 5,
                    type: 'leave',
                    title: 'Leave Applied',
                    description: 'Applied for 2 days sick leave',
                    timestamp: '2024-01-11T11:20:00',
                    icon: 'solar:calendar-remove-broken',
                    color: 'danger'
                }
            ];

            setTimeout(() => {
                setActivities(mockActivities);
                setLoading(false);
            }, 1000);
        } catch (error) {
            // console.error('Error fetching recent activities:', error);
            setLoading(false);
        }
    };

    const formatTimestamp = (timestamp) => {
        const date = new Date(timestamp);
        const now = new Date();
        const diffTime = Math.abs(now - date);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 1) {
            return 'Today';
        } else if (diffDays === 2) {
            return 'Yesterday';
        } else if (diffDays <= 7) {
            return `${diffDays - 1} days ago`;
        } else {
            return date.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric'
            });
        }
    };

    const getActivityIcon = (type) => {
        switch (type) {
            case 'attendance':
                return 'solar:login-broken';
            case 'document':
                return 'solar:document-broken';
            case 'schedule':
                return 'solar:calendar-broken';
            case 'profile':
                return 'solar:user-broken';
            case 'leave':
                return 'solar:calendar-remove-broken';
            default:
                return 'solar:bell-broken';
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle as={'h4'}>Recent Activities</CardTitle>
            </CardHeader>
            <CardBody>
                {loading ? (
                    <div className="text-center py-4">
                        <div className="spinner-border spinner-border-sm text-primary" role="status">
                            <span className="visually-hidden">Loading...</span>
                        </div>
                        <p className="text-muted mt-2 mb-0">Loading activities...</p>
                    </div>
                ) : activities.length > 0 ? (
                    <div className="d-flex flex-column gap-3">
                        {activities.map((activity, index) => (
                            <div key={activity.id} className="d-flex align-items-start gap-3">
                                <div className={`avatar-sm bg-${activity.color} bg-opacity-10 rounded flex-centered flex-shrink-0`}>
                                    <IconifyIcon
                                        icon={getActivityIcon(activity.type)}
                                        className={`text-${activity.color} fs-16`}
                                    />
                                </div>
                                <div className="flex-grow-1">
                                    <div className="d-flex justify-content-between align-items-start mb-1">
                                        <h6 className="mb-0 fs-14">{activity.title}</h6>
                                        <span className="text-muted fs-12">{formatTimestamp(activity.timestamp)}</span>
                                    </div>
                                    <p className="text-muted mb-0 fs-13">{activity.description}</p>
                                </div>
                            </div>
                        ))}

                        {/* Show More Link */}
                        <div className="text-center mt-3">
                            <button className="btn btn-link text-primary p-0 fs-13">
                                <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                View All Activities
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-4">
                        <IconifyIcon icon="solar:history-broken" className="fs-48 text-muted mb-3" />
                        <h6 className="text-muted">No Recent Activities</h6>
                        <p className="text-muted mb-0">No recent activities found for this employee.</p>
                    </div>
                )}

                {/* Activity Summary */}
                {activities.length > 0 && (
                    <div className="mt-4 pt-3 border-top">
                        <div className="row g-2 text-center">
                            <div className="col-6">
                                <div className="bg-success bg-opacity-10 rounded p-2">
                                    <h6 className="text-success mb-0">
                                        {activities.filter(act => act.type === 'attendance').length}
                                    </h6>
                                    <p className="text-muted mb-0 fs-11">Attendance</p>
                                </div>
                            </div>
                            <div className="col-6">
                                <div className="bg-info bg-opacity-10 rounded p-2">
                                    <h6 className="text-info mb-0">
                                        {activities.filter(act => act.type === 'document').length}
                                    </h6>
                                    <p className="text-muted mb-0 fs-11">Documents</p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </CardBody>
        </Card>
    );
};

export default EmployeeRecentActivities;