'use client';

import FileUpload from '@/components/FileUpload';
import PageTitle from '@/components/PageTitle';
import EmployeeEditCard from './components/EmployeeEditCard';
import EditEmployee from './components/EditEmployee';
import { Col, Row, Card, CardBody } from 'react-bootstrap';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { getEmployeeDetailById } from '@/helpers/employeeData';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const EmployeeEditPage = () => {
    const params = useParams();
    const employeeId = params.employeeId;
    const [employeeData, setEmployeeData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (employeeId) {
            fetchEmployeeData();
        }
    }, [employeeId]);

    const fetchEmployeeData = async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await getEmployeeDetailById(employeeId);
            setEmployeeData(data);
        } catch (error) {
            console.error('Error fetching employee data:', error);
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <>
                <PageTitle title="Edit Employee" subName="Employee Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading employee data...</span>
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
                <PageTitle title="Edit Employee" subName="Employee Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <IconifyIcon icon="solar:danger-circle-broken" className="fs-48 text-danger mb-3" />
                                <h5 className="text-danger">Error Loading Employee</h5>
                                <p className="text-muted mb-3">{error}</p>
                                <button
                                    className="btn btn-primary"
                                    onClick={fetchEmployeeData}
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
                <PageTitle title="Edit Employee" subName="Employee Management" />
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
            <PageTitle title={`Edit Employee - ${employeeData.employee_full_name}`} subName="Employee Management" />
            <Row>
                <EmployeeEditCard employee={employeeData} />
                <Col xl={9} lg={12}>
                    <FileUpload title="Update Employee Photo" />
                    <EditEmployee employee={employeeData} onUpdate={fetchEmployeeData} />
                </Col>
            </Row>
        </>
    );
};

export default EmployeeEditPage;