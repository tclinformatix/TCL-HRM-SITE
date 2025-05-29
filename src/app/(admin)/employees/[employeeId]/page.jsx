'use client';

import PageTitle from '@/components/PageTitle';
import { getEmployeeDetailById } from '@/helpers/employeeData';
import EmployeeProfileCard from './components/EmployeeProfileCard';
import EmployeeStatsCards from './components/EmployeeStatsCards';
import EmployeeInformationTabs from './components/EmployeeInformationTabs';
import EmployeeWorkSchedule from './components/EmployeeWorkSchedule';
import EmployeeAttendanceChart from './components/EmployeeAttendanceChart';
import EmployeeDocuments from './components/EmployeeDocuments';
import EmployeeRecentActivities from './components/EmployeeRecentActivities';
import { Card, CardBody, Col, Row } from 'react-bootstrap';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const EmployeeDetailsPage = () => {
    const params = useParams();
    const employeeId = params.employeeId;
    const [employeeData, setEmployeeData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (employeeId) {
            fetchEmployeeDetails();
        }
    }, [employeeId]);

    const fetchEmployeeDetails = async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await getEmployeeDetailById(employeeId);
            console.log('Fetched employee data:', data);
            setEmployeeData(data);
        } catch (error) {
            console.error('Error fetching employee details:', error);
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <>
                <PageTitle subName="Employee Management" title="Employee Details" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading employee details...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    if (error) {
        return (
            <>
                <PageTitle subName="Employee Management" title="Employee Details" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <IconifyIcon icon="solar:danger-circle-broken" className="fs-48 text-danger mb-3" />
                                <h5 className="text-danger">Error Loading Employee</h5>
                                <p className="text-muted mb-3">{error}</p>
                                <button
                                    className="btn btn-primary"
                                    onClick={fetchEmployeeDetails}
                                >
                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                    Try Again
                                </button>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    if (!employeeData) {
        return (
            <>
                <PageTitle subName="Employee Management" title="Employee Details" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <IconifyIcon icon="solar:user-broken" className="fs-48 text-muted mb-3" />
                                <h5 className="text-muted">Employee Not Found</h5>
                                <p className="text-muted mb-0">The employee with ID "{employeeId}" could not be found.</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <>
            <PageTitle subName="Employee Management" title="Employee Details" />
            <Row>
                <Col xl={8} lg={12}>
                    {/* Employee Profile Section */}
                    <EmployeeProfileCard employee={employeeData} />

                    {/* Stats Cards */}
                    <EmployeeStatsCards employee={employeeData} />

                    {/* Detailed Information Tabs */}
                    <EmployeeInformationTabs employee={employeeData} />
                </Col>

                <Col xl={4} lg={12}>
                    {/* Work Schedule Widget */}
                    <EmployeeWorkSchedule employeeId={employeeId} />

                    {/* Attendance Chart */}
                    <EmployeeAttendanceChart employeeId={employeeId} />

                    {/* Documents */}
                    <EmployeeDocuments employee={employeeData} />

                    {/* Recent Activities */}
                    <EmployeeRecentActivities employeeId={employeeId} />
                </Col>
            </Row>
        </>
    );
};

export default EmployeeDetailsPage;